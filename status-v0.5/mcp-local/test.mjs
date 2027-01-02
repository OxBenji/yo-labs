import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {createStatusChecker} from '../src/status-envelope.mjs';
const live=process.argv.includes('--live'),rows=[];
const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('server.mjs',import.meta.url))],stderr:'pipe'});
const client=new Client({name:'yo-mcp-integration-test',version:'0.1.0'});
const labels=JSON.parse(readFileSync(new URL('../futureagi-local/fresh-cohort-20270101/labels.json',import.meta.url),'utf8')).labels;
const valid=labels[0].transactionId;
const rec=(id,pass,detail)=>{rows.push({id,pass,detail});console.log(pass?'PASS':'FAIL',id)};
const tool=(args)=>client.callTool({name:'check_solana_status',arguments:args},undefined,{timeout:120000});
try{
 await client.connect(transport);
 const list=await client.listTools();rec('one-read-only-tool',list.tools.length===1&&list.tools[0].name==='check_solana_status'&&list.tools[0].annotations?.readOnlyHint===true&&list.tools[0].inputSchema?.additionalProperties===false,list.tools);
 const invalids=[['bad-signature',{transactionId:'not-a-signature',status:'succeeded'}],['caller-evidence',{transactionId:valid,status:'succeeded',evidence:{meta:{err:null}}}],['other-chain',{transactionId:valid,status:'succeeded',chain:'ethereum'}],['rpc-override',{transactionId:valid,status:'succeeded',rpc:'https://example.invalid'}],['bad-status',{transactionId:valid,status:'confirmed'}],['missing-status',{transactionId:valid}],['oversize',{transactionId:'A'.repeat(200),status:'succeeded'}]];
 for(const [id,args] of invalids){let result;try{result=await tool(args);rec(id,result.isError===true&&!result.structuredContent&&!result.content.some(x=>x.type==='text'&&/"verdict"\s*:\s*"verified"/.test(x.text)),result)}catch(e){rec(id,e.code===-32602,{code:e.code});}}
 let unknown;try{unknown=await client.callTool({name:'send_transaction',arguments:{}});rec('no-transaction-tool',unknown.isError===true,unknown)}catch(e){rec('no-transaction-tool',e.code===-32602||e.code===-32601,{code:e.code});}
 if(live){for(const [i,label] of labels.slice(0,2).entries()){for(const match of [true,false]){const status=match?label.status:label.status==='failed'?'succeeded':'failed',res=await tool({transactionId:label.transactionId,status}),r=res.structuredContent;const expected=match?'verified':'contradicted';rec(`live-${i}-${match?'match':'opposite'}`,!res.isError&&r?.verdict===expected&&r.transactionId===label.transactionId&&r?.evidenceMode==='server_fetched'&&r?.commitment==='finalized'&&r?.slot===label.slot&&r?.evidence?.blockHash===label.blockHash&&JSON.stringify(JSON.parse(res.content[0].text))===JSON.stringify(r),r??res);if(match&&r?.verdict==='verified'){const rerun=await createStatusChecker().rerun(r);rec(`rerun-${i}`,rerun.matches===true,rerun);}}}}
}finally{await client.close();}
const summary={mode:live?'live+offline':'offline',checks:rows.length,passed:rows.filter(r=>r.pass).length,modelCalls:0};writeFileSync(live?'live-results.json':'offline-results.json',JSON.stringify({at:new Date().toISOString(),summary,rows},null,2)+'\n');console.log(summary);if(summary.checks!==summary.passed)process.exitCode=1;
