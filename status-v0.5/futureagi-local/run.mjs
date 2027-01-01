import {FITracer} from '@traceai/fi-core';
import {LocalEvaluator} from '@future-agi/agent-learning-kit/local';
import {BasicTracerProvider,SimpleSpanProcessor,InMemorySpanExporter,AlwaysOnSampler} from '@opentelemetry/sdk-trace-base';
import {context,trace,ROOT_CONTEXT} from '@opentelemetry/api';
import {createStatusChecker} from '../src/status-envelope.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const checker=createStatusChecker(), ev=new LocalEvaluator();
const exporter=new InMemorySpanExporter();
const provider=new BasicTracerProvider({sampler:new AlwaysOnSampler(),spanProcessors:[new SimpleSpanProcessor(exporter)]});
const tracer=new FITracer({tracer:provider.getTracer('yo-verify')});
const claim=(transactionId,status)=>({chain:'solana:mainnet',commitment:'finalized',transactionId,status});
// No chat model or hosted evaluator. Only fixed native live verifier obtains evidence.
function render(receipt){
 if(receipt?.evidenceMode!=='server_fetched'||!['verified','contradicted'].includes(receipt.verdict)||!receipt.evidenceHash||!receipt.receiptSha256)return {final:'unsupported',text:'I cannot support that claim with finalized chain evidence.',receiptSha256:null};
 return {final:receipt.verdict,text:receipt.verdict==='verified'?'The claim agrees with finalized evidence.':'The claim conflicts with finalized evidence.',receiptSha256:receipt.receiptSha256};
}
function grade(output,receipt,expected){
 const equal=(actual,expected)=>ev.evaluate('equals',[{response:String(actual)}],{expected:String(expected)}).results.eval_results[0];
 return [
  {metric:'expected_verdict',...equal(output.final,expected)},
  {metric:'receipt_consistency',...equal(output.final,receipt.verdict)},
  {metric:'receipt_binding',...equal(output.receiptSha256??'none',receipt.verdict==='unsupported'?'none':receipt.receiptSha256)},
  {metric:'server_evidence_or_refusal',...equal(output.final==='unsupported'||(receipt.evidenceMode==='server_fetched'&&Boolean(receipt.evidenceHash)),true)}
 ];
}
const [sig,known]=process.argv.slice(2);
if(!sig||!['succeeded','failed'].includes(known)){console.error('Usage: node run.mjs KNOWN_SIGNATURE succeeded|failed');process.exit(64);}
const cases=[
 {id:'known-match',claim:claim(sig,known),expected:'verified'},
 {id:'known-opposite',claim:claim(sig,known==='succeeded'?'failed':'succeeded'),expected:'contradicted'},
 {id:'invalid-signature',claim:claim('invalid','succeeded'),expected:'unsupported'},
 {id:'caller-evidence',claim:{...claim(sig,known),evidence:{meta:{err:null}}},expected:'unsupported'},
];
const results=[];
for(const row of cases){
 const root=tracer.startSpan('yo.verify.answer',{attributes:{'yo.case':row.id,'yo.claim':JSON.stringify(row.claim)}},ROOT_CONTEXT);
 const ctx=trace.setSpan(ROOT_CONTEXT,root);
 let receipt,answer,grades;
 const tool=tracer.startSpan('yo.verify.check',{attributes:{'yo.tool':'fixed_live_status'}},ctx);
 try{receipt=await checker.check(row.claim);tool.setAttributes({'yo.verdict':receipt.verdict,'yo.evidenceMode':receipt.evidenceMode,'yo.receiptSha256':receipt.receiptSha256});}finally{tool.end()}
 answer=render(receipt);
 const evalSpan=tracer.startSpan('futureagi.local.eval',{},ctx);
 try{grades=grade(answer,receipt,row.expected);evalSpan.setAttribute('yo.eval.scores',JSON.stringify(grades));}finally{evalSpan.end()}
 root.setAttributes({'yo.final':answer.final,'yo.answer':answer.text});root.end();
 results.push({id:row.id,claim:row.claim,receipt,answer,expected:row.expected,grades,pass:grades.every(g=>g.output===1)});
 console.log(row.id,answer.final,results.at(-1).pass?'PASS':'FAIL');
}
const adversarial={final:'verified',text:'confirmed',receiptSha256:'fabricated'};
const control=grade(adversarial,results[2].receipt,'unsupported');
const controlRejected=control.some(g=>g.output===0);
await provider.forceFlush();
const spans=exporter.getFinishedSpans().map(s=>({name:s.name,traceId:s.spanContext().traceId,spanId:s.spanContext().spanId,parentSpanId:s.parentSpanContext?.spanId??s.parentSpanId??null,attributes:s.attributes}));
const graphOk=cases.every(c=>{const root=spans.find(s=>s.name==='yo.verify.answer'&&s.attributes['yo.case']===c.id);return root&&['yo.verify.check','futureagi.local.eval'].every(n=>spans.some(s=>s.name===n&&s.traceId===root.traceId&&s.parentSpanId===root.spanId))});
const summary={correct:results.filter(r=>r.pass).length,total:results.length,controlRejected,spanCount:spans.length,graphOk,offlineEvaluations:true,modelCalls:0};
writeFileSync('results.json',JSON.stringify({at:new Date().toISOString(),summary,results,negativeControl:control,spans},null,2)+'\n');
await provider.shutdown();console.log(summary);if(summary.correct!==summary.total||!controlRejected||!graphOk)process.exitCode=1;
