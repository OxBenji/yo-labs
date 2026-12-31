import fs from 'node:fs';
import assert from 'node:assert/strict';
import {verifyDflow} from './src/dflow.mjs';
const labels=[
['3Wbh2ZPYd26SQZNoTvKJdsBTewrpxVGRd6uSagpVdCvwQoNUhS4e47eDeJDpN1YM7fqSxi7UtHFE2hCyAvuE1xFE','138845','140035','9089172849'],
['5BmbK9JjpyHtKErcsP7h6TexKRNp1rxVTgtg8YVccVee87Bi6oRKmN1kXvWaDLgfmDD3d5K9xQsH69mnqcKyV8U9','10290000','10500000','678720345259']
];
for(const [signature,amount,debit,received] of labels){
 const tx=JSON.parse(fs.readFileSync(new URL('./fixtures/dflow/'+signature+'.json',import.meta.url),'utf8'));
 const claim={signature,amountAtoms:amount,mint:'ornwNKzfS4FFQ81ibSfZLvTwUXgETnsG3YpUxyoPumP',quoteMint:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'};
 const r=verifyDflow(claim,tx);console.log(JSON.stringify(r));assert.equal(r.verdict,'verified');assert.equal(r.observed.walletDebitAtoms,debit);assert.equal(r.observed.receivedAtoms,received);
 assert.equal(verifyDflow({...claim,amountAtoms:debit},tx).verdict,'contradicted');
 assert.equal(verifyDflow(claim,null).verdict,'unsupported');
 const fail=structuredClone(tx);fail.meta.err={InstructionError:[0,1]};assert.equal(verifyDflow(claim,fail).verdict,'unsupported');
 const tamper=structuredClone(tx);const g=tamper.meta.innerInstructions.find(x=>x.instructions.some(i=>i.parsed?.info?.amount===amount));g.instructions.find(i=>i.parsed?.info?.amount===amount).parsed.info.amount='1';assert.equal(verifyDflow(claim,tamper).verdict,'unsupported');
 const wrong=structuredClone(tx);wrong.transaction.signatures[0]='1'.repeat(88);assert.equal(verifyDflow(claim,wrong).verdict,'unsupported');
}
console.log('2/2 DFlow development fixtures verified; total-debit claims contradicted; missing, failed, tampered and mismatched evidence refused.');
