import fs from 'node:fs';import assert from 'node:assert/strict';import {checkClaim,rerun} from './src/verify.mjs';
const read=n=>JSON.parse(fs.readFileSync(new URL(n,import.meta.url),'utf8').replace(/^\uFEFF/,''));
const tx=read('./fixtures/dec29-blox-kipseli.json');
const claim={signature:tx.transaction.signatures[0],mint:'ornwNKzfS4FFQ81ibSfZLvTwUXgETnsG3YpUxyoPumP',quoteMint:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',amountAtoms:'252297000'};
const yes=checkClaim(claim,tx),no=checkClaim({...claim,amountAtoms:'255000000'},tx),unknown=checkClaim(claim,null);
assert.equal(yes.verdict,'verified');assert.equal(yes.observed.walletDebitAtoms,'255000000');assert.equal(yes.observed.receivedAtoms,'17850374120227');assert.equal(yes.evidenceHash,'d66ec6bb5e3b9d992656de98bd3cff8c8ca21b38e37cde190e9080a10af098f7');assert.equal(no.verdict,'contradicted');assert.equal(unknown.verdict,'unsupported');
assert(rerun(yes,tx));const forged=structuredClone(yes);forged.observed.amountAtoms='255000000';assert(!rerun(forged,tx));const changed=structuredClone(tx);changed.meta.fee+=1;assert(!rerun(yes,changed));const failed=structuredClone(tx);failed.meta.err={syntheticFailure:true};assert.equal(checkClaim(claim,failed).verdict,'unsupported');assert.equal(checkClaim({...claim,amountAtoms:'1e9'},tx).verdict,'unsupported');
assert.equal(checkClaim({...claim,mint:claim.quoteMint},tx).verdict,'unsupported');assert.equal(checkClaim({...claim,signature:'1'.repeat(88)},tx).verdict,'unsupported');assert.equal(checkClaim(claim,{...tx,meta:{...tx.meta,innerInstructions:[]}}).verdict,'unsupported');
console.log(JSON.stringify({verified:yes,contradicted:no,unsupported:unknown},null,2));console.log('14 assertions passed; one real stored transaction and synthetic negative cases. No network calls.');
