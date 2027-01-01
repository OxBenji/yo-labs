import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createLiveVerifier} from './src/live-status.mjs';
import {createStatusChecker} from './src/status-envelope.mjs';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58=b=>{let n=BigInt('0x'+b.toString('hex')),s='';while(n){s=alphabet[Number(n%58n)]+s;n/=58n}for(const x of b){if(x)break;s='1'+s}return s};
const {privateKey,publicKey}=generateKeyPairSync('ed25519'),pub=publicKey.export({format:'der',type:'spki'}).subarray(-32);
const msg=Buffer.concat([Buffer.from([1,0,0,1]),pub,Buffer.alloc(32,7),Buffer.from([0])]),sig=sign(null,msg,privateKey),id=b58(sig),wire=Buffer.concat([Buffer.from([1]),sig,msg]);
const claim={chain:'solana:mainnet',transactionId:id,status:'succeeded',commitment:'finalized'};
const A='https://api.mainnet-beta.solana.com',B='https://solana-rpc.publicnode.com',gen='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',blockhash=b58(Buffer.alloc(32,9));
const scenarios=[
 ['healthy',null,'verified','verified'],
 ['primary status contradicts own transaction metadata','status','verified','unsupported'],
 ['entire primary reports wrong network','genesis','verified','unsupported'],
 ['primary missing block inclusion','block','verified','unsupported'],
 ['primary altered wire bytes','signature','verified','unsupported'],
 ['one provider claims success but other consistently reports failure','disagree','verified','unsupported'],
];
for(const [name,fault,baselineExpected,yoExpected] of scenarios)test(name,async()=>{
 function response(url,method){
 const err=fault==='disagree'&&url===B?'AccountNotFound':fault==='status'&&url===A&&method==='getTransaction'?'AccountNotFound':null;
 let raw=Buffer.from(wire);if(fault==='signature'&&url===A)raw[1]^=1;
 return {getGenesisHash:fault==='genesis'&&url===A?'wrong':gen,getTransaction:{slot:456,version:'legacy',transaction:[raw.toString('base64'),'base64'],meta:{err}},getSignatureStatuses:{value:[{slot:456,err,confirmationStatus:'finalized'}]},getBlock:{blockhash,signatures:fault==='block'&&url===A?[]:[id]}}[method];
 }
 const baseline=response(A,'getSignatureStatuses').value[0];const baselineVerdict=baseline.confirmationStatus!=='finalized'?'unsupported':baseline.err===null?'verified':'contradicted';
 const hardened=createStatusChecker(createLiveVerifier(async(url,opt)=>Response.json({jsonrpc:'2.0',id:1,result:response(url,JSON.parse(opt.body).method)})));
 const r=await hardened.check(claim);assert.equal(baselineVerdict,baselineExpected);assert.equal(r.verdict,yoExpected);
});
