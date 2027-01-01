import {canonical} from './live-status.mjs';
import {createHash} from 'node:crypto';
import {decode58} from './evidence-policy.mjs';
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
// Match the fixed verifier configuration. This is a receipt contract check,
// not authentication of an untrusted verifier or independent chain consensus.
const expectedNetwork=Object.freeze({
 'solana:mainnet':{id:'5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',sources:['https://api.mainnet-beta.solana.com','https://solana-rpc.publicnode.com'],backup:'https://solana.api.pocket.network'}
});
function validSources(e,n){
 if(!Object.hasOwn(e,'fallback'))return canonical(e.sources)===canonical(n.sources);
 const f=e.fallback;if(!n.backup||!f||Object.keys(f).sort().join(',')!=='backup,reason,replaced'||f.backup!==n.backup||!['transient_http','transient_transport','deadline'].includes(f.reason)||!n.sources.includes(f.replaced))return false;
 return canonical(e.sources)===canonical(n.sources.map(s=>s===f.replaced?n.backup:s));
}
export function liveReceiptMatches(r,c){
 const e=r.evidence,network=Object.hasOwn(expectedNetwork,c.chain)?expectedNetwork[c.chain]:null;
 if(!network||r.version!=='yo-live-status-v0.4'||r.scope!=='live_rpc_quorum'||c.commitment!=='finalized'||!['succeeded','failed'].includes(c.status)||!e||typeof e!=='object'||!['succeeded','failed'].includes(r.observed)||r.observed!==e.observed||e.chain!==c.chain||e.networkId!==network.id||!validSources(e,network)||e.commitment!==c.commitment||typeof e.transactionId!=='string'||typeof c.transactionId!=='string'||r.evidenceHash!==hash(e)||(r.verdict==='verified')!==(r.observed===c.status))return false;
 return e.transactionId===c.transactionId&&Number.isSafeInteger(e.slot)&&e.slot>0&&decode58(e.blockHash)?.length===32&&decode58(e.transactionId)?.length===64;
}

