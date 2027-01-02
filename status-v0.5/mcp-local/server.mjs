import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {createStatusChecker} from '../src/status-envelope.mjs';
import {validSolanaSignature} from '../src/evidence-policy.mjs';
const server=new McpServer({name:'yo-verify-solana',version:'0.1.0'},{maxToolInputElements:8});
const checker=createStatusChecker();let busy=false,liveCalls=0;const maxLiveCalls=20;
const schema=z.strictObject({transactionId:z.string().min(1).max(88),status:z.enum(['succeeded','failed'])});
const reject=reason=>({isError:true,content:[{type:'text',text:JSON.stringify({verdict:'unsupported',reason,receipt:null})}]});
server.registerTool('check_solana_status',{title:'Check finalized Solana transaction status',description:'Read-only. Verify a claim that a public Solana mainnet transaction succeeded or failed using fixed live RPC agreement. Returns a receipt, not a trading or swap assessment. Unsupported means insufficient evidence. No caller evidence or RPC override accepted.',inputSchema:schema,annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:true}},async ({transactionId,status})=>{
 if(!validSolanaSignature(transactionId))return reject('invalid_signature');
 if(busy)return reject('checker_busy');
 if(liveCalls>=maxLiveCalls)return reject('session_call_limit');
 busy=true;liveCalls++;
 try{const receipt=await checker.check({chain:'solana:mainnet',commitment:'finalized',transactionId,status});return {content:[{type:'text',text:JSON.stringify(receipt)}],structuredContent:receipt};}
 catch{return reject('checker_unavailable');}finally{busy=false;}
});
await server.connect(new StdioServerTransport());
