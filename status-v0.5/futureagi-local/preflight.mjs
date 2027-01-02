import {validSolanaSignature} from '../src/evidence-policy.mjs';
const expected='chain,commitment,status,transactionId';
export function validateClaim(c){
 if(!c||typeof c!=='object'||Array.isArray(c)||Object.getPrototypeOf(c)!==Object.prototype||Object.keys(c).sort().join(',')!==expected)return 'invalid_claim_shape';
 if(c.chain!=='solana:mainnet')return 'unsupported_chain';
 if(c.commitment!=='finalized')return 'finality_required';
 if(!['succeeded','failed'].includes(c.status))return 'invalid_status';
 if(!validSolanaSignature(c.transactionId))return 'invalid_signature';
 return null;
}
export async function preflight(claim,execute){
 const reason=validateClaim(claim);
 if(reason)return {stage:'preflight',final:'unsupported',reason,modelRequests:0,toolCalls:0,receipt:null};
 return execute(claim);
}
