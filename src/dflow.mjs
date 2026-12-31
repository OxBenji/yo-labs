import { evidenceHash } from './verify.mjs';
const YO='ornwNKzfS4FFQ81ibSfZLvTwUXgETnsG3YpUxyoPumP', USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', WSOL='So11111111111111111111111111111111111111112';
const SPL='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', T22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const DF='DF1ow4tspfHX9JwWJsAb9epbkA8hmpSEAtxXy1V27QBH', PUMP='pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA';
const RAY='675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8', HOP='HpNfyc2Saw7RKkQd8nEL4khUcuPhQ7WwY1B2qjx8jxFq', DIRECT='BiSoNHVpsVZW2F7rx2eQ59yQwKxzU5NvBcmKshCSUypi';
const need=(x)=>{if(!x)throw Error('unsupported')};
const atoms=x=>{need(typeof x==='string'&&/^(0|[1-9][0-9]{0,39})$/.test(x));return BigInt(x)};
const isTransfer=x=>[SPL,T22].includes(x.programId)&&['transfer','transferChecked'].includes(x.parsed?.type);
const info=x=>x.parsed.info;
const amt=x=>atoms(info(x).amount??info(x).tokenAmount?.amount);
const sum=xs=>xs.reduce((s,x)=>s+amt(x),0n);
const init=(ix,account,mint,owner)=>ix.some(x=>[SPL,T22].includes(x.programId)&&x.parsed?.type==='initializeAccount3'&&info(x).account===account&&info(x).mint===mint&&info(x).owner===owner);

