import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('.',import.meta.url));
const native=join(root,'status-v0.5');
const model=join(native,'futureagi-local');
const mcp=join(native,'mcp-local');
const fresh=join(model,'fresh-cohort-20270101');
const live=process.argv.includes('--live');
const steps=[];
const npm=process.env.npm_execpath;
if(!npm){console.error('Run via npm run release:check [-- --live].');process.exit(64);}
if(Number(process.versions.node.split('.')[0])<22){console.error('Node 22+ required');process.exit(64);}
function step(name,cwd,args,check){
  console.log('\n=== '+name+' ===');
  const p=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:16*1024*1024,
    env:{...process.env,OPENAI_API_KEY:'',OPENAI_ADMIN_KEY:''}});
  if(p.stdout)process.stdout.write(p.stdout);
  if(p.stderr)process.stderr.write(p.stderr);
  let error=null;
  try{if(p.error)throw p.error;assert.equal(p.status,0);if(check)check(p.stdout);}
  catch(e){error=e.message;}
  steps.push({name,passed:error===null,exit:p.status,error});
  if(error){console.error('BLOCKED:',name,error);return false;}
  return true;
}
const read=(dir,file)=>JSON.parse(readFileSync(join(dir,file),'utf8'));
const has=(s,re)=>assert.match(s,re);
const checkSummary=(dir,file,pred)=>assert.ok(pred(read(dir,file).summary),'reported result did not meet gate');
const tests=[
 ['Root regression suite',root,[npm,'test'],s=>{has(s,/21\/21 Solana fallback scenarios passed/);const count=Number(s.match(/tests (\d+)\b/)?.[1]);assert.ok(count>=79);assert.equal(Number(s.match(/pass (\d+)\b/)?.[1]),count);}],
 ['Native CLI offline demonstration',native,['demo.mjs'],()=>checkSummary(native,'demo-offline-results.json',s=>s.total===4&&s.passed===4&&s.failed===0&&s.inconclusive===0)],
 ['Future AGI dependency install',model,[npm,'ci','--ignore-scripts']],
 ['Model answer guard checks',model,['real-model.mjs','--offline-test'],s=>has(s,/6\/6 guard tests passed/)],
 ['Claim preflight checks',model,['test-preflight.mjs'],()=>checkSummary(model,'preflight-results.json',s=>s.cases===12&&s.pass===12&&s.invalidDispatched===0&&s.apiCalls===0)],
 ['Fresh cohort guard checks',fresh,['run.mjs','--offline-test'],s=>has(s,/6\/6 guard tests passed/)],
 ['MCP dependency install',mcp,[npm,'ci','--ignore-scripts']],
 ['MCP actual client/server offline',mcp,[npm,'test'],()=>checkSummary(mcp,'offline-results.json',s=>s.checks===9&&s.passed===9&&s.modelCalls===0)]
];
if(live)tests.push(
 ['Native CLI live demonstration',native,['demo.mjs','--live'],()=>checkSummary(native,'demo-live-results.json',s=>s.total===8&&s.passed===8&&s.failed===0&&s.inconclusive===0)],
 ['Future AGI deterministic live evaluation',model,['run.mjs','3RG2zbVtDY7LDDGu11cMm268tDnZZunWuKZcFckWCzJD2JQnCh8V9MQyNhGQsxKAHMUiRCLBmbtzoi5VDUj1PEN9','succeeded'],()=>checkSummary(model,'results.json',s=>s.correct===4&&s.total===4&&s.graphOk&&s.controlRejected&&s.spanCount===12&&s.modelCalls===0)],
 ['MCP actual client/server live',mcp,[npm,'run','live'],()=>checkSummary(mcp,'live-results.json',s=>s.checks===15&&s.passed===15&&s.modelCalls===0)]
);
for(const t of tests)if(!step(...t))break;
const passed=steps.filter(s=>s.passed).length;
console.log(JSON.stringify({scope:live?'live_and_offline':'offline_only',passed,total:tests.length,attempted:steps.length,steps,paidModelCalls:0,archivedModelResultsNotRerun:true,submissionReady:false},null,2));
if(passed!==tests.length)process.exitCode=1;
