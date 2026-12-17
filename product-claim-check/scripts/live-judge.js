'use strict';
const fs=require('node:fs'),path=require('node:path'),{createJudge,createBudget}=require('../lib/jev');
const root=path.resolve(__dirname,'..'),spendFile=path.join(root,'evidence/jev-spend.json'),lockFile=path.join(root,'evidence/jev-live.lock');
function session({live=false}={}){
 fs.mkdirSync(path.dirname(spendFile),{recursive:true});
 let prior={live:false,spentUsd:0,calls:[],note:'No live Jev requests made.'},lock;
 if(fs.existsSync(spendFile))prior=JSON.parse(fs.readFileSync(spendFile,'utf8'));
 if(!Number.isFinite(prior.spentUsd)||prior.spentUsd<0||!Array.isArray(prior.calls))throw Error('spend_ledger_invalid');
 // Without a key no call can happen, so nothing may be written up as a live run.
 if(live&&!process.env.TYPESAFE_API_KEY)throw Error('judge_credentials_unbound');
 if(live)lock=fs.openSync(lockFile,'wx');
 const budget=createBudget({spent:prior.spentUsd}),judge=live?createJudge({live:true,budget}):undefined;
 return {judge,finish(){
  const report=budget.report(),spentUsd=live?report.spentUsd:prior.spentUsd;
  const calls=[...prior.calls,...(live?report.calls:[])];
  const record={live:calls.length>0,spentUsd,calls,note:live?'Validated calls use measured tokens; unverifiable dispatches charge the reserved maximum.':'No live requests in this session.'};
  fs.writeFileSync(spendFile,JSON.stringify(record,null,2)+'\n');
  if(lock!==undefined){fs.closeSync(lock);fs.unlinkSync(lockFile);lock=undefined;}
  return record;
 }};
}
if(require.main===module)console.log('Use scripts/eval.js or scripts/run-holdout.js with --live to enable the guarded server judge.');
module.exports={session};

