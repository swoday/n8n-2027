'use strict';
// Runner harness (21 Dec 2026): same wiring as scripts/run-holdout.js in --live mode, but applies each row's
// transport_scenario as the harness judge behaviour (blind SPEC.md): transport_http_500, malformed_response and
// uncertain_mid_band use a mocked transport (no network, spend 0); clean_no_risk, risk_yes and skipped_server_check
// use the live Jev judge. Mocked receipts carry provenance 'live' only so the engine evaluates the transport outcome;
// they are recorded as mocked in the report. Product code is not modified.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const {run}=require(path.join(root,'lib/engine')),{createJudge,createBudget}=require(path.join(root,'lib/jev'));
const {sourceDigest,setSwitches}=require(path.join(root,'scripts/run-holdout'));
const MOCKED=new Set(['transport_http_500','malformed_response','uncertain_mid_band']);
function mockedTransport(s){return async()=>{
 if(s==='transport_http_500')return {status:500};
 if(s==='malformed_response')return {status:200,json:async()=>{throw Error('malformed');}};
 if(s==='uncertain_mid_band')return {status:200,json:async()=>({model:'jev-1.14.0',answers:{customer_risk:{type:'noul',noul:0.5}},usage:{input_tokens:100,output_tokens:5}})};
 throw Error('unknown scenario '+s);};}
async function main(){
 const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];
 const data=JSON.parse(fs.readFileSync(get('--cases'),'utf8'));
 const cases=Array.isArray(data)?data:(data.cases||data.probes);
 const env=setSwitches(true),digest=sourceDigest(),results=[],records=[],scenarioLog=[];
 const ledgerPath=path.join(root,'evidence/budget-ledger.json');
 const prior=JSON.parse(fs.readFileSync(ledgerPath,'utf8'));
 const budget=createBudget({cap:0.005,spent:prior.spent+(prior.reserved||0),persist:state=>fs.writeFileSync(ledgerPath,JSON.stringify({...state,mode:'live'})+String.fromCharCode(10))});
 if(cases.length){const t=await run(cases[0].input,{now:cases[0].clock_utc,register:cases[0].register_snapshot,env:{},persist:async()=>true});if(t.decision.status==='READY')throw Error('paused wiring failed');}
 for(const c of cases){
  if(Object.hasOwn(c,'expected')||Object.hasOwn(c,'clean_control'))throw Error('runner accepts inputs only');
  const s=c.transport_scenario||'clean_no_risk',mocked=MOCKED.has(s);
  const judge=mocked
   ?createJudge({mode:'live',key:'mocked-transport-no-network',transport:mockedTransport(s),budget,enabled:()=>env.CHARGEBACK_JUDGE_ENABLED==='true'})
   :createJudge({mode:'live',key:process.env.TYPESAFE_API_KEY,endpoint:process.env.TYPESAFE_API_URL,budget,enabled:()=>env.CHARGEBACK_JUDGE_ENABLED==='true'});
  const result=await run(c.input,{now:c.clock_utc,register:c.register_snapshot,env,judge,sourceDigest:digest,previousHash:records.at(-1)?.hash,persist:async r=>{records.push(r);return true;}});
  results.push({ref:c.ref,result});scenarioLog.push({ref:c.ref,transport_scenario:s,judge_path:mocked?'mocked_transport':'live_jev'});
 }
 const report={mode:'live',harness:'scenario-aware (mocked transport for transport_http_500, malformed_response, uncertain_mid_band)',sourceDigest:digest,switches:env,budget:budget.state,scenarioLog,auditRecords:records,results};
 fs.writeFileSync(get('--out'),JSON.stringify(report,null,2)+String.fromCharCode(10));
 console.log(JSON.stringify({mode:report.mode,sourceDigest:digest,cases:results.length,mocked:scenarioLog.filter(x=>x.judge_path==='mocked_transport').length,spend:budget.state.spent}));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
