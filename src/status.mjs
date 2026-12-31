import {evidenceHash} from './verify.mjs';
const validSignature=s=>typeof s==='string'&&/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(s);
export function verifyStatus(claim,tx){
 const valid=claim&&Object.keys(claim).sort().join(',')==='signature,status'&&validSignature(claim.signature)&&['succeeded','failed'].includes(claim.status);
 const evidence=tx&&typeof tx==='object'&&tx.transaction?.signatures?.[0]===claim?.signature&&Number.isSafeInteger(tx.slot)&&tx.slot>=0&&tx.meta&&Object.hasOwn(tx.meta,'err')&&(tx.meta.err===null||typeof tx.meta.err==='object'||typeof tx.meta.err==='string');
 const base={version:'yo-status-v0.2',scope:'stored_rpc_response_status',claim,slot:evidence?tx.slot:null,evidenceHash:evidence?evidenceHash(tx):null};
 if(!valid||!evidence)return {...base,verdict:'unsupported',observed:null};
 const observed=tx.meta.err===null?'succeeded':'failed';
 return {...base,verdict:observed===claim.status?'verified':'contradicted',observed};
}
