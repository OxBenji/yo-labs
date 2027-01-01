// The fixture evaluators are intentionally not a source of live-chain truth.
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function decode58(s){
 if(typeof s!=='string'||s.length>128||!s.length)return null;
 let n=0n;for(const c of s){const v=alphabet.indexOf(c);if(v<0)return null;n=n*58n+BigInt(v)}
 let hex=n.toString(16);if(hex.length%2)hex='0'+hex;
 const body=n===0n?Buffer.alloc(0):Buffer.from(hex,'hex');let z=0;while(s[z]==='1')z++;
 return Buffer.concat([Buffer.alloc(z),body]);
}
export const validSolanaSignature=s=>{const b=decode58(s);return b?.length===64};
export function validError(e){
 if(e===null)return true;
 if(typeof e==='string')return /^[A-Z][A-Za-z0-9]{1,79}$/.test(e);
 if(!e||typeof e!=='object'||Array.isArray(e)||Object.keys(e).length!==1)return false;
 const [key]=Object.keys(e);const val=e[key];
 return /^[A-Z][A-Za-z0-9]{1,79}$/.test(key)&&val!==undefined&&val!==null&&!(typeof val==='object'&&!Object.keys(val).length);
}
export function validStored(tx,signature){
 if(!tx||typeof tx!=='object'||!validSolanaSignature(signature)||tx.transaction?.signatures?.[0]!==signature||!Number.isSafeInteger(tx.slot)||tx.slot<=0||!tx.meta||!validError(tx.meta.err))return false;
 if(tx.chain!==undefined&&!['solana','solana:mainnet'].includes(tx.chain))return false;
 if(tx.confirmationStatus!==undefined&&tx.confirmationStatus!=='finalized')return false;
 if(tx.commitment!==undefined&&tx.commitment!=='finalized')return false;
 if(Object.hasOwn(tx.meta,'status')){
  const st=tx.meta.status;if(!st||typeof st!=='object'||Array.isArray(st)||Object.keys(st).length!==1)return false;
  if(tx.meta.err===null){if(!Object.hasOwn(st,'Ok')||st.Ok!==null)return false}
  else if(!Object.hasOwn(st,'Err')||JSON.stringify(st.Err)!==JSON.stringify(tx.meta.err))return false;
 }
 return true;
}
export const storedVerdict=(match)=>match?'evidence_matches':'evidence_conflicts';
