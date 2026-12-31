import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verifyStatus } from './src/status.mjs';

const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
const raw = read('./fixtures/dec29-blox-kipseli.json');
const tx = raw.result ?? raw;
const positive = {
  signature: '3LFVfS5nDfehDUJbteHUGdAAa2nePE8D3ySuHGTykW35Uz9M6nyQXK1CnCgWscoBhh8SVDKukdkp2vVnbFUxZhaS',
  status: 'succeeded',
};
const negative = {
  signature: '2tLenRbrDrxt76CsvV2PjNcq3LLY5eMbhPr3LtXwo4evKP3f1aL4vXcLjpToYc7PsfitCzagunpe5TdryAgsXJPt',
  status: 'succeeded',
};
const missing = { signature: '1'.repeat(88), status: 'succeeded' };
const minimal = { slot: tx.slot, transaction: { signatures: [tx.transaction.signatures[0]] }, meta: { err: tx.meta.err } };
const observations = [
  [positive, minimal, 'verified', 487553896, '0b4d6d91aa7dd2de418bcf72286b36be73e0e3b4611b0f8822d736abd8806762'],
  [negative, read('./dataset-v0.2/' + negative.signature + '.json'), 'contradicted', 487647315, '68a779601577ae65796c319cfabf48c62606c361f3c4865cae7ae01494d117f8'],
  [missing, null, 'unsupported', null, null],
];
for (const [claim, evidence, verdict, slot, hash] of observations) {
  const result = verifyStatus(claim, evidence);
  assert.equal(result.verdict, verdict);
  assert.equal(result.slot, slot);
  assert.equal(result.evidenceHash, hash);
  console.log(JSON.stringify(result));
}
console.log('3/3 recorded live agent verdicts reproduced from stored public evidence. No network or model calls.');
