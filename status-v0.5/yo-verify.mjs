import {readFileSync,statSync} from 'node:fs';
import {createStatusChecker,replay} from './src/status-envelope.mjs';
const [command,...args]=process.argv.slice(2);
const checker=createStatusChecker();
const read=p=>{const s=statSync(p);if(!s.isFile()||s.size>4_000_000)throw Error('invalid_file');return JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));};
const print=(r,code)=>{console.log(JSON.stringify(r));process.exitCode=code;};
const invalid=()=>print({verdict:'unsupported',reason:'invalid_usage',usage:'node yo-verify.mjs check SIGNATURE succeeded|failed | replay SIGNATURE succeeded|failed FIXTURE | rerun RECEIPT'},64);
const claim=(transactionId,status)=>({chain:'solana:mainnet',transactionId,status,commitment:'finalized'});
try{
 if(command==='check'&&args.length===2){const r=await checker.check(claim(...args));print(r,r.verdict==='verified'?0:r.verdict==='contradicted'?1:2);}
 else if(command==='replay'&&args.length===3){const r=replay(claim(args[0],args[1]),read(args[2]));print(r,r.verdict==='stored_match'?0:r.verdict==='stored_mismatch'?1:2);}
 else if(command==='rerun'&&args.length===1){const r=await checker.rerun(read(args[0]));print(r,r.matches?0:r.reason==='receipt_differs'?1:2);}
 else invalid();
}catch{print({verdict:'unsupported',reason:'invalid_input_file'},2);}
