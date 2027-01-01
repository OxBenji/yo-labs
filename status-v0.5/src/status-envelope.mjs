import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {canonical,verifyLiveStatus} from './live-status.mjs';
import {validSolanaSignature,validStored} from './evidence-policy.mjs';
import {liveReceiptMatches} from './receipt-contract.mjs';

const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
const files=['live-status.mjs','evidence-policy.mjs','receipt-contract.mjs','status-envelope.mjs','../yo-verify.mjs'];
const checkerSha256=createHash('sha256').update(canonical(files.map(f=>[f,createHash('sha256').update(readFileSync(new URL(f,import.meta.url))).digest('hex')]))).digest('hex');
const schemaVersion='yo-status-receipt-v1';
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const claimValid=c=>obj(c)&&Object.keys(c).sort().join(',')==='chain,commitment,status,transactionId'&&c.chain==='solana:mainnet'&&c.commitment==='finalized'&&['succeeded','failed'].includes(c.status)&&validSolanaSignature(c.transactionId);
const copy=x=>JSON.parse(JSON.stringify(x));
function envelope(mode,claim,{verdict='unsupported',reason=null,observed=null,evidence=null,evidenceHash=null,sourceChecks=null}={}){
 const r={schemaVersion,checkerVersion:'0.5.0-candidate',checkerSha256,evidenceMode:mode,chain:'solana:mainnet',cluster:mode==='server_fetched'&&evidence?'mainnet-beta':null,transactionId:claim?.transactionId??null,slot:evidence?.slot??null,commitment:mode==='server_fetched'&&evidence?'finalized':null,claim:claim??null,verdict,reason,observed,evidence,evidenceHash,sourceChecks,limitation:mode==='server_fetched'?'Fixed RPC agreement only; first signature authenticates transaction message, not execution metadata.': 'Stored evidence only; origin and chain truth are not authenticated.'};
 return {...r,receiptSha256:hash(r)};
}
function integrity(r){
 try {if(!obj(r)||r.schemaVersion!==schemaVersion||r.checkerSha256!==checkerSha256)return false;const {receiptSha256,...rest}=r;return hash(rest)===receiptSha256;}catch{return false;}
}
function definitive(r){
 try{return integrity(r)&&r.evidenceMode==='server_fetched'&&claimValid(r.claim)&&['verified','contradicted'].includes(r.verdict)&&
 r.chain===r.claim.chain&&r.cluster==='mainnet-beta'&&r.transactionId===r.claim.transactionId&&r.slot===r.evidence?.slot&&r.commitment==='finalized'&&liveReceiptMatches({...r,scope:'live_rpc_quorum',version:'yo-live-status-v0.4'},r.claim);}catch{return false;}
}
// Transport injection remains local test-only. The CLI always uses the default.
export function createStatusChecker(core=verifyLiveStatus){
 async function check(input,...extra){
  if(extra.length||!claimValid(input))return envelope('server_fetched',null,{reason:'invalid_or_unsupported_claim'});
  const c=copy(input);
  try{
   const r=await core(c);
   if(r?.verdict==='unsupported')return envelope('server_fetched',c,{reason:r.reason??'rpc_evidence_unavailable_or_invalid',sourceChecks:r.sourceChecks??null});
   if(!['verified','contradicted'].includes(r?.verdict)||canonical(r.claim)!==canonical(c)||!liveReceiptMatches(r,c))return envelope('server_fetched',c,{reason:'receipt_contract_failed'});
   return envelope('server_fetched',c,{verdict:r.verdict,observed:r.observed,evidence:r.evidence,evidenceHash:r.evidenceHash});
  }catch{return envelope('server_fetched',c,{reason:'rpc_evidence_unavailable_or_invalid'});}
 }
 async function rerun(saved){
  if(!definitive(saved))return {matches:false,reason:'not_a_consistent_live_receipt',receipt:null};
  const fresh=await check(saved.claim);
  if(!definitive(fresh))return {matches:false,reason:'fresh_check_unsupported',receipt:fresh};
  const matches=fresh.receiptSha256===saved.receiptSha256;
  return {matches,reason:matches?'recomputed_exact_receipt':'receipt_differs',receipt:fresh};
 }
 return {check,rerun};
}
export function replay(input,tx){
 if(!claimValid(input))return envelope('stored_replay',null,{reason:'invalid_or_unsupported_claim'});
 const c=copy(input);
 try {
  if(!obj(tx)||!obj(tx.meta)||!obj(tx.transaction)||!Array.isArray(tx.transaction.signatures)||!validStored(tx,c.transactionId)||['chainId','networkId','cluster','genesisHash'].some(k=>Object.hasOwn(tx,k)))return envelope('stored_replay',c,{reason:'invalid_stored_evidence'});
  const observed=tx.meta.err===null?'succeeded':'failed';
  return envelope('stored_replay',c,{verdict:observed===c.status?'stored_match':'stored_mismatch',reason:'stored_evidence_only',observed,evidence:{slot:tx.slot,transactionId:c.transactionId},evidenceHash:hash(tx)});
 }catch{return envelope('stored_replay',c,{reason:'invalid_stored_evidence'});}
}
