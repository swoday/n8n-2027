'use strict';
const {validateConfig,validInstant}=require('./config');
const {dueState}=require('./windows');
const {sha256}=require('./privacy');
function evaluateCycle(config,feed,state={},now){
 const validated=validateConfig(config),findings=[],summaries=[],opsRecords=[...validated.opsRecords,...feed.opsRecords];
 const nextState={monitoringStart:validInstant(config.monitoringStart)?config.monitoringStart:null,cursor:state.cursor||null,seen:{...(state.seen||{})},lastSuccess:{...(state.lastSuccess||{})},incidents:{...(state.incidents||{})},preparedKeys:[...(state.preparedKeys||[])],digest:state.digest||{},errorCount:state.errorCount||0};
 const newRecords=[];
 const add=(f,label,extra={})=>findings.push({ref:sha256(f.id+'\0'+label+'\0'+(extra.hash||extra.deadline||'active')),flowRef:f.id,displayName:f.displayName,label,at:now,...extra});
 if(!feed.coverage.complete||validated.flows.length===0)return {findings,summaries,nextState,opsRecords,validated,newRecords};
 for(const flow of validated.flows){
  const records=feed.executions.filter(e=>e.flowRef===flow.id).sort((a,b)=>Date.parse(a.eventAt)-Date.parse(b.eventAt));let hasError=false;
  for(const e of records){
   if(!nextState.seen[e.hash]){nextState.seen[e.hash]=e.eventAt;newRecords.push(e);if(e.status==='error'){nextState.errorCount++;hasError=true;add(flow,'error',{hash:e.hash});nextState.incidents[flow.id]={label:'error',hash:e.hash,eventAt:e.eventAt};}}
   if(e.status==='success'&&(!nextState.lastSuccess[flow.id]||Date.parse(e.eventAt)>Date.parse(nextState.lastSuccess[flow.id])))nextState.lastSuccess[flow.id]=e.eventAt;
  }
  const active=feed.workflowStates.find(s=>s.flowRef===flow.id)?.active;
  if(active===false){add(flow,'deactivated');continue;}
  if(hasError)continue;
  const incident=nextState.incidents[flow.id],success=nextState.lastSuccess[flow.id];
  if(incident&&(!success||Date.parse(success)<Date.parse(incident.eventAt))){add(flow,'error',{hash:incident.hash});continue;}
  if(incident)delete nextState.incidents[flow.id];
  try{const due=dueState(flow,success?[success]:[],now);summaries.push({flowRef:flow.id,displayName:flow.displayName,...due});if(due.label!=='healthy')add(flow,due.label,{deadline:due.deadline,ageMinutes:due.ageMinutes});}
  catch{opsRecords.push({label:'ops_unknown',reason:'invalid_window_range'});}
 }
 if(feed.coverage.complete&&!opsRecords.length)nextState.cursor=feed.coverage.completeThrough;
 return {findings,summaries,nextState,opsRecords,validated,newRecords};
}
module.exports={evaluateCycle};