function observe(tx,claim){
  need(tx.meta?.err===null&&tx.transaction?.signatures?.[0]===claim.signature&&Number.isSafeInteger(tx.slot));
  const {accountKeys:keys,instructions:outer}=tx.transaction.message;
  const map=new Map(keys.map((k,i)=>[k.pubkey,i]));need(map.size===keys.length);
  const rows=arr=>{const m=new Map();for(const r of arr){need(Number.isInteger(r.accountIndex)&&keys[r.accountIndex]&&!m.has(r.accountIndex));m.set(r.accountIndex,r)}return m};
  const pre=rows(tx.meta.preTokenBalances),post=rows(tx.meta.postTokenBalances);
  for(const [i,r] of post)if(pre.has(i)){need(pre.get(i).owner===r.owner&&pre.get(i).mint===r.mint&&pre.get(i).uiTokenAmount.decimals===r.uiTokenAmount.decimals)}
  const delta=i=>{need(post.has(i));return atoms(post.get(i).uiTokenAmount.amount)-(pre.has(i)?atoms(pre.get(i).uiTokenAmount.amount):0n)};
  const get=addr=>post.get(map.get(addr));
  const balanceMatch=(addr,mint,x)=>{const i=map.get(addr);need(pre.has(i)&&post.get(i)?.mint===mint&&delta(i)===x)};
  const groups=tx.meta.innerInstructions.filter(g=>outer[g.index]?.programId===DF);need(groups.length===1&&outer.filter(x=>x.programId===DF).length===1);
  const ix=groups[0].instructions;need(ix.every(x=>Number.isInteger(x.stackHeight)&&x.stackHeight>=2));
  const branches=program=>ix.flatMap((x,i)=>{if(x.programId!==program||x.stackHeight!==2)return[];const a=[];for(let j=i+1;j<ix.length&&ix[j].stackHeight>2;j++)if(ix[j].stackHeight===3&&isTransfer(ix[j]))a.push(ix[j]);return[a]});
  const gains=[...post].filter(([i,r])=>r.mint===YO&&keys[map.get(r.owner)]?.signer===true&&delta(i)>0n);need(gains.length===1);
  const [yi,yr]=gains[0], buyer=yr.owner, ya=keys[yi].pubkey;
  if(!pre.has(yi))need(init(ix,ya,YO,buyer));
  const debits=[...post].filter(([i,r])=>r.mint===USDC&&r.owner===buyer&&pre.has(i)&&delta(i)<0n);need(debits.length===1);
  const [ui]=debits[0], ua=keys[ui].pubkey, debit=-delta(ui);
  const allTransfers=[...outer,...tx.meta.innerInstructions.flatMap(g=>g.instructions)].filter(isTransfer);
  const spends=allTransfers.filter(x=>info(x).source===ua);need(spends.length===2&&spends.every(x=>x.programId===SPL&&info(x).authority===buyer&&amt(x)>0n)&&sum(spends)===debit);
  need(!allTransfers.some(x=>info(x).destination===ua));
  const pickInput=(bs)=>{need(bs.length===1&&bs[0].length===2);const hits=bs[0].filter(x=>info(x).source===ua&&info(x).authority===buyer);need(hits.length===1);return [hits[0],bs[0].find(x=>x!==hits[0])]};
  let input,sol;
  const direct=branches(DIRECT),ray=branches(RAY),hop=branches(HOP);
  if(direct.length===1&&ray.length===0&&hop.length===0){[input,sol]=pickInput(direct)}
  else if(direct.length===0&&ray.length===1&&hop.length===1){
    let middle;[input,middle]=pickInput(ray);need(hop[0].length===2);
    const intermediate=info(middle).destination, midSrc=get(info(middle).source);
    need(midSrc&&midSrc.mint!==USDC&&midSrc.mint!==WSOL&&midSrc.mint!==YO&&init(ix,intermediate,midSrc.mint,buyer));
    const midSend=hop[0].filter(x=>info(x).source===intermediate&&info(x).authority===buyer);
    need(midSend.length===1&&amt(midSend[0])===amt(middle));
    balanceMatch(info(middle).source,midSrc.mint,-amt(middle));balanceMatch(info(midSend[0]).destination,midSrc.mint,amt(middle));
    need(allTransfers.filter(x=>info(x).source===intermediate||info(x).destination===intermediate).length===2);
    sol=hop[0].find(x=>x!==midSend[0]);
  } else throw Error('route');
  need(spends.includes(input)&&get(info(input).destination)?.owner!==buyer);
  const fee=spends.find(x=>x!==input);need(get(info(fee).destination)?.owner!==buyer&&info(fee).destination!==info(input).destination);
  need((outer.includes(fee) || (ix.includes(fee)&&fee.stackHeight===2))&& !outer.includes(input));
  balanceMatch(info(input).destination,USDC,amt(input));balanceMatch(info(fee).destination,USDC,amt(fee));
  const temp=info(sol).destination;need(init(ix,temp,WSOL,buyer));balanceMatch(info(sol).source,WSOL,-amt(sol));
  const p=branches(PUMP).filter(xs=>xs.some(x=>info(x).destination===ya&&info(x).mint===YO));need(p.length===1&&p[0].length===3);
  const got=p[0].filter(x=>x.programId===T22&&info(x).destination===ya&&info(x).mint===YO);
  need(got.length===1&&amt(got[0])===delta(yi));balanceMatch(info(got[0]).source,YO,-delta(yi));
  const solOut=p[0].filter(x=>x.programId===SPL&&info(x).source===temp&&info(x).authority===buyer&&info(x).mint===WSOL);
  need(solOut.length===2&&sum(solOut)===amt(sol)&&allTransfers.filter(x=>info(x).source===temp||info(x).destination===temp).length===3);
  for(const x of solOut)balanceMatch(info(x).destination,WSOL,amt(x));
  need(allTransfers.filter(x=>info(x).source===ya||info(x).destination===ya).length===1);
  return {amountAtoms:amt(input).toString(),walletDebitAtoms:debit.toString(),separateDebitAtoms:amt(fee).toString(),receivedAtoms:delta(yi).toString(),basis:'dflow-pumpswap-narrow-v1'};
}
export function verifyDflow(claim,tx){
  const base={version:'yo-dflow-v0.1',scope:'stored_rpc_response_two_route_families',claim,slot:Number.isSafeInteger(tx?.slot)?tx.slot:null,evidenceHash:tx?evidenceHash(tx):null};
  try{
    need(claim&&Object.keys(claim).sort().join(',')==='amountAtoms,mint,quoteMint,signature'&&claim.mint===YO&&claim.quoteMint===USDC&&/^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(claim.signature)&&atoms(claim.amountAtoms)>0n);
    const observation=observe(tx,claim);
    return {...base,verdict:observation.amountAtoms===claim.amountAtoms?'verified':'contradicted',observed:observation};
  }catch{return {...base,verdict:'unsupported',observed:null}}
}
