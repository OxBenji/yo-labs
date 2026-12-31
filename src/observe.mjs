
const YO='ornwNKzfS4FFQ81ibSfZLvTwUXgETnsG3YpUxyoPumP', USDC='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', WSOL='So11111111111111111111111111111111111111112';
const SPL='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', T22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', BLOX='BLXJD1miMgFTjCNR9B9KRPnhXMQZQaANvC7EGRVeTphD', ROUTE='3TK9D8aoBFYjYZtKCjciPrVrRStsnvo7KmpcJqDavpaU', PUMP='pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA';
const atoms=x=>{if(typeof x!=='string'||!/^(0|[1-9]\d{0,39})$/.test(x))throw Error('bad amount');return BigInt(x)};
const need=(v)=>{if(!v)throw Error('unsupported or inconsistent evidence')};
// Independent, intentionally narrow verifier: reads balances and token movements directly.
// Does not load the original parser or trust its verdict. Only this known route family.
export function independentlyObserve(tx,claim){
 try {
  need(tx?.meta?.err===null&&tx.transaction?.signatures?.[0]===claim.signature&&claim.mint===YO&&claim.quoteMint===USDC);
  const keys=tx.transaction.message.accountKeys, pre=tx.meta.preTokenBalances, post=tx.meta.postTokenBalances;
  const index=new Map(keys.map((k,i)=>[k.pubkey,i]));need(index.size===keys.length);
  const rows=(arr)=>{const m=new Map();for(const r of arr){need(Number.isInteger(r.accountIndex)&&keys[r.accountIndex]&&!m.has(r.accountIndex));m.set(r.accountIndex,r)}return m};
  const a=rows(pre),b=rows(post);
  const entries=[...a.keys()].filter(i=>b.has(i));
  for(const i of entries){need(a.get(i).mint===b.get(i).mint&&a.get(i).owner===b.get(i).owner)}
  const delta=i=>atoms(b.get(i).uiTokenAmount.amount)-atoms(a.get(i).uiTokenAmount.amount);
  const gain=entries.filter(i=>b.get(i).mint===YO&&keys[index.get(b.get(i).owner)]?.signer===true&&delta(i)>0n);
  need(gain.length===1);const y=gain[0],buyer=b.get(y).owner;
  const debits=entries.filter(i=>b.get(i).owner===buyer&&b.get(i).mint===USDC&&delta(i)<0n);
  need(debits.length===1);const u=debits[0];
  const groups=tx.meta.innerInstructions.filter(g=>tx.transaction.message.instructions[g.index]?.programId===BLOX);
  need(groups.length===1);const ix=groups[0].instructions;
  const routes=ix.map((x,i)=>({x,i})).filter(o=>o.x.programId===ROUTE&&o.x.stackHeight===2);need(routes.length===1);
  const branch=(p)=>{const q=[];for(let j=p+1;j<ix.length&&ix[j].stackHeight>ix[p].stackHeight;j++)q.push(ix[j]);return q};
  const transfer=(x)=>[SPL,T22].includes(x.programId)&&['transfer','transferChecked'].includes(x.parsed?.type);
  const info=x=>x.parsed.info;
  const amount=x=>atoms(info(x).amount??info(x).tokenAmount?.amount);
  const input=branch(routes[0].i).filter(x=>transfer(x)&&x.stackHeight===3&&info(x).source===keys[u].pubkey&&info(x).authority===buyer);
  need(input.length===1);const spend=amount(input[0]), usdcDest=index.get(info(input[0]).destination);
  need(a.has(usdcDest)&&b.has(usdcDest)&&b.get(usdcDest).mint===USDC&&b.get(usdcDest).owner!==buyer&&delta(usdcDest)===spend);
  const routeOut=branch(routes[0].i).filter(x=>transfer(x)&&x!==input[0]);need(routeOut.length===1);
  const w=routeOut[0];need(b.get(index.get(info(w).source))?.mint===WSOL);
  const temp=info(w).destination;need(ix.some(x=>x.programId===SPL&&x.parsed?.type==='initializeAccount3'&&info(x).owner===buyer&&info(x).mint===WSOL&&info(x).account===temp));
  const pumpTransfers=ix.flatMap((x,i)=>x.programId===PUMP&&x.stackHeight===2?branch(i).filter(t=>transfer(t)&&t.stackHeight===3):[]);
  const got=pumpTransfers.filter(x=>x.programId===T22&&info(x).destination===keys[y].pubkey&&info(x).mint===YO);need(got.length===1&&amount(got[0])===delta(y));
  const src=index.get(info(got[0]).source);need(a.has(src)&&b.has(src)&&b.get(src).mint===YO&&delta(src)===-delta(y));
  const out=pumpTransfers.filter(x=>x.programId===SPL&&info(x).source===temp&&info(x).authority===buyer&&info(x).mint===WSOL);
  need(out.length>0&&out.reduce((s,x)=>s+amount(x),0n)===amount(w));
  const buyerOut=ix.filter(x=>transfer(x)&&info(x).source===keys[u].pubkey&&info(x).authority===buyer);
  need(buyerOut.reduce((s,x)=>s+amount(x),0n)===-delta(u)&&spend>0n);
  return {amountAtoms:spend.toString(),walletDebitAtoms:(-delta(u)).toString(),receivedAtoms:delta(y).toString(),basis:'independent-route-balances-v1'};
 }catch{return null}
}
