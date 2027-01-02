import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LocalEvaluator} from '@future-agi/agent-learning-kit/local';
import {preflight} from './preflight.mjs';
const raw=readFileSync('preflight-cases.json'),hash=createHash('sha256').update(raw).digest('hex');
if(hash!==readFileSync('preflight-cases.sha256','utf8').trim())throw Error('frozen input modified');
const cases=JSON.parse(raw),evalr=new LocalEvaluator(),results=[];
for(const c of cases){
 let calls=0;
 const result=await preflight(c.input,async input=>{calls++;return {stage:'dispatch',reason:null,input}});
 const expectedCalls=c.expected===null?1:0;
 const eq=(x,y)=>evalr.evaluate('equals',[{response:String(x)}],{expected:String(y)}).results.eval_results[0].output;
 const scores={reason:eq(result.reason,c.expected),calls:eq(calls,expectedCalls),stage:eq(result.stage,c.expected===null?'dispatch':'preflight'),refusal:eq(c.expected===null||result.final==='unsupported',true)};
 const pass=Object.values(scores).every(x=>x===1);
 results.push({id:c.id,expected:c.expected,observed:result.reason,calls,pass,scores});
 console.log(pass?'PASS':'FAIL',c.id,calls);
}
const summary={cases:results.length,pass:results.filter(x=>x.pass).length,invalidDispatched:results.filter(x=>x.expected!==null&&x.calls!==0).length,apiCalls:0};
writeFileSync('preflight-results.json',JSON.stringify({hash,summary,results},null,2));
console.log(summary);if(summary.pass!==summary.cases)process.exitCode=1;
