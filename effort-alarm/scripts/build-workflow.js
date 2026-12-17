'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const libraries=()=>fs.readdirSync(path.join(root,'lib')).filter(p=>p.endsWith('.js')).sort();
const sourceDigests=()=>Object.fromEntries(libraries().map(p=>[p,crypto.createHash('sha256').update(read('lib/'+p)).digest('hex')]));
function bundle(digests=sourceDigests()){
 const entries=libraries().map(p=>JSON.stringify('lib/'+p)+':function(module,exports,require){\n'+read('lib/'+p)+'\n}');
 for(const p of fs.readdirSync(path.join(root,'config')).filter(p=>p.endsWith('.json')).sort())entries.push(JSON.stringify('config/'+p)+':function(module){module.exports='+(p==='source-digests.json'?JSON.stringify(digests):read('config/'+p)).trim()+';}');
 return 'const __modules={'+entries.join(',\n')+'};\nconst __cache={};\nfunction __load(name,from="lib/engine.js"){const parts=(name.startsWith(".")?from.slice(0,from.lastIndexOf("/")+1)+name:name).split("/"),resolved=[];for(const p of parts){if(p==="..")resolved.pop();else if(p&&p!==".")resolved.push(p);}let key=resolved.join("/");if(!/\\.(js|json)$/.test(key))key+=".js";if(!Object.hasOwn(__modules,key))throw Error("MODULE_BOUNDARY");if(!__cache[key]){const m={exports:{}};__cache[key]=m;__modules[key](m,m.exports,n=>__load(n,key));}return __cache[key].exports;}\n';
}
const id=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
function code(name,jsCode,x,y=0){return {id:id(name),name,type:'n8n-nodes-base.code',typeVersion:2,position:[x,y],parameters:{mode:'runOnceForAllItems',language:'javaScript',jsCode},onError:'continueErrorOutput'};}
function table(name,tableName,operation,x,y=0,value){return {id:id(name),name,type:'n8n-nodes-base.dataTable',typeVersion:1.1,position:[x,y],parameters:{resource:'row',operation,dataTableId:{__rl:true,mode:'name',value:tableName},...(operation==='get'?{returnAll:true}:{columns:{mappingMode:'defineBelow',value,schema:Object.keys(value).map(key=>({id:key,displayName:key,type:'string',display:true,required:false,defaultMatch:false,canBeUsedToMatch:true}))}})},retryOnFail:false,onError:'continueErrorOutput'};}
function lookup(name,tableName,x,y=0){return {...table(name,tableName,'get',x,y),alwaysOutputData:true,onError:'continueRegularOutput',executeOnce:true};}
function render(){
 const digests=sourceDigests(),embedded=bundle(digests),dev=JSON.parse(read('fixtures/dev-events.json')).cases[0];
 const manual={id:'manual-start',name:'Manual synthetic run',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}};
 const fixture={event:dev.events.at(-1),historyState:dev.historyState,now:dev.now};
 const load=code('Load synthetic envelope','return [{json:'+JSON.stringify(fixture)+'}];',200);
 const accounts=lookup('Accounts Lookup','effort_alarm_accounts',400),history=lookup('History Lookup','effort_alarm_history',600),retained=lookup('Audit Lookup','effort_alarm_audit',800),decisions=lookup('Decision Lookup','effort_alarm_decisions',1000);
 const restoreSource=[
  'const audit=__load("lib/audit.js");',
  'const rows=name=>$(name).all().map(i=>i.json).filter(r=>Object.keys(r).length);',
  'const parse=v=>typeof v==="string"?JSON.parse(v):v;',
  'const decisionRows=rows("Decision Lookup").map(r=>{if(!Number.isSafeInteger(r.id))throw Error("decision_row_order");return {order:r.id,payload:parse(r.payloadJson)};}).sort((a,b)=>a.order-b.order);',
  'const pending=rows("Audit Lookup").map(r=>parse(r.payloadJson)),records=[];let head=audit.genesis;',
  'while(pending.length){const next=pending.filter(r=>r.previousHash===head);if(next.length!==1)throw Error("audit_fork_or_gap");const row=next[0];records.push(row);pending.splice(pending.indexOf(row),1);head=row.hash;}',
  'const trustedHead=decisionRows.at(-1)?.payload.auditHead||audit.genesis;',
  'if(!audit.verify(records,trustedHead))throw Error("audit_integrity");'
 ].join('\n');
 const entry=code('Shared entry point',embedded+restoreSource+'\n'+[
  'const envelope=$("Load synthetic envelope").first().json;',
  'const accountRows=rows("Accounts Lookup").map(r=>({...r,hours:parse(r.hours)}));',
  'const historyRows=rows("History Lookup").map(r=>parse(r.payloadJson));',
  'const snapshot={events:historyRows,historyState:historyRows.length?envelope.historyState:null};',
  'const store=__load("lib/adapters.js").createMock({records,head:trustedHead,initialDecisions:decisionRows.map(r=>r.payload).filter(d=>d.kind!=="lead_correction")});',
  'const run=await __load("lib/engine.js").handleEvent(envelope.event,{history:snapshot,accounts:accountRows,now:envelope.now,store,env:()=>({EFFORT_ALARM_PAUSED:$env.EFFORT_ALARM_PAUSED,EFFORT_ALARM_JUDGE_PAUSED:$env.EFFORT_ALARM_JUDGE_PAUSED})});',
  'if(!run.completed)throw Error("audit_not_prepared");',
  'const state=store.snapshot();return [{json:{run,newRecords:state.records.slice(records.length),shouldAppend:state.records.length>records.length}}];'
 ].join('\n'),1200);
 entry.notes='One handleEvent entry performs schema, linkage, dedupe, local clock, structured score, floor, bound judge validation, add-only routing and guarded mock preparation. Judge is unbound: fail-to-TRIAGE. Table snapshots are never replaced by inbound data.';
 const changed={id:'new-decision',name:'New decision',type:'n8n-nodes-base.if',typeVersion:2.2,position:[1400,0],parameters:{conditions:{options:{caseSensitive:true,leftValue:'',typeValidation:'strict'},conditions:[{id:'append-condition',leftValue:'={{ $json.shouldAppend }}',rightValue:true,operator:{type:'boolean',operation:'true',singleValue:true}}],combinator:'and'}}};
 const appendAudit=table('Append Decision Audit','effort_alarm_audit','insert',1600,0,{ref:'={{ $json.run.decisionHash }}',payloadJson:'={{ JSON.stringify($json.newRecords[0]) }}'});
 const restore=code('Restore decision envelope','return [{json:$("Shared entry point").first().json}];',1800);
 const appendDecision=table('Append Decision Record','effort_alarm_decisions','insert',2000,0,{ref:'={{ $json.run.decisionHash }}',payloadJson:'={{ JSON.stringify($json.run) }}'});
 const summary=code('Acknowledged mock summary','const original=$("Shared entry point").first().json.run;const saved=JSON.parse($input.first().json.payloadJson);if(saved.auditHead!==original.auditHead)throw Error("persistence_ack_invalid");const run=JSON.parse(JSON.stringify(original));if($env.EFFORT_ALARM_PAUSED!=="false"){run.paused=true;run.mockPost=null;run.mockDestination="none";}return [{json:{...run,tableWritesAcknowledged:true,liveJudgeConfigured:false}}];',2200);
 const duplicate=code('Duplicate summary','const run=$("Shared entry point").first().json.run;return [{json:{...run,mockPost:null,mockDestination:"none",duplicate:true,tableWritesAcknowledged:true}}];',1600,200);
 const failure=code('Failure triage artifact','return [{json:{ref:"failure-"+$execution.id,payloadJson:JSON.stringify({tier:"TRIAGE",score:null,completed:false,durable:false,mockPost:null,mockDestination:"none",reason:"workflow_or_storage_failure",customerWrites:0,ticketWrites:0})}}];',1500,500);failure.onError='continueRegularOutput';
 const appendFailure=table('Append Failure Record','effort_alarm_failures','insert',1700,500,{ref:'={{ $json.ref }}',payloadJson:'={{ $json.payloadJson }}'});appendFailure.onError='continueRegularOutput';
 const failureSummary=code('Incomplete run summary','return [{json:{tier:"TRIAGE",score:null,completed:false,durable:false,mockPost:null,mockDestination:"none",reason:"workflow_or_storage_failure",customerWrites:0,ticketWrites:0}}];',1900,500);failureSummary.onError='continueRegularOutput';
 const jevNode={id:'disabled-jev',name:'Disabled optional Jev HTTP',type:'n8n-nodes-base.httpRequest',typeVersion:4.3,position:[600,-250],disabled:true,retryOnFail:false,parameters:{method:'POST',url:'={{ $env.JEV_API_URL }}',authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',sendBody:true,specifyBody:'json',jsonBody:'={{ JSON.stringify($json.judgeRequest) }}',options:{timeout:5000}},credentials:{httpHeaderAuth:{name:'Jev (TypeSafe) Header Auth'}},notes:'Disconnected placeholder. Enabling this node alone cannot produce a trusted receipt. A live transport must run inside the server-side judge adapter with durable budget reservation and receipt binding.'};
 const slack={id:'disabled-slack',name:'Disabled Slack send stub',type:'n8n-nodes-base.slack',typeVersion:2.3,position:[800,-250],disabled:true,parameters:{resource:'message',operation:'post',channelId:{__rl:true,mode:'name',value:'mock_only'},text:'No live send capability bound.'}};
 const send={id:'disabled-send',name:'Disabled send stub',type:'n8n-nodes-base.emailSend',typeVersion:2.1,position:[1000,-250],disabled:true,parameters:{}};
 const correctionStart={id:'manual-correction',name:'Manual synthetic correction fixture',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,800],parameters:{}};
 const correctionAudit=lookup('Correction Audit Lookup','effort_alarm_audit',200,800),correctionDecisions=lookup('Correction Decision Lookup','effort_alarm_decisions',400,800);
 const correction=code('Correction Guard',embedded+restoreSource.replaceAll('Decision Lookup','Correction Decision Lookup').replaceAll('Audit Lookup','Correction Audit Lookup')+'\n'+[
  'if($env.EFFORT_ALARM_PAUSED!=="false")throw Error("paused");',
  'const original=decisionRows.map(r=>r.payload).filter(d=>d.kind!=="lead_correction").at(-1);if(!original)throw Error("original_missing");',
  'let appended;const store={getDecision:digest=>digest===original.decisionHash?original:null,appendCorrection:async r=>{appended=audit.append(r,trustedHead);return appended;}};',
  '// This identity is a fixed synthetic fixture, never taken from ticket text or a public trigger.',
  'const command={ref:"COR-"+$execution.id,decisionRef:original.ref,decisionHash:original.decisionHash,score:0,tier:"QUEUE",reason:"Synthetic lead review fixture; automation decision retained."};',
  'const result=await __load("lib/corrections.js").record(command,{authenticated:true,role:"support_lead",actor:"Priya"},store);',
  'return [{json:{result:{...result,auditHead:appended.hash},record:appended}}];'
 ].join('\n'),600,800);
 const correctionAppend=table('Append Correction Audit','effort_alarm_audit','insert',800,800,{ref:'={{ $json.result.ref }}',payloadJson:'={{ JSON.stringify($json.record) }}'});
 const correctionRestore=code('Restore correction envelope','return [{json:$("Correction Guard").first().json}];',1000,800);
 const correctionRecord=table('Append Correction Record','effort_alarm_decisions','insert',1200,800,{ref:'={{ $json.result.ref }}',payloadJson:'={{ JSON.stringify($json.result) }}'});
 const correctionSummary=code('Acknowledged correction summary','const saved=JSON.parse($input.first().json.payloadJson);if(saved.auditHead!==$("Correction Guard").first().json.result.auditHead)throw Error("correction_ack_invalid");return [{json:{...saved,tableWritesAcknowledged:true}}];',1400,800);
 const main=[manual,load,accounts,history,retained,decisions,entry,changed],tail=[appendAudit,restore,appendDecision,summary],correctionPath=[correctionStart,correctionAudit,correctionDecisions,correction,correctionAppend,correctionRestore,correctionRecord,correctionSummary];
 const nodes=[...main,...tail,duplicate,failure,appendFailure,failureSummary,jevNode,slack,send,...correctionPath],connections={};
 const edge=(a,b,index=0)=>{connections[a.name]??={main:[]};while(connections[a.name].main.length<=index)connections[a.name].main.push([]);connections[a.name].main[index].push({node:b.name,type:'main',index:0});};
 for(const chain of [main,tail,correctionPath,[failure,appendFailure,failureSummary]])for(let i=0;i<chain.length-1;i++)edge(chain[i],chain[i+1]);
 edge(changed,appendAudit);edge(changed,duplicate,1);
 for(const n of nodes.filter(n=>n.onError==='continueErrorOutput'))edge(n,failure,1);
 const exported={name:'Effort Alarm',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataErrorExecution:'all',saveDataSuccessExecution:'all',saveManualExecutions:true},meta:{showcaseOnly:true,liveJudgeConfigured:false,sourceDigests:digests,judgeMode:'off; fail-to-TRIAGE',counselNote:'The score describes the customer journey and must never be used to rate reps.'}};
 const literal=v=>{if(typeof v==='string'&&v.startsWith('={{ '))return 'expr('+JSON.stringify(v.slice(1))+')';if(Array.isArray(v))return '['+v.map(literal).join(',')+']';if(v&&typeof v==='object')return '{'+Object.entries(v).map(([k,x])=>JSON.stringify(k)+':'+(k==='credentials'?'{'+Object.entries(x).map(([type,c])=>JSON.stringify(type)+':newCredential('+JSON.stringify(c.name)+')').join(',')+'}':literal(x))).join(',')+'}';return JSON.stringify(v);};
 const handles=new Map(nodes.map((n,i)=>[n.name,'step'+i])),h=n=>handles.get(n.name);
 const lines=["import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';"];
 for(const n of nodes){const {id,type,typeVersion,position,...config}=n;lines.push('const '+h(n)+' = '+(n.type==='n8n-nodes-base.manualTrigger'?'trigger':'node')+'({type:'+JSON.stringify(type)+',version:'+typeVersion+',config:'+literal(config)+',output:[{json:{ref:"synthetic",tier:"TRIAGE"}}]});');}
 for(const n of nodes.filter(n=>n.onError==='continueErrorOutput'))lines.push(h(n)+'.onError('+h(failure)+');');
 lines.push(h(changed)+'.onTrue('+h(appendAudit)+');',h(changed)+'.onFalse('+h(duplicate)+');');
 lines.push("export default workflow('effort-alarm', 'Effort Alarm')");
 for(const chain of [main,tail,correctionPath,[failure,appendFailure,failureSummary]])lines.push('  .add('+h(chain[0])+')'+chain.slice(1).map(n=>'.to('+h(n)+')').join(''));
 for(const n of [duplicate,jevNode,slack,send])lines.push('  .add('+h(n)+')');
 lines.push('  .group("Read synthetic snapshots", ['+[load,accounts,history,retained,decisions].map(h).join(',')+'], {description:"Read accounts, linked history and retained audit before the shared entry point."})');
 lines.push('  .group("Persist decision", ['+tail.map(h).join(',')+'], {description:"Append the audit and decision, then acknowledge both writes before returning a mock result."});');
 return {exported,files:{'config/source-digests.json':JSON.stringify(digests,null,2)+'\n','workflow.json':JSON.stringify(exported,null,2)+'\n','workflow.sdk.ts':lines.join('\n')+'\n'}};
}
function build(){const result=render();for(const [file,content]of Object.entries(result.files))fs.writeFileSync(path.join(root,file),content);return result.exported;}
if(require.main===module){if(process.argv.includes('--check')){const result=render();for(const [file,content]of Object.entries(result.files))if(read(file)!==content)throw Error('source_parity:'+file);console.log('Workflow source parity PASS');}else{const w=build();console.log(JSON.stringify({name:w.name,active:w.active,nodes:w.nodes.length}));}}
module.exports={bundle,sourceDigests,render,build};
