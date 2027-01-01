import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {createLiveVerifier,canonical} from './src/live-status.mjs';
import {createStatusChecker,replay} from './src/status-envelope.mjs';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const A='https://api.mainnet-beta.solana.com', B='https://solana-rpc.publicnode.com', C='https://solana.api.pocket.network';
const gen='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58=b=>{let n=BigInt('0x'+b.toString('hex')),s='';while(n){s=alphabet[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s};
const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const pub=publicKey.export({format:'der',type:'spki'}).subarray(-32);
const blockhash=b58(Buffer.alloc(32,9));
const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
function fixture(version='legacy'){
 let msg,raw,sig;
 if(version===1){
  const header=Buffer.alloc(42);header[0]=0x81;header[1]=1;header[41]=1;
  msg=Buffer.concat([header,pub]);sig=sign(null,msg,privateKey);raw=Buffer.concat([msg,sig]);
 }else{
  msg=Buffer.concat([Buffer.from(version===0?[128,1,0,0,1]:[1,0,0,1]),pub,Buffer.alloc(32,7),Buffer.from(version===0?[0,0]:[0])]);sig=sign(null,msg,privateKey);raw=Buffer.concat([Buffer.from([1]),sig,msg]);
 }
 const id=b58(sig),c={chain:'solana:mainnet',transactionId:id,status:'succeeded',commitment:'finalized'};
 return {raw,id,c,version};
}
const f=fixture();
const ok=result=>Response.json({jsonrpc:'2.0',id:1,result});
function mock({f=fixture(),modify=()=>undefined,err=null}={}){
 const calls=[];
 const checker=createStatusChecker(createLiveVerifier(async(url,opt)=>{
  const {method,params}=JSON.parse(opt.body);calls.push({url,method,params});
  assert([A,B,C].includes(url));
  const result={getGenesisHash:gen,getTransaction:{slot:456,version:f.version,transaction:[f.raw.toString('base64'),'base64'],meta:{err}},getSignatureStatuses:{value:[{slot:456,err,confirmationStatus:'finalized'}]},getBlock:{blockhash,signatures:[f.id]}}[method];
  return modify({url,method,result,params})??ok(result);
 }));
 return {checker,calls,f};
}
const stored=(f,err=null)=>({slot:456,transaction:{signatures:[f.id]},meta:{err}});
test('live receipt is explicit and repeatable; fixed RPC queries',async()=>{
 const {checker,calls}=mock({f});const r=await checker.check(f.c);assert.equal(r.verdict,'verified');assert.equal(r.evidenceMode,'server_fetched');assert.equal(r.cluster,'mainnet-beta');assert.equal(r.slot,456);assert.equal(r.commitment,'finalized');assert.equal(r.evidence.transactionId,f.id);assert.equal(r.evidenceHash,digest(r.evidence));assert.equal(r.receiptSha256,digest(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='receiptSha256'))));assert.equal(r.receiptSha256,(await checker.check(f.c)).receiptSha256);assert.deepEqual([...new Set(calls.map(x=>x.url))],[A,B]);for(const c of calls.filter(x=>x.method==='getTransaction'))assert.equal(c.params[1].encoding,'base64');
 assert.equal((await checker.check({...f.c,status:'failed'})).verdict,'contradicted');
});
test('realistic signed v0 and v1 layouts; failed status claim',async()=>{
 for(const version of [0,1]){const x=fixture(version);assert.equal((await mock({f:x}).checker.check(x.c)).verdict,'verified');}
 const r=await mock({f,err:'AccountNotFound'}).checker.check(f.c);assert.equal(r.verdict,'contradicted');
});
for(const [name,mutate] of [
 ['signature byte flipped',raw=>{raw[1]^=1;}],
 ['signed message byte flipped',raw=>{raw[raw.length-2]^=1;}]
]){
 test(name+' is refused, no fallback',async()=>{
  const {checker,calls}=mock({f,modify:({url,method,result})=>{if(url===A&&method==='getTransaction'){const raw=Buffer.from(f.raw);mutate(raw);return ok({...result,transaction:[raw.toString('base64'),'base64']});}}});
  const r=await checker.check(f.c);assert.equal(r.verdict,'unsupported');assert.equal(r.evidenceHash,null);assert.equal(r.sourceChecks[0].reason,'bad_transaction');assert(!calls.some(x=>x.url===C));
 });
}
test('v1 malformed layout is refused',async()=>{
 const x=fixture(1),raw=Buffer.from(x.raw);raw[41]=0;
 const {checker}=mock({f:x,modify:({method,result})=>method==='getTransaction'?ok({...result,transaction:[raw.toString('base64'),'base64']}):undefined});
 assert.equal((await checker.check(x.c)).verdict,'unsupported');
});
for(const [name,method,change] of [
 ['signature mismatch','getTransaction',r=>({...r,transaction:[fixture(0).raw.toString('base64'),'base64']})],
 ['non-final','getSignatureStatuses',r=>({value:[{...r.value[0],confirmationStatus:'confirmed'}]})],
 ['slot mismatch','getSignatureStatuses',r=>({value:[{...r.value[0],slot:457}]})],
 ['error mismatch','getSignatureStatuses',r=>({value:[{...r.value[0],err:'AccountNotFound'}]})],
 ['missing block membership','getBlock',r=>({...r,signatures:[]})],
 ['wrong genesis','getGenesisHash',()=> 'wrong'],
 ['empty error array','getTransaction',r=>({...r,meta:{err:[]}})],
 ['empty error object','getTransaction',r=>({...r,meta:{err:{}}})],
 ['empty error string','getTransaction',r=>({...r,meta:{err:''}})]
]){
 test(name+' refuses without backup',async()=>{
  const {checker,calls}=mock({f,modify:x=>x.url===A&&x.method===method?ok(change(x.result)):undefined});
  const r=await checker.check(f.c);assert.equal(r.verdict,'unsupported');assert(!calls.some(x=>x.url===C));
 });
}
test('live caller evidence and wrong chain are refused before transport',async()=>{
 const {checker,calls}=mock({f});for(const c of [{...f.c,evidence:stored(f)},{...f.c,chain:'eip155:1'}])assert.equal((await checker.check(c)).verdict,'unsupported');
 assert.equal((await checker.check(f.c,stored(f))).verdict,'unsupported');assert.equal(calls.length,0);
});
test('stored evidence cannot produce a live verdict or supply a rerun',async()=>{
 const {checker,calls}=mock({f});const r=replay(f.c,stored(f));
 assert.equal(r.evidenceMode,'stored_replay');assert.equal(r.verdict,'stored_match');assert.equal(r.commitment,null);assert.equal(r.cluster,null);
 assert.equal(replay({...f.c,status:'failed'},stored(f)).verdict,'stored_mismatch');
 for(const x of [{...stored(f),chain:'ethereum'},{...stored(f),transaction:{signatures:[fixture(0).id]}},{...stored(f),meta:{err:[]}}, {transactionHash:'0x123',status:'0x1'}])assert.equal(replay(f.c,x).verdict,'unsupported');
 assert.equal((await checker.rerun(r)).matches,false);assert.equal(calls.length,0);
});
test('rerun refetches claim only, detects tampering and unavailable source',async()=>{
 const {checker,calls}=mock({f});const r=await checker.check(f.c);let n=calls.length;
 assert.equal((await checker.rerun(r)).matches,true);assert(calls.length>n);
 const changed=structuredClone(r);changed.evidence.blockHash=b58(Buffer.alloc(32,8));changed.evidenceHash=digest(changed.evidence);delete changed.receiptSha256;changed.receiptSha256=digest(changed);
 n=calls.length;const x=await checker.rerun(changed);assert.equal(x.reason,'receipt_differs');assert(calls.length>n);
 const altered={...r,verdict:'contradicted'};assert.equal((await checker.rerun(altered)).matches,false);
 const offline=mock({f,modify:()=>new Response('',{status:403})}).checker;assert.equal((await offline.rerun(r)).reason,'fresh_check_unsupported');
});
test('transient-only fallback preserved; failed live never uses stored',async()=>{
 const {checker,calls}=mock({f,modify:({url,method})=>url===A&&method==='getGenesisHash'?new Response('',{status:429}):undefined});const r=await checker.check(f.c);assert.equal(r.verdict,'verified');assert(r.evidence.fallback);assert(calls.some(x=>x.url===C));
 const fail=mock({f,modify:()=>new Response('',{status:403})}).checker;assert.equal((await fail.check(f.c)).verdict,'unsupported');
});
test('CLI refuses extra args; explicit replay and exit code; stored rerun refused',()=>{
 const dir=mkdtempSync(join(tmpdir(),'yo-status-'));
 const run=(...args)=>{let r=spawnSync(process.execPath,['yo-verify.mjs',...args],{encoding:'utf8'});assert(!r.error);return {status:r.status,body:JSON.parse(r.stdout)};};
 try{
 const fixturePath=join(dir,'fixture.json'),receiptPath=join(dir,'receipt.json');writeFileSync(fixturePath,JSON.stringify(stored(f)));
 for(const extra of [['--rpc','https://evil.invalid'],['--fixture',fixturePath]])assert.equal(run('check',f.id,'succeeded',...extra).status,64);
 const r=run('replay',f.id,'succeeded',fixturePath);assert.equal(r.status,0);assert.equal(r.body.verdict,'stored_match');writeFileSync(receiptPath,JSON.stringify(r.body));
 assert.equal(run('rerun',receiptPath).status,2);assert.equal(run('replay',f.id,'failed',fixturePath).status,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
