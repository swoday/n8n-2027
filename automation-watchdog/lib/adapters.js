'use strict';
const {validInstant}=require('./config');
const {hashExecutionId}=require('./privacy');
function normaliseFeed(raw,options={}){
 const now=Date.parse(options.now),allowed=new Set((options.flows||[]).map(f=>f.id)),opsRecords=[];
 const result={executions:[],workflowStates:[],routeHealth:{primary:'unknown',fallback:'unknown'},coverage:{complete:false},opsRecords};
 const bad=()=>{if(!opsRecords.length)opsRecords.push({label:'ops_unknown',reason:'feed_incomplete'});};
 if(!raw||typeof raw!=='object'){bad();return result;}
 if(options.requiredFrom&&Date.parse(options.requiredFrom)>now){bad();return result;}
 const available=validInstant(raw.observedAt)&&Date.parse(raw.observedAt)<=now;
 if(!available){bad();return result;}
 const complete=raw.paginationComplete===true&&validInstant(raw.completeThrough)&&Date.parse(raw.completeThrough)>=now-60000&&Date.parse(raw.completeThrough)<=Date.parse(raw.observedAt)&&Date.parse(raw.observedAt)>=now-15*60000;
 if(!complete)bad();
 result.coverage={complete,completeThrough:validInstant(raw.completeThrough)?raw.completeThrough:null,observedAt:raw.observedAt};
 if(raw.coverageStart&&(!validInstant(raw.coverageStart)||Date.parse(raw.coverageStart)>Date.parse(options.requiredFrom)))bad();
 if(!Array.isArray(raw.executions)||!Array.isArray(raw.workflowStates)|| (raw.pages!==undefined&&!Array.isArray(raw.pages))){bad();return result;}
 const list=[...raw.executions];
 if(raw.pages)for(const page of raw.pages){if(!Array.isArray(page.executions)){bad();continue;}list.push(...page.executions);}
 for(const e of list){
  if(!e||!allowed.has(e.flowId))continue;
  if(typeof e.rawId!=='string'||!e.rawId||!['success','error','running','waiting','canceled','crashed'].includes(e.status)||!validInstant(e.startedAt)||(!['running','waiting'].includes(e.status)&&!validInstant(e.stoppedAt))){bad();continue;}
  if(['running','waiting'].includes(e.status))continue;
  if(Date.parse(e.stoppedAt)>now||Date.parse(e.stoppedAt)<Date.parse(e.startedAt)){bad();continue;}
  const observedAt=e.observedAt||raw.observedAt;if(!validInstant(observedAt)||Date.parse(observedAt)>now){bad();continue;}
  result.executions.push({flowRef:e.flowId,hash:hashExecutionId(e.flowId,e.rawId),status:e.status==='success'?'success':'error',eventAt:e.stoppedAt,observedAt});
 }
 for(const f of options.flows||[]){const matches=raw.workflowStates.filter(s=>s?.flowId===f.id);if(matches.length!==1||typeof matches[0].active!=='boolean'){bad();result.workflowStates.push({flowRef:f.id,active:null});}else result.workflowStates.push({flowRef:f.id,active:matches[0].active});}
 for(const channel of ['primary','fallback'])if(['ok','dead'].includes(raw.routeHealth?.[channel]))result.routeHealth[channel]=raw.routeHealth[channel];
 result.coverage.complete=complete&&opsRecords.length===0;
 return result;
}
async function retryOperation(operation,{maxRetries=2,timeoutMs=5000,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const limit=Math.min(2,Math.max(0,Number.isInteger(maxRetries)?maxRetries:2));
 for(let attempt=0;attempt<=limit;attempt++){
  let timer;try{
   const value=await Promise.race([operation({attempt,timeoutMs}),new Promise((_,reject)=>{timer=setTimeout(()=>reject({code:'timeout'}),timeoutMs);})]);
   clearTimeout(timer);return {ok:true,value,attempts:attempt+1};
  }catch(error){clearTimeout(timer);const transient=error?.code==='timeout'||error?.code==='network'||error?.status===429||error?.status>=500&&error?.status<=599;
   if(!transient||attempt===limit)return {ok:false,reason:error?.code==='timeout'?'timeout':transient?'unavailable':'rejected',attempts:attempt+1};
   await sleep(Math.min(5000,Math.max(0,Number(error.retryAfterMs)||100*(attempt+1))));
  }
 }
}
async function fetchFeed(adapter,options){if(adapter?.kind!=='fixture')return {executions:[],workflowStates:[],coverage:{complete:false},routeHealth:{},opsRecords:[{label:'ops_unknown',reason:'adapter_not_bound'}]};return normaliseFeed(adapter.feed,options);}
async function ping(adapter={},outcome){
 if(adapter.kind&&adapter.kind!=='stub')return {ok:false,attempts:0,reason:'adapter_not_bound'};
 return retryOperation(async()=>{if(adapter.simulateTimeout)throw {code:'timeout'};return {checked:true};},{maxRetries:adapter.maxRetries??2,sleep:async()=>{}});
}
module.exports={normaliseFeed,fetchFeed,retryOperation,ping};
