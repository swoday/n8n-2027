'use strict';
const fs=require('node:fs'),path=require('node:path'),{createBudget,createJudge}=require('../lib/jev'),cfg=require('../config/jev.json');
const evidence=path.resolve(__dirname,'../evidence'),ledger=path.join(evidence,'jev-spend.json'),lock=path.join(evidence,'jev-lock');
function session({live=false}={}){
 if(!live)throw Error('explicit_live_required');
 if(process.env.EFFORT_ALARM_LIVE_ENABLED!=='true')throw Error('live_capability_disabled');
 if(!process.env.TYPESAFE_API_KEY)throw Error('live_key_unavailable');
 if(process.env.EFFORT_ALARM_PAUSED!=='false'||process.env.EFFORT_ALARM_JUDGE_PAUSED!=='false')throw Error('live_paused');
 fs.mkdirSync(evidence,{recursive:true});const fd=fs.openSync(lock,'wx');let closed=false;
 try{
  const prior=fs.existsSync(ledger)?JSON.parse(fs.readFileSync(ledger,'utf8')):{spentUsd:0,reservedUsd:0,calls:[]};
  if(!Number.isFinite(prior.spentUsd)||!Number.isFinite(prior.reservedUsd)||!Array.isArray(prior.calls))throw Error('budget_ledger_invalid');
  const oldCalls=prior.calls,initial=prior.spentUsd+prior.reservedUsd;
  const persist=report=>{const record={...report,calls:[...oldCalls,...report.calls],live:true,updatedAt:new Date().toISOString()};fs.writeFileSync(ledger,JSON.stringify(record,null,2)+'\n');};
  const budget=createBudget({cap:cfg.buildCapUsd,spent:initial,onChange:persist});
  const judge=createJudge({live:true,budget});
  return {judge,finish(){const report=budget.report();persist(report);return report;},close(){if(!closed){closed=true;fs.closeSync(fd);fs.unlinkSync(lock);}}};
 }catch(e){fs.closeSync(fd);fs.unlinkSync(lock);throw e;}
}
async function main(){
 const live=process.argv.slice(2).includes('--live');if(process.argv.slice(2).some(x=>x!=='--live'))throw Error('arguments');
 const report={runDate:new Date().toISOString(),mode:live?'live':'off',status:'unrun',reason:null,cases:0,spentUsd:0};
 if(!live)report.reason='explicit --live required';
 else if(!process.env.TYPESAFE_API_KEY)report.reason='TYPESAFE_API_KEY unavailable';
 else if(process.env.EFFORT_ALARM_LIVE_ENABLED!=='true')report.reason='live capability disabled';
 else{
  const s=session({live:true});
  try{
   const bodies=['Where is the weekly report?','How do I update our receipt heading?','Can we export the stock list?','Where is the printer setup guide?','How can I change a menu label?'];
   report.results=[];
   for(let i=0;i<bodies.length;i++){
    const now=new Date().toISOString(),event={ref:'EV-SMOKE-'+i,ticketRef:'TKT-SMOKE-'+i,accountRef:'ACC-CAF2',requesterRef:'REQ-SMOKE',issueRef:'ISS-SMOKE',at:now,channel:'helpdesk_webhook',authorType:'customer',origin:'customer_direct',body:bodies[i],status:'open',assigneeRef:null,groupRef:null,waitingOn:'support'};
    const result=await require('../lib/engine').handleEvent(event,{history:{events:[event],historyState:{complete:true,readable:true,issueLinkTrusted:true,linkedIssueRef:'ISS-SMOKE'}},accounts:require('../config/accounts.json'),now,judge:s.judge,store:require('../lib/adapters').createMock(),env:()=>({EFFORT_ALARM_PAUSED:process.env.EFFORT_ALARM_PAUSED,EFFORT_ALARM_JUDGE_PAUSED:process.env.EFFORT_ALARM_JUDGE_PAUSED})});
    report.results.push({ok:result.completed&&result.judge.provenance==='live'&&result.judge.status==='validated',tier:result.tier,score:result.score,judge:result.judge,effects:result.effects,auditHead:result.auditHead||null});
   }
   report.cases=report.results.length;report.status=report.results.every(r=>r.ok)?'completed':'failed';report.spentUsd=s.finish().spentUsd;
  }finally{s.close();}
 }
 fs.mkdirSync(evidence,{recursive:true});fs.writeFileSync(path.join(evidence,'live-smoke.json'),JSON.stringify(report,null,2)+'\n');
 if(!fs.existsSync(ledger))fs.writeFileSync(ledger,JSON.stringify({capUsd:cfg.buildCapUsd,spentUsd:0,reservedUsd:0,calls:[],live:false,reason:report.reason},null,2)+'\n');
 console.log(JSON.stringify(report));if(report.status==='failed')process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('Live smoke could not run; capability, pause, key or durable budget check failed.');process.exitCode=1;});
module.exports={session};
