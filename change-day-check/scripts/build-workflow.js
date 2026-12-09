'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
function files(){return ['lib','config'].flatMap(dir=>fs.readdirSync(path.join(root,dir)).filter(f=>/\.(?:js|json)$/.test(f)).map(f=>dir+'/'+f)).concat(['fixtures/register.json']).sort();}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
function runtimeHash(){return sha(files().map(f=>f+':'+sha(fs.readFileSync(path.join(root,f)))).join('\n'));}
function bundle(){
 return 'const __definitions={'+files().map(f=>JSON.stringify(f)+':function(module,exports,require){\n'+(f.endsWith('.json')?'module.exports='+fs.readFileSync(path.join(root,f),'utf8')+';':fs.readFileSync(path.join(root,f),'utf8'))+'\n}').join(',\n')+'};\n'+
 'const __cache=Object.create(null);function __load(id){if(Object.hasOwn(__cache,id))return __cache[id].exports;if(!Object.hasOwn(__definitions,id))throw Error("MODULE_NOT_ALLOWLISTED");const m={exports:{}};__cache[id]=m;__definitions[id](m,m.exports,function(name){if(name==="node:crypto")return require("crypto");const p=id.split("/");p.pop();for(const s of name.split("/")){if(s==="..")p.pop();else if(s!==".")p.push(s);}let target=p.join("/");if(!/\\.(js|json)$/.test(target))target+=".js";return __load(target);});return m.exports;}\n';
}
function generate(){
 const nodes=[],connections={},source=bundle(),build=runtimeHash();
 const versions={manualTrigger:1,scheduleTrigger:1.2,code:2,splitInBatches:3,dataTable:1.1,httpRequest:4.5,slack:2.3,gmail:2.1};
 function add(name,type,parameters,position,extra={}){const node={id:'change-day-'+nodes.length,name,type:'n8n-nodes-base.'+type,typeVersion:versions[type],parameters,position,...extra};nodes.push(node);return node;}
 function code(name,body,x,y=0){return add(name,'code',{mode:'runOnceForAllItems',language:'javaScript',jsCode:body},[x,y],{onError:'continueErrorOutput'});}
 function edge(from,to,index=0){connections[from]??={main:[]};while(connections[from].main.length<=index)connections[from].main.push([]);connections[from].main[index].push({node:to,type:'main',index:0});}
 add('Manual Trigger','manualTrigger',{},[0,0]);
 add('Schedule Trigger','scheduleTrigger',{rule:{interval:[{field:'hours',hoursInterval:1}]}},[0,220]);
 code('Fixture Clock Envelope',source+`const x=$input.first()?.json;const now=new Date().toISOString();return [{json:{envelope:x?.envelope||{ref:'manual-synthetic',clientRef:'client-boiler',factRef:'fact-boiler-callout',factVersion:2,agentRef:'agent-boiler-web',channel:'chat_widget',environment:'published',questionRef:'q-boiler-callout-1',expectedRuns:5,clockNow:now,dueAt:now,deadlineAt:new Date(Date.parse(now)+900000).toISOString(),events:[]},buildSha256:${JSON.stringify(build)}}}];`,240);
 code('Entry Registry Kill Gate',source+`const x=$input.first().json;const e=x.envelope;const p=__load('config/policy.json');const enabled=__load('lib/engine.js').capability({policy:p,env:{CHANGE_DAY_ENABLED:typeof $env==='object'?$env.CHANGE_DAY_ENABLED:undefined}},'probe');return [{json:{...x,paused:!enabled,knownChannel:!!__load('lib/channels.js').get(e?.channel)}}];`,480);
 code('Register Validation',source+`const x=$input.first().json;const data=__load('fixtures/register.json');const fact=data.rows.find(f=>f.ref===x.envelope?.factRef&&f.clientRef===x.envelope?.clientRef);const rows=data.rows.filter(f=>!f.registerReviewOnly);return [{json:{...x,registerReasons:__load('lib/register.js').validate(fact,rows,__load('config/identities.json'))}}];`,720);
 code('Due Run Manifest',source+`const x=$input.first().json;return [{json:{...x,manifest:__load('lib/probes.js').manifest(x.envelope,__load('config/policy.json'))}}];`,960);
 // One item is a complete fact-agent round. Session loops stay inside the sole engine.
 add('Loop Over Items','splitInBatches',{batchSize:1,options:{}},[1200,0]);
 code('Fixture Answer Adapter',`const x=$input.first().json;return [{json:{...x,adapter:'fixture-only-no-network'}}];`,1440);
 // These stage markers cannot issue verdicts; the engine owns the entire ordered pipeline.
 const stages=['Transport Assembly','Privacy Guard','Code Floor','Mandatory Judge Adapter','Judge Validator'];
 for(const [i,name] of stages.entries())code(name,`const x=$input.first().json;return [{json:{...x,stage:${JSON.stringify(name)},authority:'engine.dispatch'}}];`,1680+i*240);
 // No server-owned judge is wired in n8n. Input mock receipts never authorise a stamp.
 code('N of N Engine',source+`const x=$input.first().json;const storage=$getWorkflowStaticData('global');if(storage.changeDayBusy)return [{json:__load('lib/engine.js').verdict(x.envelope?.ref,'held',['STALE_OR_CONFLICTING_STATE'])}];storage.changeDayBusy=true;try{const repo=__load('lib/repository.js').Repository.restore(storage.changeDayState);const result=await __load('lib/engine.js').dispatch(x.envelope,{repo,register:__load('fixtures/register.json'),questions:__load('config/questions.json'),policy:__load('config/policy.json'),env:()=>({CHANGE_DAY_ENABLED:typeof $env==='object'?$env.CHANGE_DAY_ENABLED:undefined}),judge:async()=>({status:'disabled',called:false})});storage.changeDayState=repo.export();return [{json:{...result,buildSha256:x.buildSha256,fixtureOnly:true,persistence:'single-writer-static-data-demo',auditAnchor:repo.anchors.get(x.envelope.clientRef)||null}}];}finally{storage.changeDayBusy=false;}`,2880);
 code('Persistent Hold Stamp',`const result=$input.first().json;return [{json:result}];`,3120);
 code('Alert Deduplication',`const result=$input.first().json;return [{json:result}];`,3360);
 code('Sanitised Evidence',`const r=$input.first().json;return [{json:{ref:r.ref,state:r.state,reasonCodes:r.reasonCodes,stopFlag:r.stopFlag,alertCount:r.alertCount,judgeCalls:r.judgeCalls,releaseAllowed:r.releaseAllowed,disclosure:r.disclosure,auditAnchor:r.auditAnchor,fixtureOnly:true,buildSha256:r.buildSha256}}];`,3600);
 code('Person Task Queue',`return [{json:{ref:'workflow-failure',state:'held',reasonCodes:['STALE_OR_CONFLICTING_STATE'],stopFlag:true,alertCount:1,judgeCalls:0,releaseAllowed:false,preparedOnly:true}}];`,1920,500);
 code('Overdue Reconciler',source+`const x=$input.first().json;const overdue=__load('lib/schedule.js').overdue(x.manifests||[],x.now||new Date().toISOString());return overdue.map(r=>({json:{ref:r.factRef,state:'pending_red',stopFlag:true,reasonCodes:r.reasonCodes,alertCount:1,releaseAllowed:false}}));`,1440,500).disabled=true;
 for(const [i,label] of ['Register','Ledger','Holds'].entries()){
  const columns=['ref','clientRef','factRef','state','reasonCodes','updatedAt'];
  add('Data Table '+label,'dataTable',{resource:'row',operation:'upsert',dataTableId:{__rl:true,value:'change_day_'+label.toLowerCase(),mode:'name'},matchType:'allConditions',filters:{conditions:[{keyName:'ref',condition:'eq',keyValue:'={{ $json.ref }}'}]},columns:{mappingMode:'defineBelow',value:Object.fromEntries(columns.map(k=>[k,'={{ $json.'+k+' }}'])),schema:columns.map(k=>({id:k,displayName:k,type:'string',display:true}))},options:{}},[240+i*300,500],{disabled:true,onError:'continueErrorOutput'});
 }
 add('Mock Agent disabled unbound','httpRequest',{method:'POST',url:'={{ $env.CHANGE_DAY_MOCK_AGENT_URL }}',options:{timeout:10000}},[480,-300],{disabled:true});
 add('Jev HTTP disabled unbound','httpRequest',{method:'POST',url:'={{ $env.CHANGE_DAY_JUDGE_URL }}',sendBody:true,specifyBody:'json',jsonBody:'={{ $json.judgeRequest }}',options:{timeout:10000}},[960,-300],{disabled:true});
 add('Slack disabled alert stub','slack',{resource:'message',operation:'post',text:'Synthetic prepared alert; connector disabled'},[1440,-300],{disabled:true});
 add('Gmail disabled alert stub','gmail',{resource:'draft',operation:'create',subject:'Synthetic prepared alert',message:'Connector disabled'},[1920,-300],{disabled:true});
 const line=['Manual Trigger','Fixture Clock Envelope','Entry Registry Kill Gate','Register Validation','Due Run Manifest','Loop Over Items','Fixture Answer Adapter',...stages,'N of N Engine','Persistent Hold Stamp','Alert Deduplication','Sanitised Evidence'];
 edge('Manual Trigger','Fixture Clock Envelope');edge('Schedule Trigger','Fixture Clock Envelope');
 for(let i=2;i<line.length;i++)edge(line[i-1],line[i],line[i-1]==='Loop Over Items'?1:0);
 edge('Sanitised Evidence','Loop Over Items');
 for(const n of nodes.filter(n=>n.onError==='continueErrorOutput'&&n.name!=='Person Task Queue'))edge(n.name,'Person Task Queue',1);
 const json={name:'Change-Day Check',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false,saveExecutionProgress:false}};
 const literal=v=>typeof v==='string'&&v.startsWith('=')&&v.includes('{{')?'expr('+JSON.stringify(v.slice(1))+')':Array.isArray(v)?'['+v.map(literal).join(',')+']':v&&typeof v==='object'?'{'+Object.entries(v).map(([k,x])=>JSON.stringify(k)+':'+literal(x)).join(',')+'}':JSON.stringify(v);
 const handles=new Map(nodes.map((n,i)=>[n.name,'step'+i]));let sdk="import { workflow, node, trigger, expr } from '@n8n/workflow-sdk';\n";
 for(const n of nodes){const {id,type,typeVersion,...config}=n;sdk+=`const ${handles.get(n.name)}=${type.endsWith('Trigger')?'trigger':'node'}({type:${JSON.stringify(type)},version:${typeVersion},config:${literal(config)},output:[{}]});\n`;}
 let chain="workflow('change-day-check','Change-Day Check')";for(const n of nodes)chain+='.add('+handles.get(n.name)+')';
 for(const [from,c]of Object.entries(connections))for(const [i,edges]of c.main.entries())for(const to of edges)chain+=`.add(${handles.get(from)}.output(${i}).to(${handles.get(to.node)}))`;
 sdk+='export default '+chain+';\n';return {json,sdk};
}
if(require.main===module){const {json,sdk}=generate();fs.writeFileSync(path.join(root,'workflow.json'),JSON.stringify(json,null,2)+'\n');fs.writeFileSync(path.join(root,'workflow.sdk.ts'),sdk);process.stdout.write(JSON.stringify({nodes:json.nodes.length,active:json.active})+'\n');}
module.exports={generate,bundle,runtimeHash};
