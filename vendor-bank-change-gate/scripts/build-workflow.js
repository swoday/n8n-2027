'use strict';
const fs=require('node:fs'),path=require('node:path'),{root,sourceDigest,configDigest}=require('./source-digest');
function bundle(){const files=['SCHEMA.json'];for(const dir of ['lib','config'])for(const n of fs.readdirSync(path.join(root,dir)).sort())if(/\.(js|json)$/.test(n))files.push(dir+'/'+n);const entries=files.map(f=>{const raw=fs.readFileSync(path.join(root,f),'utf8');let src=raw;if(f.endsWith('.json')){const data=JSON.parse(raw);delete data.$id;delete data.$schema;src='module.exports='+JSON.stringify(data)+';';}return 'modules['+JSON.stringify(f)+']=function(module,exports,require){\n'+src+'\n};';});return 'const modules=Object.create(null),cache=Object.create(null);\n'+entries.join('\n')+'\nfunction load(name,from="lib/engine.js"){const parts=[];for(const p of (name.startsWith(".")?from.slice(0,from.lastIndexOf("/")+1)+name:name).split("/")){if(p==="..")parts.pop();else if(p&&p!==".")parts.push(p);}let k=parts.join("/");if(!/\\.(js|json)$/.test(k))k+=".js";if(!Object.prototype.hasOwnProperty.call(modules,k))throw Error("module boundary");if(!Object.prototype.hasOwnProperty.call(cache,k)){const m={exports:{}};cache[k]=m;modules[k](m,m.exports,n=>load(n,k));}return cache[k].exports;}\n';}
function render(){
 const base=JSON.parse(fs.readFileSync(path.join(root,'fixtures/dev/cases.json'),'utf8'))[0].input;
 const B=bundle(),stamp='VBC_SOURCE_DIGEST:'+'0'.repeat(64);
 const code=(name,body,x,y=0)=>({id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,type:'n8n-nodes-base.code',typeVersion:2,position:[x,y],parameters:{mode:'runOnceForAllItems',language:'javaScript',jsCode:body},onError:'continueErrorOutput'});
 const risky=JSON.parse(JSON.stringify(base));risky.request.text.notes='Synthetic review note';
 const fixtures='const fixtures='+JSON.stringify({CLEAN:{input:base},RISKY:{input:risky},FORCED_FAILURE:{fault:true}})+';';
 const nodes=[
 {id:'manual',name:'Manual Trigger',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},
 code('Synthetic Fixture Loader','const FIXTURE="CLEAN"; // CLEAN, RISKY, FORCED_FAILURE\nreturn [{json:{fixture:FIXTURE}}];',200),
 code('Single Entry Gate',B+fixtures+'return load("lib/workflow.js").items($input.all()).map(item=>{const e=load("lib/engine.js");let r;try{const mode=item.json&&item.json.fixture;let input=item.json&&item.json.input;if(mode!==undefined){if(!Object.prototype.hasOwnProperty.call(fixtures,mode))throw Error("fixture");if(fixtures[mode].fault)throw Error("synthetic");input=fixtures[mode].input;}r=e.run(input,{gateEnabled:true});}catch{r=e.failure("ENGINE_ERROR");}return {json:{stage:"gated",result:r}};});',400),
 code('Validate Result and Prepare Card',B+'const w=load("lib/workflow.js");return w.items($input.all()).map(item=>({json:w.validate(item.json)}));',600),
 code('Audit Receipt',B+'const w=load("lib/workflow.js");return w.items($input.all()).map(item=>{let store;try{store=$getWorkflowStaticData("global");}catch{}return {json:w.audit(item.json,store,'+JSON.stringify(stamp)+'.slice(18))};});',800),
 code('Output',B+'const w=load("lib/workflow.js");return w.items($input.all()).map(item=>({json:w.output(item.json)}));',1000),
 code('Person Review Failure',B+'let store;try{store=$getWorkflowStaticData("global");}catch{}return [{json:load("lib/workflow.js").audit({stage:"validated",result:load("lib/engine.js").failure("ENGINE_ERROR")},store,'+JSON.stringify(stamp)+'.slice(18))}];',600,260),
 code('Last Resort Hold','return [{json:{status:"HOLD_HUMAN_REVIEW",reasons:["OUTPUT_INVALID"],card:"No bank details were changed. A person must check the original request."}}];',1000,260),
 {id:'slack',name:'Slack',type:'n8n-nodes-base.slack',typeVersion:2.3,position:[0,-240],disabled:true,parameters:{}},
 {id:'accounting',name:'Accounting Update',type:'n8n-nodes-base.noOp',typeVersion:1,position:[240,-240],disabled:true,parameters:{}},
 {id:'table',name:'Data Tables Audit',type:'n8n-nodes-base.dataTable',typeVersion:1.1,position:[480,-240],disabled:true,parameters:{resource:'row',operation:'insert',columns:{mappingMode:'defineBelow',value:{ref:'synthetic'}}}}
 ];
 delete nodes[7].onError;
 const connections={},edge=(a,b,i=0)=>{connections[a]??={main:[]};while(connections[a].main.length<=i)connections[a].main.push([]);connections[a].main[i].push({node:b,type:'main',index:0});};
 for(let i=0;i<5;i++)edge(nodes[i].name,nodes[i+1].name);
 for(let i=1;i<5;i++)edge(nodes[i].name,'Person Review Failure',1);
 edge('Output','Last Resort Hold',1);edge('Person Review Failure','Output');edge('Person Review Failure','Last Resort Hold',1);
 const wf={name:'Supplier Bank-Change Gate',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false}};
 const sdk=nodes.map((n,i)=>{const {id,type,typeVersion,...config}=n;return 'const step'+i+' = '+(i===0?'trigger':'node')+'({type:'+JSON.stringify(type)+',version:'+typeVersion+',config:'+JSON.stringify(config)+'});';});
 for(let i=1;i<5;i++)sdk.push('step'+i+'.onError(step6);');
 sdk.push('step5.onError(step7);','step6.onError(step7);');
 sdk.push('export default workflow("vendor-bank-change-gate","Supplier Bank-Change Gate").add(step0).to(step1).to(step2).to(step3).to(step4).to(step5).add(step6).to(step5).add(step7).add(step8).add(step9).add(step10);');
 const artifacts={'workflow.json':JSON.stringify(wf,null,2)+'\n','workflow.sdk.ts':sdk.join('\n')+'\n'},digest=sourceDigest(artifacts);
 for(const f of Object.keys(artifacts))artifacts[f]=artifacts[f].replaceAll(stamp,'VBC_SOURCE_DIGEST:'+digest);
 return artifacts;
}
if(require.main===module){process.env.GATE_ENABLED='true';for(const [f,s]of Object.entries(render()))fs.writeFileSync(path.join(root,f),s);console.log(JSON.stringify({GATE_ENABLED:true,active:false}));}
module.exports={bundle,render};
