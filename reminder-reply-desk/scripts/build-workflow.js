#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
function embedded() {
  const names=['schedule','jev','floor','route','actions','sheets'];
  const modules=names.map(name=>{
    let source=fs.readFileSync(path.join(ROOT,'lib',name+'.js'),'utf8');
    if(name==='jev') source=source.slice(0,source.indexOf('function createJevClient('))+'module.exports={MODEL,RATE,RESERVATION,buildChoice,buildSafety,validateAnswer,validateSafety,reserve,settle};';
    source=source.replaceAll('process.env.REMINDER_DESK_PAUSED','$env.REMINDER_DESK_PAUSED');
    return `${JSON.stringify('./'+name)}:function(module,exports,require){\n${source}\n}`;
  });
  for(const name of ['thresholds','safety']) modules.push(`${JSON.stringify('../config/'+name+'.json')}:function(module){module.exports=${fs.readFileSync(path.join(ROOT,'config',name+'.json'),'utf8')};}`);
  return `const modules={${modules.join(',\n')}};\nconst cache={};\nfunction local(id){if(!cache[id]){const m={exports:{}};cache[id]=m;modules[id](m,m.exports,local);}return cache[id].exports;}\n`;
}
const runtime=`
const {MODEL,RATE,RESERVATION,buildChoice,buildSafety,validateAnswer,validateSafety,reserve,settle}=local('./jev');
const {inspect,routeRules,routeReply,applySafety,safetyUnavailable}=local('./route');
const {isPaused}=local('./schedule');
const {planActions}=local('./actions');
const {parseInboundRow,parseAppointmentRow,draftRowsFromPlan,staffRowsFromPlan,reminderDraftRows}=local('./sheets');
const state=$getWorkflowStaticData('global');
const ledger=state.jevLedger??=( {charged:0,measured:0,attempts:0,disabled:false} );
state.optedOut??={};state.proposals??={};
const paused=()=>isPaused($env.REMINDER_DESK_PAUSED,$env.REMINDER_DESK_PAUSED);
function prepare(payload){
  const bound=Number($env.JEV_VERIFIED_MAX_INPUT_TOKENS),bytes=Buffer.byteLength(JSON.stringify(payload));
  if(bytes>8192||!Number.isSafeInteger(bound)||bound<bytes||bound*RATE>RESERVATION)throw Error('Verified envelope required');
  return {payload,reservation:reserve(ledger),started_at:Date.now(),bound};
}
function responseAnswer(response,request,safety){
  try{
    if(!request||response?.error||!Number.isInteger(response?.statusCode)||response.statusCode<200||response?.statusCode>=300||!response?.body)throw Error('HTTP unavailable');
    const body=response.body,cost=settle(ledger,request.reservation,body.usage);
    if(body.usage.input_tokens>request.bound){ledger.disabled=true;throw Error('Envelope exceeded');}
    return {...(safety?validateSafety(body,{partial:true}):validateAnswer(body)),metadata:{model:MODEL,latency_ms:Date.now()-request.started_at,cost_usd:cost,usage:body.usage}};
  }catch(error){if(request&&!request.reservation.settled)ledger.disabled=true;throw error;}
}
`;
function build({sheetId='YOUR_SHEET_ID',out=path.join(ROOT,'n8n/workflow.sdk.ts')}={}) {
  if(!/^[A-Za-z0-9_-]+$/.test(sheetId)) throw Error('SHEET_ID must be a literal identifier');
  const definitions=[],jsonNodes=[],E=value=>({expression:value});
  function jsonValue(value) {
    if(value&&typeof value==='object'&&Object.keys(value).length===1&&value.expression)return '='+value.expression;
    if(Array.isArray(value))return value.map(jsonValue);
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,jsonValue(v)]));
    return value;
  }
  function serialize(value) {
    if(value&&typeof value==='object'&&Object.keys(value).length===1&&value.expression) return `expr(${JSON.stringify(value.expression)})`;
    if(Array.isArray(value)) return '['+value.map(serialize).join(',')+']';
    if(value&&typeof value==='object') return '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+':'+serialize(v)).join(',')+'}';
    return JSON.stringify(value);
  }
  function add(id,factory,type,version,name,parameters,position,extra={}) {
    definitions.push(`const ${id} = ${factory}(${serialize({...(type?{type}:{}),version,config:{name,position,parameters,...extra}})});`);
    const {credentials,...settings}=extra;
    jsonNodes.push({id,name,type:type||'n8n-nodes-base.if',typeVersion:version,position,parameters:jsonValue(parameters),...settings});
    return id;
  }
  function code(id,name,body,position) {return add(id,'node','n8n-nodes-base.code',2,name,{mode:'runOnceForAllItems',language:'javaScript',jsCode:embedded()+runtime+body},position);}
  function condition(id,name,field,position) {return add(id,'ifElse',null,2.2,name,{conditions:{options:{caseSensitive:true,leftValue:'',typeValidation:'strict'},conditions:[{id:id+'-condition',leftValue:E('{{ $json.'+field+' }}'),rightValue:true,operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'}},position);}
  function sheet(id,name,tab,operation,position) {
    const headers=tab==='outbound_drafts'?['to_ref','message','status','kind','route','urgent','source_row','created_at']:['from_ref','message','route','urgent','reason','safety_check','source_row','created_at'];
    return add(id,'node','n8n-nodes-base.googleSheets',4.7,name,{resource:'sheet',operation,authentication:'oAuth2',documentId:{__rl:true,mode:'id',value:sheetId},sheetName:{__rl:true,mode:'name',value:tab},...(operation==='append'?{columns:{mappingMode:'defineBelow',value:Object.fromEntries(headers.map(k=>[k,E('{{ $json.'+k+' }}')])),schema:headers.map(k=>({id:k,displayName:k,type:'string',required:false,display:true}))},options:{cellFormat:'RAW'}}:{options:{}})},position,{credentials:{googleSheetsOAuth2Api:{}}});
  }
  function http(id,name,key,position) {return add(id,'node','n8n-nodes-base.httpRequest',4.5,name,{method:'POST',url:'https://api.typesafe.ai/v1/systemone',authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',sendBody:true,specifyBody:'json',jsonBody:E('{{ JSON.stringify($json.'+key+'.payload) }}'),options:{timeout:3000,response:{response:{fullResponse:true,responseFormat:'json'}},redirect:{redirect:{followRedirects:false}}}},position,{onError:'continueRegularOutput',retryOnFail:false,credentials:{httpHeaderAuth:{}}});}
  add('inbound','trigger','n8n-nodes-base.googleSheetsTrigger',1,'Inbound replies',{authentication:'triggerOAuth2',documentId:{__rl:true,mode:'id',value:sheetId},sheetName:{__rl:true,mode:'id',value:E('{{ $env.INBOUND_REPLIES_GID || "0" }}'),cachedResultName:'inbound_replies'},event:'rowAdded',pollTimes:{item:[{mode:'everyMinute'}]},options:{valueRender:'FORMATTED_VALUE',dateTimeRenderOption:'FORMATTED_STRING'}},[0,0],{credentials:{googleSheetsTriggerOAuth2Api:{}}});
  code('rules','Kill switch + rules',`
return $input.all().map((item,i)=>{
  const row=parseInboundRow(item.json),base=row.ok?routeRules(row.message,{paused:paused(),envPaused:$env.REMINDER_DESK_PAUSED}):null;
  const ctx={row,base,requires_safety:row.ok,dispatch_safety:false};
  if(row.ok&&(inspect(row.message).stop||base?.suppress_reminders))state.optedOut[row.from_ref]=true;
  if(ctx.requires_safety){try{ctx.safety_request=prepare(buildSafety(row.message));ctx.dispatch_safety=true;}catch{ctx.base=safetyUnavailable(base);}}
  return {json:ctx,pairedItem:{item:i}};
});`,[220,0]);
  condition('safetyRequired','Safety required','dispatch_safety',[440,0]);
  http('safetyHttp','Jev safety check','safety_request',[660,-100]);
  code('safetyVeto','Safety veto',`
return $input.all().map((item,i)=>{
  const ctx=$('Kill switch + rules').itemMatching(i).json;
  let decision=ctx.base;
  if(ctx.requires_safety){try{ctx.safety_answer=responseAnswer(item.json,ctx.safety_request,true);decision=applySafety(ctx.base,ctx.safety_answer,undefined,{paused:paused()});}catch{decision=safetyUnavailable(ctx.base);}}
  ctx.decision=decision;ctx.needs_intent=false;
  if(ctx.row.ok&&decision?.suppress_reminders)state.optedOut[ctx.row.from_ref]=true;
  if(ctx.row.ok&&!paused()&&!decision.safety_unavailable&&!decision.possible_opt_out&&decision.reason!=='jev_harm_veto'&&decision.route==='HUMAN'&&ctx.base.reason==='default_human'&&inspect(ctx.row.message).greyEligible){
    try{ctx.intent_request=prepare(buildChoice(ctx.row.message));ctx.needs_intent=true;}catch{ctx.intent_unavailable=true;}
  }
  return {json:ctx,pairedItem:{item:i}};
});`,[880,0]);
  condition('needsIntent','Needs intent check','needs_intent',[1100,0]);
  http('intentHttp','Jev intent','intent_request',[1320,-100]);
  code('decide','Decide + plan actions',`
const results=[];
for(const [i,item] of $input.all().entries()){
  const ctx=$('Safety veto').itemMatching(i).json,row=ctx.row,created_at=new Date().toISOString();
  if(!row.ok){results.push({json:{outbound_rows:[],staff_rows:[{...row.staffItem,created_at}]},pairedItem:{item:i}});continue;}
  let intent;
  if(ctx.needs_intent){try{intent=responseAnswer(item.json,ctx.intent_request,false);}catch{}}
  const decision=await routeReply(row.message,{paused:paused(),envPaused:$env.REMINDER_DESK_PAUSED,mode:'live',safety:async()=>{if(!ctx.safety_answer)throw Error('Unavailable');return ctx.safety_answer;},jev:async()=>{if(!intent)throw Error('Unavailable');return intent;}});
  const plan=planActions({replyId:row.reply_id,appointment:{ref:row.from_ref},decision,replyText:row.message,paused:paused(),envPaused:$env.REMINDER_DESK_PAUSED});
  if(plan.stateChanges.some(s=>s.opted_out))state.optedOut[row.from_ref]=true;
  state.proposals[row.reply_id]=plan.stateChanges;
  const outputCtx={...row,decision,created_at,paused:paused()};
  results.push({json:{outbound_rows:draftRowsFromPlan(plan,outputCtx),staff_rows:staffRowsFromPlan(plan,outputCtx)},pairedItem:{item:i}});
}
return results;`,[1540,0]);
  code('outboundRows','Outbound draft rows',"if(paused())return [];return $input.all().flatMap(item=>(item.json.outbound_rows||[]).map(row=>({json:row})));",[1760,-100]);
  code('staffRows','Staff queue rows',"return $input.all().flatMap(item=>item.json.staff_rows||[]).sort((a,b)=>Number(b.urgent)-Number(a.urgent)).map(row=>({json:row}));",[1760,100]);
  sheet('appendOutbound','Append outbound drafts','outbound_drafts','append',[1980,-100]);
  sheet('appendStaff','Append staff queue','staff_queue','append',[1980,100]);
  add('timer','trigger','n8n-nodes-base.scheduleTrigger',1.4,'Reminder timer',{rule:{interval:[{field:'minutes',minutesInterval:15}]}},[0,500]);
  sheet('appointments','Read appointments','appointments','read',[220,500]);
  code('due','Due reminders',`
if(paused())return [];
const now=new Date().toISOString(),appointments=[],staff_rows=[];
for(const item of $input.all()){
  const parsed=parseAppointmentRow(item.json);
  if(parsed.ok){if(!state.optedOut[parsed.appointment.from_ref])appointments.push(parsed.appointment);}
  else staff_rows.push({from_ref:'',message:'',route:'HUMAN',urgent:false,reason:parsed.error.reason,safety_check:'invalid appointment',source_row:parsed.error.source_row,created_at:now});
}
const outbound_rows=reminderDraftRows(appointments,now,15);
return [{json:{outbound_rows,staff_rows}}];`,[440,500]);
  code('reminderRows','Reminder draft rows',"if(paused())return [];return $input.all().flatMap(item=>(item.json.outbound_rows||[]).map(row=>({json:row})));",[660,400]);
  code('reminderErrors','Reminder errors',"return $input.all().flatMap(item=>(item.json.staff_rows||[]).map(row=>({json:row})));",[660,600]);
  sheet('appendReminders','Append reminder drafts','outbound_drafts','append',[880,400]);
  sheet('appendReminderErrors','Append reminder errors','staff_queue','append',[880,600]);
  const graph=`export default workflow('reminder-reply-sheet-demo', 'Reminder reply desk (Sheet demo)')
  .add(inbound).to(rules).to(safetyRequired.onTrue(safetyHttp.to(safetyVeto)).onFalse(safetyVeto))
  .add(safetyVeto).to(needsIntent.onTrue(intentHttp.to(decide)).onFalse(decide))
  .add(decide).to(outboundRows.to(appendOutbound))
  .add(decide).to(staffRows.to(appendStaff))
  .add(timer).to(appointments).to(due)
  .add(due).to(reminderRows.to(appendReminders))
  .add(due).to(reminderErrors.to(appendReminderErrors))
`;
  const source="import { workflow, node, trigger, ifElse, expr } from '@n8n/workflow-sdk';\n\n"+definitions.join('\n\n')+'\n\n'+graph.replace('appendReminderErrors)))','appendReminderErrors))')+';\n';
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,source);
  const connections={};
  function connect(from,to,output=0) {
    const outputs=(connections[from]??={main:[]}).main;
    while(outputs.length<=output)outputs.push([]);
    outputs[output].push({node:to,type:'main',index:0});
  }
  for(const [from,to,output] of [
    ['Inbound replies','Kill switch + rules'],['Kill switch + rules','Safety required'],
    ['Safety required','Jev safety check'],['Safety required','Safety veto',1],['Jev safety check','Safety veto'],
    ['Safety veto','Needs intent check'],['Needs intent check','Jev intent'],['Needs intent check','Decide + plan actions',1],
    ['Jev intent','Decide + plan actions'],['Decide + plan actions','Outbound draft rows'],['Decide + plan actions','Staff queue rows'],
    ['Outbound draft rows','Append outbound drafts'],['Staff queue rows','Append staff queue'],
    ['Reminder timer','Read appointments'],['Read appointments','Due reminders'],['Due reminders','Reminder draft rows'],
    ['Due reminders','Reminder errors'],['Reminder draft rows','Append reminder drafts'],['Reminder errors','Append reminder errors'],
  ])connect(from,to,output);
  fs.writeFileSync(path.join(path.dirname(out),'workflow.json'),JSON.stringify({name:'Reminder reply desk (Sheet demo)',nodes:jsonNodes,connections,settings:{executionOrder:'v1'},active:false},null,2)+'\n');
  return source;
}
if(require.main===module){
  const args=process.argv.slice(2);let sheetId=process.env.SHEET_ID||'YOUR_SHEET_ID';
  if(args.length){if(args.length!==2||args[0]!=='--sheet-id')throw Error('Usage: node scripts/build-workflow.js [--sheet-id SHEET_ID]');sheetId=args[1];}
  build({sheetId});
}
module.exports={build};
