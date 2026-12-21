'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{run}=require('../lib/engine'),{createJudge,createBudget}=require('../lib/jev');
const root=path.resolve(__dirname,'..');
function sourceDigest(){const names=['lib','config','demo'].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(f=>/\.(js|json)$/.test(f)&&f!=='labels.json').sort().map(f=>d+'/'+f));return crypto.createHash('sha256').update(names.map(n=>n+'\n'+fs.readFileSync(path.join(root,n),'utf8')).join('\n')).digest('hex');}
function setSwitches(on=false,paused=false,mode=on?'live':'off'){const env={CHARGEBACK_INTAKE_ENABLED:paused?'false':'true',CHARGEBACK_JUDGE_ENABLED:on?'true':'false',CHARGEBACK_PACKET_PERSISTENCE_ENABLED:'true',CHARGEBACK_SEND_ENABLED:'false'};console.log(JSON.stringify({switches:env,mode}));return env;}
function mockedTransport(scenario){return async()=>{if(scenario==='transport_http_500')return {status:500};if(scenario==='malformed_response')return {status:200,json:async()=>{throw SyntaxError('invalid JSON');}};return {status:200,json:async()=>({model:require('../config/jev.json').model,answers:{customer_risk:{type:'noul',noul:scenario==='uncertain_mid_band'?0.5:scenario==='risk_yes'?0.95:0.02}},usage:{input_tokens:100,output_tokens:5}})};};}
async function execute(cases,{live=false,simulated=false,out}={}){
 if(live&&simulated)throw Error('choose one judge mode');
 const mode=live?'live':simulated?'simulated':'off',env=setSwitches(live||simulated,false,mode),digest=sourceDigest(),results=[],records=[];
 const ledgerPath=path.join(root,'evidence/budget-ledger.json'),prior=live&&fs.existsSync(ledgerPath)?JSON.parse(fs.readFileSync(ledgerPath,'utf8')):{spent:0};
 const budget=createBudget({cap:0.005,spent:prior.spent+(prior.reserved||0),persist:live?state=>fs.writeFileSync(ledgerPath,JSON.stringify({...state,mode:'live'})+'\n'):()=>{}});
 const liveJudge=live?createJudge({mode:'live',key:process.env.TYPESAFE_API_KEY,endpoint:process.env.TYPESAFE_API_URL,budget,enabled:()=>env.CHARGEBACK_JUDGE_ENABLED==='true'}):undefined;
 if(cases.length){const test=await run(cases[0].input,{now:cases[0].clock_utc,register:cases[0].register_snapshot,env:{},persist:async()=>true});if(test.decision.status==='READY')throw Error('paused wiring failed');}
 for(const c of cases){
  if(Object.hasOwn(c,'expected')||Object.hasOwn(c,'clean_control'))throw Error('runner accepts inputs only');
  const scenario=c.transport_scenario||'clean_no_risk';
  if(!['clean_no_risk','risk_yes','uncertain_mid_band','transport_http_500','malformed_response','skipped_server_check'].includes(scenario))throw Error('unknown transport_scenario');
  const mocked=(live||simulated)&&scenario!=='skipped_server_check'&&(simulated||['transport_http_500','malformed_response','uncertain_mid_band'].includes(scenario));
  const judge=scenario==='skipped_server_check'?undefined:mocked?createJudge({mode:'simulated',transport:mockedTransport(scenario),key:'synthetic-key',enabled:()=>true,budget:createBudget()}):liveJudge;
  const result=await run(c.input,{now:c.clock_utc,register:c.register_snapshot,env,judge,allowSimulated:mocked,sourceDigest:digest,previousHash:records.at(-1)?.hash,persist:async r=>{records.push(r);return true;}});
  if(['transport_http_500','malformed_response','uncertain_mid_band','skipped_server_check'].includes(scenario)&&result.decision.status==='READY')throw Error('fault scenario cleared');
  results.push({ref:c.ref,transport_scenario:scenario,transport_mode:mocked?'mocked_transport':scenario==='skipped_server_check'?'skipped':mode,result});
 }
 const report={mode,sourceDigest:digest,switches:env,budget:live?budget.state:{spent:0,reserved:0,cap:0.005},auditRecords:records,results};if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');return report;
}
if(require.main===module){const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];if(!args.includes('--cases')||!args.includes('--out'))throw Error('usage: --cases <file> --out <file> [--live|--simulated]');const data=JSON.parse(fs.readFileSync(get('--cases'),'utf8'));execute(Array.isArray(data)?data:data.cases,{out:get('--out'),live:args.includes('--live'),simulated:args.includes('--simulated')}).then(r=>console.log(JSON.stringify({mode:r.mode,sourceDigest:r.sourceDigest,cases:r.results.length,spend:r.budget.spent}))).catch(e=>{console.error(e.message);process.exitCode=1;});}
module.exports={execute,sourceDigest,setSwitches,mockedTransport};
