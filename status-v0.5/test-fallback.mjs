import assert from 'node:assert/strict';import {generateKeyPairSync,sign,createHash} from 'node:crypto';import {createLiveVerifier,canonical} from './src/live-status.mjs';import {liveReceiptMatches} from './src/receipt-contract.mjs';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';const b58=b=>{let n=BigInt('0x'+b.toString('hex')),s='';while(n){s=alphabet[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s};
const {privateKey,publicKey}=generateKeyPairSync('ed25519');const key=publicKey.export({format:'der',type:'spki'}).subarray(-32);const message=Buffer.concat([Buffer.from([1,0,0,1]),key,Buffer.alloc(32,7),Buffer.from([0])]);const sig=sign(null,message,privateKey);const id=b58(sig),wire=Buffer.concat([Buffer.from([1]),sig,message]).toString('base64'),block=b58(Buffer.alloc(32,9));
const A='https://api.mainnet-beta.solana.com',B='https://solana-rpc.publicnode.com',C='https://solana.api.pocket.network',gen='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
const claim={chain:'solana:mainnet',transactionId:id,status:'succeeded',commitment:'finalized'};
const ok=result=>Response.json({jsonrpc:'2.0',id:1,result});
const response=(method,err=null,blockHash=block)=>({getGenesisHash:gen,getTransaction:{slot:456,version:'legacy',transaction:[wire,'base64'],meta:{err}},getSignatureStatuses:{value:[{slot:456,err,confirmationStatus:'finalized'}]},getBlock:{blockhash:blockHash,signatures:[id]}}[method]);
const tests=[
 ['healthy, no backup',()=>undefined,'verified',false],
 ['A rate limited',({url,method})=>url===A&&method==='getGenesisHash'?new Response('',{status:429}):undefined,'verified',true],
 ['B unavailable',({url,method})=>url===B&&method==='getGenesisHash'?new Response('',{status:503}):undefined,'verified',true],
 ['both rate limited',({url,method})=>url!==C&&method==='getGenesisHash'?new Response('',{status:429}):undefined,'unsupported',false],
 ['wrong genesis not replaced',({url,method})=>url===A&&method==='getGenesisHash'?ok('wrong'):undefined,'unsupported',false],
 ['malformed evidence not replaced',({url,method})=>url===A&&method==='getTransaction'?ok({slot:456}):undefined,'unsupported',false],
 ['non-final status not replaced',({url,method})=>url===A&&method==='getSignatureStatuses'?ok({value:[{slot:456,err:null,confirmationStatus:'processed'}]}):undefined,'unsupported',false],
 ['two primary disagree',({url,method})=>url===A?ok(response(method,'AccountNotFound')):undefined,'unsupported',false],
 ['backup disagrees',({url,method})=>url===A&&method==='getGenesisHash'?new Response('',{status:429}):url===C?ok(response(method,'AccountNotFound')):undefined,'unsupported',true],
 ['backup wrong genesis',({url,method})=>url===A&&method==='getGenesisHash'?new Response('',{status:429}):url===C&&method==='getGenesisHash'?ok('wrong'):undefined,'unsupported',true],
 ['backup quota exhausted',({url,method})=>[A,C].includes(url)&&method==='getGenesisHash'?new Response('',{status:429}):undefined,'unsupported',true],
 ['primary bad metadata and other unreachable',({url,method})=>url===A&&method==='getTransaction'?ok({...response(method),meta:{err:[]}}):url===B&&method==='getGenesisHash'?new Response('',{status:429}):undefined,'unsupported',false],
 ['two primary valid but different error shapes',({url,method})=>ok(response(method,url===A?'AccountNotFound':{InstructionError:[0,'Custom']})),'unsupported',false],
 ['primary internal valid error disagreement',({url,method})=>url===A?ok(response(method,method==='getSignatureStatuses'?{InstructionError:[0,'Custom']}:'AccountNotFound')):undefined,'unsupported',false],
 ['primary internal valid error disagreement plus transient other primary',({url,method})=>url===A?ok(response(method,method==='getSignatureStatuses'?{InstructionError:[0,'Custom']}:'AccountNotFound')):url===B&&method==='getGenesisHash'?new Response('',{status:429}):undefined,'unsupported',false],
 ['HTTP 403 not replaced',({url,method})=>url===A&&method==='getGenesisHash'?new Response('',{status:403}):undefined,'unsupported',false]
];
let validFallback;
for(const [name,inject,expected,backup] of tests){let calls=[];const v=createLiveVerifier(async(url,opt)=>{assert([A,B,C].includes(url));const {method}=JSON.parse(opt.body);calls.push({url,method});return inject({url,method})??ok(response(method));});const r=await v(claim);assert.equal(r.verdict,expected,name);assert.equal(calls.some(x=>x.url===C),backup,name);if(expected==='verified'){assert(liveReceiptMatches(r,claim));assert.equal(new Set(r.evidence.sources).size,2);if(backup)validFallback=r;}else assert.equal(r.evidenceHash,null); console.log('PASS '+name);}
const digest=e=>createHash('sha256').update(canonical(e)).digest('hex');for(const [name,mutate] of [['duplicate sources',e=>e.sources=[C,C]],['arbitrary provider',e=>e.sources[0]='https://evil.example'],['fake fallback reason',e=>e.fallback.reason='wrong_chain'],['unknown replaced',e=>e.fallback.replaced=C],['omitted provenance',e=>delete e.fallback]]){const r=structuredClone(validFallback);mutate(r.evidence);r.evidenceHash=digest(r.evidence);assert(!liveReceiptMatches(r,claim));console.log('PASS rejects '+name);}
console.log('21/21 Solana fallback scenarios passed (synthetic signed wire, mock RPC).');
