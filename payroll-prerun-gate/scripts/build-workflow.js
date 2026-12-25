'use strict';
const fs = require('node:fs'), path = require('node:path'), D = require('./source-digest'), { parse } = require('../lib/schema');
function bundle() {
  const files = ['SCHEMA.json','config/gate.json','config/channels.json','config/reasons.json'];
  for (const name of fs.readdirSync(path.join(D.root,'lib')).sort()) if (name.endsWith('.js')) files.push('lib/' + name);
  const entries = files.map(file => {
    let source = fs.readFileSync(path.join(D.root,file),'utf8');
    if (file.endsWith('.json')) { const data = parse(source); delete data.$id; delete data.$schema; source = 'module.exports = ' + JSON.stringify(data) + ';'; }
    return 'modules[' + JSON.stringify(file) + '] = function(module,exports,require) {\n' + source + '\n};';
  });
  return 'const modules=Object.create(null),cache=Object.create(null);\n' + entries.join('\n') + '\nfunction load(name,from="lib/engine.js"){const parts=[];for(const p of (name.startsWith(".")?from.slice(0,from.lastIndexOf("/")+1)+name:name).split("/")){if(p==="..")parts.pop();else if(p&&p!==".")parts.push(p);}let key=parts.join("/");if(!/\\.(js|json)$/.test(key))key+=".js";if(!Object.prototype.hasOwnProperty.call(modules,key))throw Error("module boundary");if(!Object.prototype.hasOwnProperty.call(cache,key)){const m={exports:{}};cache[key]=m;modules[key](m,m.exports,n=>load(n,key));}return cache[key].exports;}\n';
}
function render(gateEnabled) {
  if (typeof gateEnabled !== 'boolean') throw Error('explicit switch required');
  const B = bundle(), stamp = 'PPG_SOURCE_DIGEST:' + '0'.repeat(64), digest = JSON.stringify(stamp) + '.slice(18)';
  const base = parse(fs.readFileSync(path.join(D.root,'fixtures/dev/cases.json'),'utf8'))[0].input;
  const risky = parse(JSON.stringify(base)); risky.row.notes = 'Synthetic note requiring person review';
  const fixtures = { CLEAN:{input:base,harnessFault:'NONE'},RISKY:{input:risky,harnessFault:'NONE'},FORCED_FAILURE:{input:base,harnessFault:'ENGINE_THROW'} };
  const items = 'const values=$input.all(),items=values.length?values:[{json:null}];\n';
  // Generated from one switch and one evaluator for both release boundaries.
  const trusted = 'const E=load("lib/engine.js"),N=load("lib/normalise.js");const PAYROLL_GATE_ENABLED='+String(gateEnabled)+';\nfunction evaluateOriginal(v){let d=E.run(N.get(v,"input"),{gateEnabled:PAYROLL_GATE_ENABLED,sourceDigest:'+digest+',configDigest:load("lib/checks.js").configDigest(),runRef:N.get(v,"runRef")});const fault=N.get(v,"harnessFault");if(fault==="ENGINE_THROW")d=E.auditDecision(E.failure("ENGINE_ERROR",d));if(fault==="OUTPUT_RAW")d=E.auditDecision(E.failure("OUTPUT_INVALID",d));if(fault==="AUDIT_FAIL")d=E.auditDecision(E.failure("AUDIT_FAILED",d));return d;}\n';
  const code = (name,jsCode,x,y=0) => ({ id:name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name,type:'n8n-nodes-base.code',typeVersion:2,position:[x,y],parameters:{mode:'runOnceForAllItems',language:'javaScript',jsCode},onError:'continueErrorOutput' });
  const nodes = [
    { id:'manual',name:'Manual Trigger',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{} },
    code('Synthetic Fixture Loader','const FIXTURE = "CLEAN"; // CLEAN, RISKY, FORCED_FAILURE\nconst fixtures=' + JSON.stringify(fixtures) + ';\nif(!Object.prototype.hasOwnProperty.call(fixtures,FIXTURE))throw Error("fixture");return [{json:{stage:"loaded",runRef:"DEMO_RUN",...fixtures[FIXTURE]}}];',220),
    code('Single Entry Gate',B + items + trusted + 'return items.map(item=>{const v=item.json,d=N.get(v,"stage")==="loaded"?evaluateOriginal(v):E.failure("OUTPUT_INVALID");return {json:{stage:"gated",result:d}};});',440),
    code('Validate Result and Prepare Card',B + items + 'const E=load("lib/engine.js"),N=load("lib/normalise.js");return items.map(item=>{const v=item.json;return {json:{stage:"validated",result:N.get(v,"stage")==="gated"?E.validate(N.get(v,"result")):E.failure("OUTPUT_INVALID",N.get(v,"result"))}};});',660),
    code('Audit Receipt',B + items + 'const E=load("lib/engine.js"),N=load("lib/normalise.js"),receipts=[];return items.map(item=>{const v=item.json,d=N.get(v,"stage")==="validated"?E.validate(N.get(v,"result")):E.failure("OUTPUT_INVALID",N.get(v,"result"));const audited=E.auditDecision(d,receipt=>{receipts.push(receipt);return true;},receipts.length?receipts[receipts.length-1].hash:undefined);const result=E.validate(audited);return {json:{stage:"audited",result,receipt:audited.receipt}};});',880),
    code('Output',B + items + trusted + 'let originals,lookupFailed=false;try{originals=$("Synthetic Fixture Loader").all(0);}catch{lookupFailed=true;}\nreturn items.map((item,index)=>{let d=E.output(item.json);if(d.status==="READY_FOR_PAYROLL_SUBMIT"){let fresh;try{const original=N.get(originals&&originals[index],"json");if(lookupFailed||!Array.isArray(originals)||originals.length!==values.length||N.get(original,"stage")!=="loaded"||!N.own(original,"input")||!["NONE","ENGINE_THROW","OUTPUT_RAW","AUDIT_FAIL"].includes(N.get(original,"harnessFault")))throw Error("original unavailable");fresh=evaluateOriginal(original);if(fresh.status!=="READY_FOR_PAYROLL_SUBMIT"||fresh.status!==d.status||N.canonical(fresh.reasons)!==N.canonical(d.reasons))d=E.auditDecision(E.finish([...d.reasons,...fresh.reasons,"OUTPUT_INVALID"],fresh));else d=fresh;}catch{d=E.auditDecision(E.finish([...d.reasons,...(fresh?fresh.reasons:[]),"OUTPUT_INVALID"],fresh||d));}}return {json:d};});',1100),
    code('Person Review Failure',B + items + 'const E=load("lib/engine.js"),N=load("lib/normalise.js");return items.map(item=>{const v=item.json,previous=N.get(v,"result")||v;const d=E.auditDecision(E.failure("ENGINE_ERROR",previous));return {json:{stage:"audited",result:E.validate(d),receipt:d.receipt}};});',660,260),
    code('Last Resort Hold','return [{json:{status:"HOLD_PAYROLL_REVIEW",reasons:["OUTPUT_INVALID"],card:"Nothing was submitted or paid. A person must check the pay line and decide whether to submit it; this applies to every row, READY included."}}];',1100,260),
    { id:'slack-stub',name:'Slack Stub',type:'n8n-nodes-base.noOp',typeVersion:1,position:[0,-260],disabled:true,parameters:{} },
    { id:'payroll-stub',name:'Payroll Submit Stub',type:'n8n-nodes-base.noOp',typeVersion:1,position:[220,-260],disabled:true,parameters:{} },
    { id:'audit-table',name:'Audit Data Table',type:'n8n-nodes-base.dataTable',typeVersion:1.1,position:[440,-260],disabled:true,parameters:{resource:'row',operation:'insert',columns:{mappingMode:'defineBelow',value:{ref:'synthetic'}}} }
  ];
  delete nodes[7].onError;
  const connections = {}, edge = (a,b,index=0) => { if (!Object.prototype.hasOwnProperty.call(connections,a)) connections[a] = {main:[]}; while (connections[a].main.length <= index) connections[a].main.push([]); connections[a].main[index].push({node:b,type:'main',index:0}); };
  for (let i=0;i<5;i++) edge(nodes[i].name,nodes[i+1].name);
  for (let i=1;i<5;i++) edge(nodes[i].name,'Person Review Failure',1);
  edge('Person Review Failure','Output'); edge('Person Review Failure','Last Resort Hold',1); edge('Output','Last Resort Hold',1);
  const wf = { name:'Payroll Pre-Run Gate',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false} };
  const sdk = nodes.map((n,i) => { const {id,type,typeVersion,...config} = n; return 'const step' + i + ' = ' + (i===0?'trigger':'node') + '({type:' + JSON.stringify(type) + ',version:' + typeVersion + ',config:' + JSON.stringify(config) + '});'; });
  for (let i=1;i<5;i++) sdk.push('step' + i + '.onError(step6);');
  sdk.push('step5.onError(step7);','step6.onError(step7);','export default workflow("payroll-prerun-gate","Payroll Pre-Run Gate").add(step0).to(step1).to(step2).to(step3).to(step4).to(step5).add(step6).to(step5).add(step7).add(step8).add(step9).add(step10);');
  const artifacts = { 'workflow.json':JSON.stringify(wf,null,2)+'\n','workflow.sdk.ts':sdk.join('\n')+'\n' }, sd = D.sourceDigest(artifacts);
  for (const file of Object.keys(artifacts)) artifacts[file] = artifacts[file].replaceAll(stamp,'PPG_SOURCE_DIGEST:'+sd);
  return artifacts;
}
if (require.main === module) { try { const a=D.flags(process.argv.slice(2),['--gate-enabled']); D.enable(a.get('--gate-enabled')==='true'); for (const [file,text] of Object.entries(render(a.get('--gate-enabled')==='true'))) fs.writeFileSync(path.join(D.root,file),text); console.log(JSON.stringify({mode:'workflow-build',PAYROLL_GATE_ENABLED:a.get('--gate-enabled')==='true',sourceDigest:D.sourceDigest(),configDigest:D.configDigest(),active:false})); } catch { console.error('Workflow generation failed'); process.exitCode=1; } }
module.exports = { render, bundle };
