'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const libraries=()=>fs.readdirSync(path.join(root,'lib')).filter(p=>p.endsWith('.js')).sort();
function sourceDigests(){return JSON.stringify(Object.fromEntries(libraries().map(p=>[p,crypto.createHash('sha256').update(read('lib/'+p)).digest('hex')])),null,2)+'\n';}
function bundle(digests=sourceDigests()){
 const entries=libraries().map(p=>JSON.stringify('lib/'+p)+':function(module,exports,require){\n'+read('lib/'+p)+'\n}');
 const configs=[...new Set([...fs.readdirSync(path.join(root,'config')).filter(p=>p.endsWith('.json')),'source-digests.json'])].sort();
 for(const p of configs)entries.push(JSON.stringify('config/'+p)+':function(module){module.exports='+(p==='source-digests.json'?digests:read('config/'+p)).trim()+';}');
 return 'const __modules={'+entries.join(',\n')+'};\nconst __cache={};\nfunction __load(name,from="lib/engine.js"){if(name==="node:crypto")return require(name);const parts=(name.startsWith(".")?from.slice(0,from.lastIndexOf("/")+1)+name:name).split("/"),resolved=[];for(const p of parts){if(p==="..")resolved.pop();else if(p&&p!==".")resolved.push(p);}let key=resolved.join("/");if(!/\\.(js|json)$/.test(key))key+=".js";if(!Object.hasOwn(__modules,key))throw Error("MODULE_BOUNDARY");if(!__cache[key]){const m={exports:{}};__cache[key]=m;__modules[key](m,m.exports,n=>__load(n,key));}return __cache[key].exports;}\n';
}
function code(name,jsCode,x){return {id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,type:'n8n-nodes-base.code',typeVersion:2,position:[x,0],parameters:{mode:'runOnceForAllItems',language:'javaScript',jsCode},onError:'continueErrorOutput'};}
function table(name,tableName,operation,x,value){
 return {id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,type:'n8n-nodes-base.dataTable',typeVersion:1.1,position:[x,0],parameters:{resource:'row',operation,dataTableId:{__rl:true,mode:'name',value:tableName},...(operation==='get'?{returnAll:true}:{columns:{mappingMode:'defineBelow',value,schema:Object.keys(value).map(ref=>({id:ref,displayName:ref,type:'string',display:true,required:false,defaultMatch:false,canBeUsedToMatch:true}))}})},onError:'continueErrorOutput',retryOnFail:false};
}
// Pure: returns every generated file so a test can compare the exports on disk.
function render(){
 const digests=sourceDigests(),embedded=bundle(digests),products=JSON.parse(read('fixtures/products.json')),links=JSON.parse(read('fixtures/links.json')),draft=JSON.parse(read('fixtures/dev-drafts.json')).drafts[0];
 // The built-in fixture gets a ref per execution, otherwise a second manual run is a duplicate.
 const selector=code('Synthetic fixture selector','const fixture='+JSON.stringify(draft)+';\nfixture.ref+="-"+String($execution.id).replace(/[^a-zA-Z0-9_-]/g,"");\nreturn [{json:$input.first()?.json?.envelope??fixture}];',220);
 // Lookups are chained, so each must run once rather than once per upstream row.
 const lookupNode=(name,tableName,x,notes)=>Object.assign(table(name,tableName,'get',x),{onError:'continueRegularOutput',alwaysOutputData:true,executeOnce:true,notes});
 const lookup=lookupNode('Read synthetic product snapshot','sourcecheck_products',440,'Empty and failed lookups enter the shared snapshot validator and finish held.');
 const history=lookupNode('Read retained audit','sourcecheck_runs',550,'A missing or unreadable retained chain cannot establish a trusted head.');
 const anchor=lookupNode('Read retained head','sourcecheck_queue',605,'The newest acknowledged queue row holds the trusted audit head. Workflow static data is not used: n8n does not save it for manual runs. A chain that disagrees with this head stays held until a person reconciles it.');
 const engineCode=embedded+[
  '',
  'const envelope=$("Synthetic fixture selector").first().json;',
  'const tableRows=name=>$(name).all().map(i=>i.json).filter(r=>Object.keys(r).length);',
  'const parsed=v=>typeof v==="string"?JSON.parse(v):v;',
  'const pack={schemaVersion:"1.0.0",packVersion:'+JSON.stringify(products.packVersion)+',products:tableRows("Read synthetic product snapshot").map(p=>({...p,aliases:parsed(p.aliases),linesJson:parsed(p.linesJson)}))};',
  'const payload=r=>{if(typeof r.payloadJson!=="string")throw Error("AUDIT_LOOKUP_UNREADABLE");return JSON.parse(r.payloadJson);};',
  'const genesis=__load("lib/audit.js").genesis;',
  '// Rebuild the stored chain in hash order; a fork, gap or repeated row stops the run.',
  'const pending=tableRows("Read retained audit").flatMap(r=>{const data=payload(r);if(!Array.isArray(data.records)||data.records.length!==1)throw Error("AUDIT_ROW_SCHEMA");return data.records;});',
  'const initialRecords=[];let orderedHead=genesis;',
  'while(pending.length){const next=pending.filter(r=>r.prevHash===orderedHead);if(next.length!==1)throw Error("AUDIT_FORK_OR_GAP");const record=next[0];initialRecords.push(record);pending.splice(pending.indexOf(record),1);orderedHead=record.hash;}',
  '// The newest acknowledged queue row is the retained head; failure receipts carry none.',
  'const anchors=tableRows("Read retained head").flatMap(r=>{const data=payload(r);if(!data.run&&data.reason==="workflow_node_or_table_failure")return [];if(!Number.isSafeInteger(r.id)||!/^[a-f0-9]{64}$/.test(data.run?.audit?.head))throw Error("AUDIT_HEAD_SCHEMA");return [{order:r.id,head:data.run.audit.head}];}).sort((a,b)=>a.order-b.order);',
  'const trustedHead=anchors.at(-1)?.head??genesis;',
  'if(orderedHead!==trustedHead)throw Error("AUDIT_RETAINED_HEAD_MISMATCH");',
  'const store=__load("lib/adapters.js").createMemory({initialRecords,trustedHead,products:pack,links:'+JSON.stringify(links)+'});',
  'const run=await __load("lib/engine.js").handle(envelope,store,{env:{SOURCECHECK_PAUSED:$env.SOURCECHECK_PAUSED,SOURCECHECK_JUDGE_ENABLED:$env.SOURCECHECK_JUDGE_ENABLED}});',
  'const state=await store.read();',
  'if(!run.audit?.head)throw Error("AUDIT_NOT_COMMITTED");',
  'return [{json:{run,records:state.records.slice(-1),queue:state.queue,mode:"inactive showcase; judge unbound; rules-only hold"}}];'
 ].join('\n');
 const engine=code('Shared entry point',engineCode,660);
 const statements=code('Prepare statement rows','const data=$input.first().json;\nreturn data.run.statements.length?data.run.statements.map(s=>({json:{ref:data.run.ref+"-"+s.ref,runRef:data.run.ref,payloadJson:JSON.stringify(s)}})):[{json:{ref:data.run.ref+"-held",runRef:data.run.ref,payloadJson:JSON.stringify({verdict:"NOT_SURE",reasons:data.run.reasons})}}];',880);
 const appendStatements=table('Append synthetic statements','sourcecheck_statements','insert',1100,{ref:'={{ $json.ref }}',runRef:'={{ $json.runRef }}',payloadJson:'={{ $json.payloadJson }}'});
 const restore=code('Restore original run','return [{json:$("Shared entry point").first().json}];',1320);
 const appendRun=table('Append synthetic run audit','sourcecheck_runs','insert',1540,{ref:'={{ $json.run.ref }}',payloadJson:'={{ JSON.stringify({run:$json.run,records:$json.records}) }}'});
 const queue=code('Prepare human queue','const data=$("Shared entry point").first().json;\nreturn [{json:{ref:data.run.ref+"-review",runRef:data.run.ref,payloadJson:JSON.stringify({ownerRole:"Ridgeway Garage Supplies office manager",run:data.run})}}];',1760);
 const appendQueue=table('Append synthetic human queue','sourcecheck_queue','insert',1980,{ref:'={{ $json.ref }}',runRef:'={{ $json.runRef }}',payloadJson:'={{ $json.payloadJson }}'});
 const summary=code('Held summary','const run=JSON.parse(JSON.stringify($("Shared entry point").first().json.run));\nif($env.SOURCECHECK_PAUSED!=="false"){run.pagePass=false;run.hold=true;if(run.verdict==="CORRECT")run.verdict="NOT_SURE";run.reasons.push("paused_before_summary");}\n// The stored queue row must return this run\'s head before anything is reported as saved.\nconst stored=JSON.parse($input.first().json.payloadJson);\nif(!run.audit?.head||stored.run?.audit?.head!==run.audit.head)throw Error("AUDIT_COMPLETION_UNTRUSTED");\nreturn [{json:{...run,publishingEnabled:false,tableWritesAcknowledged:true,liveJudgeConfigured:false}}];',2200);
 const failure=code('Local failure receipt','return [{json:{ref:"failure-"+$execution.id,runRef:"failure-"+$execution.id,payloadJson:JSON.stringify({verdict:"NOT_SURE",pagePass:false,reason:"workflow_node_or_table_failure",ownerRole:"the workflow maintainer",durable:false})}}];',1100);
 failure.position=[1100,380];failure.onError='continueRegularOutput';
 const errorTable=table('Append failure queue','sourcecheck_queue','insert',1320,{ref:'={{ $json.ref }}',runRef:'={{ $json.runRef }}',payloadJson:'={{ $json.payloadJson }}'});errorTable.position=[1320,380];errorTable.onError='continueRegularOutput';
 const errorSummary=code('Failure summary','return [{json:{verdict:"NOT_SURE",pagePass:false,hold:true,publishingEnabled:false,reason:"workflow_or_storage_failure",failureReceiptRetained:true}}];',1540);errorSummary.position=[1540,380];errorSummary.onError='continueRegularOutput';
 const llm={id:'disabled-llm-split',name:'Disabled LLM split stub',type:'@n8n/n8n-nodes-langchain.chainLlm',typeVersion:1.7,position:[440,-300],disabled:true,parameters:{promptType:'define',text:'Unbound showcase stub. Shared code performs splitting.'}};
 const publish={id:'disabled-publish',name:'Disabled publish stub',type:'n8n-nodes-base.httpRequest',typeVersion:4.3,position:[660,-300],disabled:true,parameters:{method:'POST',url:'={{ $env.SOURCECHECK_PUBLISH_URL }}',authentication:'none',options:{}}};
 const jevNode={id:'disabled-jev-judge',name:'Disabled Jev judge transport',type:'n8n-nodes-base.httpRequest',typeVersion:4.3,position:[880,-300],disabled:true,parameters:{method:'POST',url:'={{ $env.JEV_API_URL }}',authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',sendBody:true,specifyBody:'json',jsonBody:'={{ JSON.stringify($json.judgeRequest) }}',options:{timeout:JSON.parse(read('config/jev.json')).timeoutMs}},credentials:{httpHeaderAuth:{name:'Jev (TypeSafe) Header Auth'}},notes:'Unconnected placeholder. The workflow judge is unbound, so every run holds. Connecting this node alone cannot release a claim: the engine accepts only receipts made by lib/jev.js.'};
 const manual={id:'manual-start',name:'Manual showcase start',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}};
 const main=[manual,selector,lookup,history,anchor,engine,statements,appendStatements,restore,appendRun,queue,appendQueue,summary];
 const nodes=[...main,failure,errorTable,errorSummary,llm,publish,jevNode],connections={};
 const edge=(a,b,index=0)=>{connections[a.name]??={main:[]};while(connections[a.name].main.length<=index)connections[a.name].main.push([]);connections[a.name].main[index].push({node:b.name,type:'main',index:0});};
 for(let i=0;i<main.length-1;i++)edge(main[i],main[i+1]);
 for(const n of main.filter(n=>n.onError==='continueErrorOutput'))edge(n,failure,1);
 edge(failure,errorTable);edge(errorTable,errorSummary);
 const exported={name:'Source Check',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataErrorExecution:'all',saveDataSuccessExecution:'all',saveManualExecutions:true},meta:{showcaseOnly:true,liveJudgeConfigured:false,provenance:'generated from shared CommonJS source; unbound judge always holds',sourceDigests:JSON.parse(digests)}};
 function sdkCredentials(c){return '{'+Object.entries(c).map(([type,x])=>JSON.stringify(type)+':newCredential('+JSON.stringify(x.name)+')').join(',')+'}';}
 function sdkLiteral(v){
  if(typeof v==='string'&&v.startsWith('={{ '))return 'expr('+JSON.stringify(v.slice(1))+')';
  if(Array.isArray(v))return '['+v.map(sdkLiteral).join(',')+']';
  if(v&&typeof v==='object')return '{'+Object.entries(v).map(([k,x])=>JSON.stringify(k)+':'+(k==='credentials'?sdkCredentials(x):sdkLiteral(x))).join(',')+'}';
  return JSON.stringify(v);
 }
 const handles=new Map(nodes.map((n,i)=>[n.name,'step'+i]));
 const lines=["import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';"];
 for(const n of nodes){const {id,type,typeVersion,position,...config}=n;lines.push('const '+handles.get(n.name)+' = '+(n===manual?'trigger':'node')+'({type:'+JSON.stringify(type)+',version:'+typeVersion+',config:'+sdkLiteral(config)+',output:[{json:{ref:"synthetic",pagePass:false}}]});');}
 for(const [name,outputs]of Object.entries(connections))for(let index=0;index<outputs.main.length;index++)for(const e of outputs.main[index]||[])if(index===1)lines.push(handles.get(name)+'.onError('+handles.get(e.node)+');');
 lines.push("export default workflow('product-claim-check', 'Source Check')");
 lines.push('  .add('+handles.get(main[0].name)+')'+main.slice(1).map(n=>'\n  .to('+handles.get(n.name)+')').join(''));
 lines.push('  .add('+handles.get(failure.name)+').to('+handles.get(errorTable.name)+').to('+handles.get(errorSummary.name)+')');
 lines.push('  .add('+handles.get(llm.name)+').add('+handles.get(publish.name)+').add('+handles.get(jevNode.name)+')');
 lines.push("  .group('Check claims and retain findings', ["+[...main.slice(1),failure,errorTable,errorSummary].map(n=>handles.get(n.name)).join(',')+"], {description:'Read synthetic sources, run the shared guards, and retain findings or held failure receipts for human review.'});");
 return {exported,files:{'config/source-digests.json':digests,'workflow.json':JSON.stringify(exported,null,2)+'\n','workflow.sdk.ts':lines.join('\n')+'\n'}};
}
function build(){
 const {exported,files}=render();
 for(const [name,content]of Object.entries(files))fs.writeFileSync(path.join(root,name),content);
 return exported;
}
if(require.main===module){const result=build();console.log(JSON.stringify({workflow:result.name,active:result.active,nodes:result.nodes.length,liveJudgeConfigured:false}));}
module.exports={build,bundle,render};

