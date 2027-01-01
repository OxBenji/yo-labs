import {createHash,createPublicKey,verify} from 'node:crypto';
import {decode58,validSolanaSignature,validStored,validError} from './evidence-policy.mjs';
const networks=Object.freeze({
 'solana:mainnet':{id:'5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',sources:['https://api.mainnet-beta.solana.com','https://solana-rpc.publicnode.com'],backup:'https://solana.api.pocket.network'}
});
export const supportedChains=Object.freeze(Object.keys(networks));
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
export function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'}
const b58hash=x=>decode58(x)?.length===32;
const refuse=(claim,reason)=>({version:'yo-live-status-v0.4',scope:'live_rpc_quorum',claim,verdict:'unsupported',reason,observed:null,evidenceHash:null});
async function rpcOnce(url,method,params,signal,fetcher){
 let res;try{res=await fetcher(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal,redirect:'error'});}catch(e){if(signal.aborted)throw Error('deadline');throw Error(e instanceof TypeError?'transient_transport':'rpc_transport_invalid')}
 if(!res.ok){if([429,502,503,504].includes(res.status))throw Error('transient_http');throw Error('rpc_http_rejected')}if(!res.body)throw Error('rpc_malformed');
 const reader=res.body.getReader(),chunks=[];let n=0;
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>4e6){await reader.cancel();throw Error('oversize')}chunks.push(Buffer.from(value))}
 let j;try{j=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Error('rpc_malformed')}
 if(!j||typeof j!=='object'||Array.isArray(j)||j.jsonrpc!=='2.0'||j.id!==1||Object.hasOwn(j,'error')||!Object.hasOwn(j,'result'))throw Error('rpc_malformed');return j.result;
}
const retryable=new Set(['transient_transport','transient_http']);
const safeReasons=new Set(['deadline','transient_transport','transient_http','rpc_transport_invalid','rpc_http_rejected','rpc_malformed','oversize','wrong_chain','bad_transaction','bad_metadata','not_final_or_status_inconsistent','not_in_finalized_block','bad_receipt','not_finalized','canonical_block_mismatch']);
const reasonOf=(e,signal)=>safeReasons.has(e?.message)?e.message:signal?.aborted&&e?.name==='TimeoutError'?'deadline':'rpc_evidence_invalid';
async function rpc(url,method,params,signal,fetcher){
 // Repeat a transport failure only once, against the same fixed endpoint.
 // No retry on malformed responses, evidence conflicts or finality failures.
 try{return await rpcOnce(url,method,params,signal,fetcher)}
 catch(e){
  if(signal.aborted||!retryable.has(e?.message))throw e;
  await new Promise(resolve=>setTimeout(resolve,250));
  if(signal.aborted)throw Error('deadline');
  return rpcOnce(url,method,params,signal,fetcher);
 }
}
// Solana wire: shortvec signature count, 64-byte signatures, then message;
// verify first signer against exact serialized message rather than a copied ID.
function shortvec(b,p){let n=0,shift=0;for(let i=0;i<3;i++){if(p>=b.length)throw Error('shortvec');const v=b[p++];n|=(v&127)<<shift;if(!(v&128)){if(i&&v===0)throw Error('noncanonical');return [n,p]}shift+=7}throw Error('shortvec')}
function checkSolanaWire(wire,txid,reportedVersion){
 if(!Array.isArray(wire)||wire[1]!=='base64'||typeof wire[0]!=='string')return false;
 try{
 const raw=Buffer.from(wire[0],'base64');if(raw.toString('base64')!==wire[0])return false;
 // V1 has the version marker at wire offset zero, signatures at the tail,
 // and fixed-width address/instruction counts. Verify the exact signed bytes.
 if(raw[0]===0x81){
  if(reportedVersion!==1||raw.length<138||raw.length>4096)return false;
  const n=raw[1],readOnlySigners=raw[2],readOnlyUnsigned=raw[3],mask=raw.readUInt32LE(4),instructions=raw[40],keys=raw[41];
  if(n<1||n>64||readOnlySigners>=n||keys<n||keys>96||readOnlyUnsigned>keys-n||instructions>64||(mask&~31)!==0||![0,3].includes(mask&3))return false;
  const end=raw.length-64*n;let offset=42+32*keys+((mask&3)?8:0)+((mask&4)?4:0)+((mask&8)?4:0)+((mask&16)?4:0);
  if(end<offset+4*instructions)return false;
  let payload=offset+4*instructions;
  for(let i=0;i<instructions;i++){const h=offset+4*i,program=raw[h],accounts=raw[h+1],data=raw.readUInt16LE(h+2);if(program>=keys||payload+accounts+data>end)return false;for(let j=0;j<accounts;j++)if(raw[payload+j]>=keys)return false;payload+=accounts+data;}
  if(payload!==end)return false;
  const sig=raw.subarray(end,end+64);if(!sig.equals(decode58(txid)))return false;
  const pub=raw.subarray(42,74),key=createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),pub]),format:'der',type:'spki'});
  return verify(null,raw.subarray(0,end),key,sig);
 }
 if(raw.length>1232)return false;let [n,p]=shortvec(raw,0);
 if(n<1||n>64||raw.length<=p+n*64)return false;
 const sig=raw.subarray(p,p+64),message=raw.subarray(p+n*64);if(!sig.equals(decode58(txid)))return false;
 let o=0;const version=message[0]&128?0:'legacy';if(reportedVersion!==undefined&&reportedVersion!==version)return false;if(message[0]&128){if(message[0]!==128)return false;o++}
 if(message[o]!==n)return false;o+=3;let [keys,k]=shortvec(message,o);if(keys<n||message.length<k+32*keys)return false;
 const pub=message.subarray(k,k+32);const key=createPublicKey({key:Buffer.concat([Buffer.from('302a300506032b6570032100','hex'),pub]),format:'der',type:'spki'});
 return verify(null,message,key,sig);
 }catch{return false}
}
async function solanaRead(url,id,txid,fetcher,signal){
 const call=(m,p)=>rpc(url,m,p,signal,fetcher);
 if(await call('getGenesisHash',[])!==id)throw Error('wrong_chain');
 const tx=await call('getTransaction',[txid,{encoding:'base64',commitment:'finalized',maxSupportedTransactionVersion:1}]);
 if(!tx||!Number.isSafeInteger(tx.slot)||tx.slot<=0||!tx.meta||!validError(tx.meta.err)||!checkSolanaWire(tx.transaction,txid,tx.version))throw Error('bad_transaction');
 if(!validStored({slot:tx.slot,transaction:{signatures:[txid]},meta:tx.meta},txid))throw Error('bad_metadata');
 const result=await call('getSignatureStatuses',[[txid],{searchTransactionHistory:true}]);const status=result?.value?.[0];
 if(status?.confirmationStatus!=='finalized'||status.slot!==tx.slot||canonical(status.err)!==canonical(tx.meta.err))throw Error('not_final_or_status_inconsistent');
 const block=await call('getBlock',[tx.slot,{commitment:'finalized',transactionDetails:'signatures',rewards:false,maxSupportedTransactionVersion:1}]);
 if(!block||!b58hash(block.blockhash)||!Array.isArray(block.signatures)||!block.signatures.includes(txid))throw Error('not_in_finalized_block');
 return {networkId:id,transactionId:txid,slot:tx.slot,blockHash:block.blockhash,commitment:'finalized',observed:tx.meta.err===null?'succeeded':'failed',error:tx.meta.err,wireHash:hash(tx.transaction[0])};
}
export function createLiveVerifier(fetcher=fetch){
 // Transport injection is for local tests only; the MCP server uses native fetch.
 return async claim=>{
 if(!claim||Object.keys(claim).sort().join(',')!=='chain,commitment,status,transactionId'||claim.commitment!=='finalized'||!['succeeded','failed'].includes(claim.status)||!Object.hasOwn(networks,claim.chain))return refuse(claim,'invalid_or_unsupported_claim');
 const {chain,transactionId,status}=claim;
 if(!validSolanaSignature(transactionId))return refuse(claim,'invalid_transaction_id');
 const {id,sources,backup}=networks[chain];const reader=solanaRead;
 try{
 const signals=sources.map(()=>AbortSignal.timeout(35000)); const results=await Promise.allSettled(sources.map((url,i)=>reader(url,id,transactionId,fetcher,signals[i])));
 const checks=results.map((r,i)=>({source:sources[i],result:r.status==='fulfilled'?'consistent_candidate':'unavailable_or_invalid',...(r.status==='rejected'?{reason:reasonOf(r.reason,signals[i])}:{})}));
 let used=[...sources],observations=results.map(x=>x.status==='fulfilled'?x.value:null),fallback=null;
 const missing=results.map((x,i)=>x.status==='rejected'?i:-1).filter(i=>i>=0);
 if(missing.length){
  // Never replace a provider that returned invalid, conflicting, or non-final evidence.
  // Only one fixed backup, only if exactly one primary succeeded and the other had a transport failure.
  if(!backup||missing.length!==1||!['transient_http','transient_transport','deadline'].includes(checks[missing[0]].reason))return {...refuse(claim,'rpc_evidence_unavailable_or_invalid'),sources:[...sources],sourceChecks:checks};
  const i=missing[0],signal=AbortSignal.timeout(20000);
  try{observations[i]=await reader(backup,id,transactionId,fetcher,signal);used[i]=backup;fallback={replaced:sources[i],reason:checks[i].reason,backup};checks.push({source:backup,result:'consistent_candidate'});}
  catch(e){checks.push({source:backup,result:'unavailable_or_invalid',reason:reasonOf(e,signal)});return {...refuse(claim,'rpc_evidence_unavailable_or_invalid'),sources:[...sources,backup],sourceChecks:checks};}
 }
 const [a,b]=observations;
 if(canonical(a)!==canonical(b))return {...refuse(claim,'rpc_sources_disagree'),sources:used,sourceChecks:checks};
 const evidence={...a,chain,sources:used,...(fallback?{fallback}:{})};
 return {version:'yo-live-status-v0.4',scope:'live_rpc_quorum',claim,verdict:a.observed===status?'verified':'contradicted',observed:a.observed,evidence,evidenceHash:hash(evidence),limitations:['Agreement of two configured RPC endpoints; not independent cryptographic consensus.','Execution status only. Solana first transaction signature verified; RPC execution metadata is not signed by that key.','Two endpoints may share upstream infrastructure.']};
 }catch{return refuse(claim,'rpc_evidence_unavailable_or_invalid')}
 };
}
export const verifyLiveStatus=createLiveVerifier();
