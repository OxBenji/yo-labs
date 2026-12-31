import fs from 'node:fs';import assert from 'node:assert/strict';import {verifyStatus} from './src/status.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8').replace(/^\uFEFF/,''));
const labels=read('./dataset-v0.2/labels.json');assert.equal(labels.rows.length,30);assert.equal(new Set(labels.rows.map(x=>x.signature)).size,30);
let correct=0,falseVerified=0,missing=0,failed=0;
for(const row of labels.rows){
 let tx;try{tx=read('./dataset-v0.2/'+row.signature+'.json')}catch{missing++;continue}
 assert.equal(tx.slot,row.slot);
 const pos=verifyStatus({signature:row.signature,status:row.expectedStatus},tx);
 const neg=verifyStatus({signature:row.signature,status:row.expectedStatus==='succeeded'?'failed':'succeeded'},tx);
 if(pos.verdict==='verified'&&neg.verdict==='contradicted')correct++;
 if(neg.verdict==='verified')falseVerified++;
 if(row.expectedStatus==='failed')failed++;
 assert.equal(verifyStatus({signature:row.signature,status:row.expectedStatus},null).verdict,'unsupported');
}
console.log(JSON.stringify({frozenTransactions:30,stored:30-missing,correctPair:correct,realFailed:failed,falseVerified,missing},null,2));
assert.equal(missing,0,"Frozen dataset fixtures missing or unreadable");assert.equal(falseVerified,0);assert.equal(correct,30);assert.equal(failed,2);
