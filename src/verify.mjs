import {createHash} from 'node:crypto';
import {independentlyObserve} from './observe.mjs';
const YO='ornwNKzfS4FFQ81ibSfZLvTwUXgETnsG3YpUxyoPumP',USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
export const evidenceHash=x=>createHash('sha256').update(canonical(x)).digest('hex');
export function checkClaim(claim,tx){
  const base={version:'yo-verify-v0.1',scope:'stored_public_transaction_fixture',chain:'solana',claim,evidenceHash:tx?evidenceHash(tx):null,slot:Number.isSafeInteger(tx?.slot)?tx.slot:null};
  const out=(verdict,reason,observed=null)=>({...base,verdict,reason,observed});
  if(!claim||Object.keys(claim).sort().join(',')!=='amountAtoms,mint,quoteMint,signature'||typeof claim.signature!=='string'||!/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(claim.signature)||claim.mint!==YO||claim.quoteMint!==USDC||typeof claim.amountAtoms!=='string'||!/^[1-9][0-9]{0,39}$/.test(claim.amountAtoms))return out('unsupported','claim_outside_scope');
  if(!tx||tx.meta?.err!==null||tx.transaction?.signatures?.[0]!==claim.signature)return out('unsupported','missing_mismatched_or_failed_transaction');
  const observation=independentlyObserve(tx,claim);
  if(!observation)return out('unsupported','route_or_evidence_not_supported');
  return out(claim.amountAtoms===observation.amountAtoms?'verified':'contradicted','independent_route_balance_check',observation);
}
export function rerun(receipt,tx){try{return canonical(receipt)===canonical(checkClaim(receipt.claim,tx))}catch{return false}}
