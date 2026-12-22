'use strict';
const fs=require('node:fs'),path=require('node:path'),{run}=require('../lib/engine'),{createBudget,mockTransport}=require('../lib/jev'),{parse,date,own}=require('../lib/schema'),{sourceDigest,verify}=require('../lib/audit');
const scenarios=['LIVE','CLEAR_200','RISK_200','LOW_CONFIDENCE_200','HTTP_500','TIMEOUT','MALFORMED_JSON','FAULT'],root=path.resolve(__dirname,'..');
function modeArgs(args){const choices=['--judge-off','--simulated','--live'].filter(x=>args.includes(x));if(choices.length!==1||args.filter(x=>choices.includes(x)).length!==1)throw Error('exactly one of --judge-off / --simulated / --live is required');return choices[0]==='--judge-off'?'off':choices[0].slice(2);}
function option(args,name,fallback){const n=args.indexOf(name);if(n<0)return fallback;if(!args[n+1]||args[n+1].startsWith('--'))throw Error('missing '+name);return args[n+1];}
function rejectLabels(v){if(!v||typeof v!=='object')return;for(const k of Object.keys(v)){if(['labels','expected','category','clean_control','rationale'].includes(k))throw Error('runner rejects labels');rejectLabels(v[k]);}}
function validateRows(cases){if(!Array.isArray(cases))throw Error('cases must be an array');const refs=new Set();for(const c of cases){rejectLabels(c);if(!c||typeof c!=='object'||Object.keys(c).sort().join(',')!=='input,now,ref,transport_scenario'||typeof c.ref!=='string'||refs.has(c.ref)||!own(c,'input')||!Number.isFinite(date(c.now))||!scenarios.includes(c.transport_scenario))throw Error('invalid case row or transport_scenario');refs.add(c.ref);}}
function atomic(file,body){fs.mkdirSync(path.dirname(file),{recursive:true});const temp=file+'.pending';fs.writeFileSync(temp,JSON.stringify(body,null,2)+'\n');fs.renameSync(temp,file);}
function setSwitches(mode){process.env.GATE_ENABLED='true';process.env.JUDGE_ENABLED=mode==='off'?'false':'true';const switches={GATE_ENABLED:process.env.GATE_ENABLED,JUDGE_ENABLED:process.env.JUDGE_ENABLED};console.log(JSON.stringify({mode,...switches}));return switches;}
function lockLedger(file){
 const lock=file+'.lock';fs.mkdirSync(path.dirname(file),{recursive:true});let fd;
 try{fd=fs.openSync(lock,'wx');}catch(error){if(error.code==='EEXIST'){const ageMs=Math.max(0,Date.now()-fs.statSync(lock).mtimeMs);throw Error('Spend ledger locked; ageMs='+ageMs+'; stale locks require operator review.');}throw error;}
 return ()=>{fs.closeSync(fd);fs.unlinkSync(lock);};
}
async function execute(cases,options={}){
 const release=options.mode==='live'?lockLedger(options.ledgerPath??path.join(root,'evidence/spend-ledger.json')):()=>{};
 try{return await executeLocked(cases,options);}finally{release();}
}
async function executeLocked(cases,{mode,out,limit,capUsd=0.005,ledgerPath=path.join(root,'evidence/spend-ledger.json')}={}){
 if(!['off','simulated','live'].includes(mode))throw Error('explicit mode required');validateRows(cases);
 if(limit!==undefined&&(!Number.isSafeInteger(limit)||limit<1))throw Error('limit must be a positive integer');if(!Number.isFinite(capUsd)||capUsd<0)throw Error('invalid cap');
 const env=setSwitches(mode),digest=sourceDigest(),results=[],auditRecords=[];
 const prior=mode==='live'&&fs.existsSync(ledgerPath)?parse(fs.readFileSync(ledgerPath,'utf8')):{spent:0,reserved:0};
 const budget=createBudget({cap:capUsd,spent:prior.spent,reserved:prior.reserved,persist:mode==='live'?state=>atomic(ledgerPath,{...state,mode:'live',sourceDigest:digest}):()=>{}});
 if(mode==='live')atomic(ledgerPath,{...budget.state,mode:'live',sourceDigest:digest});
 for(const c of cases.slice(0,limit??cases.length)){
  const live=mode==='live'&&c.transport_scenario==='LIVE',judgeMode=mode==='off'?'off':live?'live':'simulated';let observed;
  const result=await run(c.input,{now:c.now,env,mode:judgeMode,key:live?process.env.TYPESAFE_API_KEY:undefined,endpoint:live?process.env.TYPESAFE_API_URL:undefined,transport:judgeMode==='simulated'?mockTransport(c.transport_scenario==='LIVE'?'CLEAR_200':c.transport_scenario):undefined,budget,sourceDigest:digest,previousHash:auditRecords.at(-1)?.hash,persist:async record=>{auditRecords.push(record);if(out)atomic(out+'.audit.json',{sourceDigest:digest,mode,switches:env,auditRecords});return true;},observe:o=>{observed=o;}});
  results.push({ref:c.ref,transport_scenario:c.transport_scenario,provenance:observed?.judge.provenance??'none',calls:observed?.judge.calls??0,result});
 }
 if(!verify(auditRecords))throw Error('audit chain invalid');
 const report={mode,sourceDigest:digest,switches:env,notice:mode==='simulated'?'Simulated results are not live evidence.':mode==='off'?'Judge-off results are not live evidence.':'Only LIVE scenarios with text use live transport.',key_available:mode==='live'?!!process.env.TYPESAFE_API_KEY:false,budget:mode==='live'?budget.state:{cap:capUsd,spent:0,reserved:0},results,auditRecords};
 if(out)atomic(out,report);return report;
}
async function main(args=process.argv.slice(2)){const mode=modeArgs(args),casesPath=option(args,'--cases'),out=option(args,'--out');if(!casesPath||!out)throw Error('--cases and --out required');if(path.resolve(casesPath).includes(path.sep+'answer-key'+path.sep))throw Error('sealed cases belong to eval.js');const report=await execute(parse(fs.readFileSync(casesPath,'utf8')),{mode,out,limit:args.includes('--limit')?Number(option(args,'--limit')):undefined,capUsd:Number(option(args,'--cap-usd','0.005'))});console.log(JSON.stringify({mode,cases:report.results.length,sourceDigest:report.sourceDigest,spent:report.budget.spent,JUDGE_BUDGET_STOP:report.results.filter(r=>r.result.reasons.includes('JUDGE_BUDGET_STOP')).length}));}
if(require.main===module)main().catch(error=>{console.error('Runner stopped: '+error.message);process.exitCode=1;});
module.exports={execute,sourceDigest,setSwitches,modeArgs,option,validateRows,atomic,main,lockLedger};
