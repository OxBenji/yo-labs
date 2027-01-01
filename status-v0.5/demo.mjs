import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('.',import.meta.url));
const read=p=>JSON.parse(readFileSync(join(cwd,p),'utf8'));
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
const same=(a,b)=>assert.equal(canonical(a),canonical(b));
const old=read('evidence/live-smoke.json'), failure=read('evidence/labels.json').labels.find(x=>x.status==='failed');
const cases=[
 {id:'known-success',sig:old.transactionId,status:'succeeded',expected:'verified'},
 {id:'known-failure',sig:failure.transactionId,status:'failed',expected:'verified'},
 {id:'opposite-claim',sig:old.transactionId,status:'failed',expected:'contradicted'}
];
const cli=(...args)=>{const p=spawnSync(process.execPath,['yo-verify.mjs',...args],{cwd,encoding:'utf8',timeout:90000});if(p.error)throw p.error;return{exit:p.status,output:JSON.parse(p.stdout)}};
function receipt(r,mode){assert.equal(r.schemaVersion,'yo-status-receipt-v1');assert.equal(r.evidenceMode,mode);const {receiptSha256,...rest}=r;assert.equal(receiptSha256,digest(rest));if(r.evidenceHash&&mode==='server_fetched')assert.equal(r.evidenceHash,digest(r.evidence));}
function liveCheck(r,c){receipt(r,'server_fetched');assert.equal(r.chain,'solana:mainnet');assert.equal(r.transactionId,c.sig);same(r.claim,{chain:'solana:mainnet',commitment:'finalized',transactionId:c.sig,status:c.status});if(r.verdict==='unsupported'){assert.ok(r.reason);return'inconclusive';}assert.equal(r.verdict,c.expected);assert.equal(r.cluster,'mainnet-beta');assert.equal(r.commitment,'finalized');assert.equal(r.observed,c.expected==='verified'?c.status:c.status==='succeeded'?'failed':'succeeded');assert.equal(r.slot,r.evidence.slot);assert.equal(r.evidence.transactionId,c.sig);assert.equal(r.evidence.sources.length,2);assert.equal(new Set(r.evidence.sources).size,2);return'pass';}
const live=process.argv.includes('--live');
const tmp=mkdtempSync(join(tmpdir(),'yo-demo-'));const rows=[];
function run(name,fn){try{const result=fn();rows.push({name,...result});console.log(name,result.outcome);}catch(error){rows.push({name,outcome:'fail',error:String(error)});console.log(name,'FAIL',String(error));}}
try{
 run('archived receipt integrity (not live)',()=>{receipt(old,'server_fetched');same(old.claim,{chain:'solana:mainnet',commitment:'finalized',transactionId:old.transactionId,status:'succeeded'});assert.equal(old.verdict,'verified');return{outcome:'pass',receiptSha256:old.receiptSha256};});
 run('malformed signature',()=>{const r=cli('check','invalid','succeeded');assert.equal(r.exit,2);receipt(r.output,'server_fetched');assert.equal(r.output.verdict,'unsupported');return{outcome:'pass',...r};});
 run('stored replay remains stored',()=>{const path=join(tmp,'stored.json');writeFileSync(path,JSON.stringify({slot:old.slot,transaction:{signatures:[old.transactionId]},meta:{err:null}}));const r=cli('replay',old.transactionId,'succeeded',path);assert.equal(r.exit,0);receipt(r.output,'stored_replay');assert.equal(r.output.verdict,'stored_match');assert.equal(r.output.commitment,null);assert.equal(r.output.cluster,null);return{outcome:'pass',...r};});
 run('tampered receipt rejected',()=>{const path=join(tmp,'tampered.json');writeFileSync(path,JSON.stringify({...old,verdict:'contradicted'}));const r=cli('rerun',path);assert.equal(r.exit,2);assert.equal(r.output.matches,false);assert.equal(r.output.reason,'not_a_consistent_live_receipt');return{outcome:'pass',...r};});
 if(live){
 let succes;
 for(const c of cases)run(c.id,()=>{const r=cli('check',c.sig,c.status);const outcome=liveCheck(r.output,c);assert.equal(r.exit,outcome==='inconclusive'?2:c.expected==='verified'?0:1);if(c.id==='known-success'&&outcome==='pass')succes=r.output;return{outcome,...r};});
 run('fresh receipt rerun',()=>{if(!succes)return{outcome:'inconclusive',reason:'no definitive fresh success receipt'};const path=join(tmp,'receipt.json');writeFileSync(path,JSON.stringify(succes));const r=cli('rerun',path);if(!r.output.matches){assert.ok(['fresh_check_unsupported','receipt_differs'].includes(r.output.reason));return{outcome:'inconclusive',...r};}assert.equal(r.exit,0);assert.equal(r.output.reason,'recomputed_exact_receipt');receipt(r.output.receipt,'server_fetched');assert.equal(r.output.receipt.receiptSha256,succes.receiptSha256);return{outcome:'pass',...r};});
 }
}finally{rmSync(tmp,{recursive:true,force:true});}
const summary={mode:live?'live_and_offline':'offline_only',passed:rows.filter(x=>x.outcome==='pass').length,inconclusive:rows.filter(x=>x.outcome==='inconclusive').length,failed:rows.filter(x=>x.outcome==='fail').length,total:rows.length,modelCalls:0,paidApiCostUsd:0};
console.log(summary);writeFileSync(join(cwd,live?'demo-live-results.json':'demo-offline-results.json'),JSON.stringify({at:new Date().toISOString(),summary,rows},null,2)+'\n');process.exitCode=summary.failed?1:summary.inconclusive?2:0;
