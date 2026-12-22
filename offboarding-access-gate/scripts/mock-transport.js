'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{run}=require('../lib/engine'),J=require('../lib/jev'),{clean,deps}=require('../tests/helpers'),{sourceDigest}=require('../lib/audit');
async function main(){
 const report={mode:'simulated',notice:'Mocked transport; no network or live evidence.',sourceDigest:sourceDigest(),spent:0,results:[]};
 for(const scenario of ['CLEAR_200','RISK_200','LOW_CONFIDENCE_200','HTTP_500','TIMEOUT','MALFORMED_JSON','FAULT']){
  const input=clean();input.text.exit_note='Thanks';let calls=0,aborted=false;
  const transport=args=>J.dispatch({...args,fetchImpl:async(_url,options)=>{calls++;if(scenario==='TIMEOUT')return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>{aborted=true;reject(Error('mock abort'));},{once:true}));return {status:scenario==='HTTP_500'?500:200,text:async()=>scenario==='MALFORMED_JSON'?'{bad':JSON.stringify(scenario==='FAULT'?{...J.response(),fault:true}:J.response(scenario==='RISK_200'?0.9:scenario==='LOW_CONFIDENCE_200'?0.5:0.03))};}});
  const d=await run(input,deps({mode:'simulated',transport}));assert.equal(d.status,'HOLD_PERSON_REVIEW');assert.equal(calls,1);
  const judge_state=['CLEAR_200','RISK_200'].includes(scenario)?'OK':scenario==='LOW_CONFIDENCE_200'?'LOW_CONFIDENCE':'FAILED';assert.equal(d.judge_state,judge_state);
  assert.deepEqual(d.reasons,judge_state==='OK'?['FREE_TEXT_NEEDS_PERSON']:judge_state==='LOW_CONFIDENCE'?['FREE_TEXT_NEEDS_PERSON','JUDGE_LOW_CONFIDENCE']:['FREE_TEXT_NEEDS_PERSON','JUDGE_FAILURE']);if(scenario==='TIMEOUT')assert.equal(aborted,true);
  report.results.push({scenario,status:d.status,reasons:d.reasons,judge_state,calls,aborted});
 }
 let calls=0;const control=await run(clean(),deps({mode:'simulated',transport:async()=>{calls++;throw Error('no-text call');}}));assert.equal(control.status,'READY_CLOSE_TICKET');assert.equal(calls,0);report.results.push({scenario:'NO_TEXT',status:control.status,reasons:control.reasons,calls});
 fs.writeFileSync('evidence/mock-http-smoke.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({mode:report.mode,scenarios:report.results.length,passed:report.results.length,spent:0}));return report;
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={main};
