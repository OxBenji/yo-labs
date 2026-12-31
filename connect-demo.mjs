import { spawnSync } from 'node:child_process';
import { generateKeyPairSync, sign, verify, createPublicKey, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verifyStatus } from './src/status.mjs';

const raw = JSON.parse(fs.readFileSync(new URL('./fixtures/dec29-blox-kipseli.json', import.meta.url), 'utf8'));
const tx = raw.result ?? raw;
const signature = tx.transaction.signatures[0];
const evidence = {slot: tx.slot, transaction: {signatures: [signature]}, meta: {err: tx.meta.err}};
const bytes = x => Buffer.from(JSON.stringify(x));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const exact = (x,keys) => x && typeof x === 'object' && !Array.isArray(x) && same(Object.keys(x).sort(), [...keys].sort());
const mode = process.argv[2];
const input = () => JSON.parse(fs.readFileSync(0, 'utf8'));
const out = x => console.log(JSON.stringify(x));

if(mode === 'worker') {
  const {task, behavior} = input();
  // Deliberate untruthful worker mode is a controlled negative test, not AI.
  const observed = evidence.meta.err === null ? 'succeeded' : 'failed';
  const verdict = behavior === 'fabricate' ? 'verified' :
    task.claim.signature !== signature ? 'unsupported' : task.claim.status === observed ? 'verified' : 'contradicted';
  const keys = generateKeyPairSync('ed25519');
  const body = {taskId:task.id, claim:task.claim, verdict};
  out({body, signature:sign(null,bytes(body),keys.privateKey).toString('base64'),
       publicKey:keys.publicKey.export({type:'spki',format:'pem'})});
} else if(mode === 'checker') {
  const {task,envelope,pinnedKey} = input();
  const reject = reason => out({accepted:false,reason,final:'not confirmed'});
  try {
    if (!exact(task,['id','claim']) || !exact(task.claim,['signature','status']) ||
        !exact(envelope,['body','signature','publicKey']) || envelope.publicKey !== pinnedKey ||
        !exact(envelope.body,['taskId','claim','verdict']) ||
        envelope.body.taskId !== task.id || !same(envelope.body.claim,task.claim)) reject('task_binding');
    else if (!verify(null,bytes(envelope.body),createPublicKey(pinnedKey),Buffer.from(envelope.signature,'base64'))) reject('signature');
    else {
      const receipt = verifyStatus(task.claim, task.claim.signature === signature ? evidence : null);
      if (envelope.body.verdict !== receipt.verdict) reject('independent_disagreement');
      else out({accepted:true,receipt,final:receipt.verdict === 'verified' ? 'confirmed' : 'not confirmed'});
    }
  } catch { reject('malformed_or_unavailable'); }
} else {
  function processRole(role,payload) {
    const r = spawnSync(process.execPath,[process.argv[1],role],{input:JSON.stringify(payload),encoding:'utf8',timeout:5000,maxBuffer:65536,windowsHide:true});
    if(r.status !== 0) throw Error(role+' failed');
    return JSON.parse(r.stdout);
  }
  const cases = [
    {name:'correct claim',claim:{signature,status:'succeeded'},behavior:'honest',expected:'verified',accepted:true},
    {name:'false claim (honest worker)',claim:{signature,status:'failed'},behavior:'honest',expected:'contradicted',accepted:true},
    {name:'signed false claim (dishonest worker)',claim:{signature,status:'failed'},behavior:'fabricate',reason:'independent_disagreement',accepted:false},
    {name:'missing evidence',claim:{signature:'1'.repeat(88),status:'succeeded'},behavior:'honest',expected:'unsupported',accepted:true},
    {name:'tampered signed answer',claim:{signature,status:'succeeded'},behavior:'honest',tamper:true,reason:'signature',accepted:false},
    {name:'reply bound to wrong task',claim:{signature,status:'succeeded'},behavior:'honest',wrongTask:true,reason:'task_binding',accepted:false},
  ];
  for(const c of cases) {
    const task = {id:randomUUID(),claim:c.claim};
    const envelope=processRole('worker',{task,behavior:c.behavior});
    // First-contact key binding here is only for this local subprocess experiment.
    const pinnedKey=envelope.publicKey;
    if(c.tamper) envelope.body.verdict='contradicted';
    const result=processRole('checker',{task:c.wrongTask ? {...task,id:randomUUID()}:task,envelope,pinnedKey});
    assert.equal(result.accepted,c.accepted);
    assert.equal(result.final,c.expected==='verified'?'confirmed':'not confirmed');
    if(c.accepted) assert.equal(result.receipt.verdict,c.expected);
    else assert.equal(result.reason,c.reason);
    out({test:c.name, ...result});
  }
  console.log('6/6 local worker/checker cases passed. No AI calls, network, wallet or external agents.');
}
