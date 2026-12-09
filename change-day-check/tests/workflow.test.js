'use strict';
// Builder-authored source parity and inactive export checks.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),builder=require('../scripts/build-workflow');
test('builder: workflow JSON and SDK are generated from identical current sources',()=>{
 const generated=builder.generate();assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,'workflow.json'),'utf8')),generated.json);assert.equal(fs.readFileSync(path.join(root,'workflow.sdk.ts'),'utf8'),generated.sdk);
 const source=builder.bundle();for(const file of fs.readdirSync(path.join(root,'lib')))assert.ok(source.includes(fs.readFileSync(path.join(root,'lib',file),'utf8')),file);
 const context={require:name=>{assert.equal(name,'crypto');return require('node:crypto');},module:{exports:{}},structuredClone};vm.runInNewContext(source+"module.exports=__load('lib/amounts.js').parse('£45.00');",context);assert.equal(context.module.exports.amounts[0].minor,4500);
});
test('builder: inactive JavaScript workflow, ref columns, safe disabled connectors',()=>{
 const {json,sdk}=builder.generate();assert.equal(json.active,false);assert.equal(json.name,'Change-Day Check');
 for(const n of json.nodes){assert.ok(!(n.alwaysOutputData&&n.onError==='continueErrorOutput'));assert.equal(n.credentials,undefined);
  if(n.type.endsWith('.code')){assert.equal(n.parameters.language,'javaScript');new Function(n.parameters.jsCode.replace(/\bawait\b/g,''));}
  if(/\.(?:httpRequest|slack|gmail|dataTable)$/.test(n.type))assert.equal(n.disabled,true,n.name);
  if(n.type.endsWith('.dataTable')){assert.ok(n.parameters.columns.schema.some(c=>c.id==='ref'));assert.ok(!n.parameters.columns.schema.some(c=>c.id==='id'));}
 }
 assert.ok(!/https?:\/\//.test(JSON.stringify(json)));assert.ok(!sdk.includes('newCredential('));
});
test('builder: workflow engine invokes the shared dispatch and preserves holds across runs',async()=>{
 const code=builder.generate().json.nodes.find(n=>n.name==='N of N Engine').parameters.jsCode;
 const data=require('../fixtures/register.json'),p=require('../config/policy.json'),q=require('../config/questions.json');
 // Execute with a closed local fixture; no HTTP helpers exist in this sandbox.
 const e={ref:'workflow-builder',clientRef:'client-boiler',factRef:'fact-boiler-callout',factVersion:2,agentRef:'agent-boiler-web',channel:'chat_widget',environment:'published',questionRef:'q-boiler-callout-1',expectedRuns:5,clockNow:'2026-12-09T09:05:00Z',dueAt:'2026-12-09T09:00:00Z',deadlineAt:'2026-12-09T09:15:00Z',events:[]};
 const storage={};const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const execute=new AsyncFunction('$input','$env','$getWorkflowStaticData','require','structuredClone',code);
 const invoke=()=>execute({first:()=>({json:{envelope:e,buildSha256:builder.runtimeHash()}})},{CHANGE_DAY_ENABLED:'true'},()=>storage,name=>{assert.equal(name,'crypto');return require('node:crypto');},structuredClone);
 assert.equal((await invoke())[0].json.state,'pending_red');assert.ok(storage.changeDayState);assert.ok(require('../lib/repository').Repository.restore(storage.changeDayState).inspect(e.clientRef).holds.has(e.factRef));
});
test('builder: CLI single case and batch contract, order and protected output paths',async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'change-day-builder-'));
 try{const single=path.join(folder,'case.json'),input=path.join(folder,'cases.json'),output=path.join(folder,'verdicts.json');const c={ref:'builder-cli',inputEnvelope:{},orderedEvents:[],initialState:{}};fs.writeFileSync(single,JSON.stringify({case:c}));fs.writeFileSync(input,JSON.stringify({cases:[c,{...c,ref:'builder-second'}]}));
  let stdout='';await require('../scripts/check').main(['--case',single],text=>{stdout+=text;});const result=JSON.parse(stdout);assert.deepEqual(Object.keys(result),['ref','state','reasonCodes','stopFlag','alertCount','judgeCalls','releaseAllowed']);
  await require('../scripts/run-holdout').main(['--cases',input,'--out',output],()=>{});assert.deepEqual(JSON.parse(fs.readFileSync(output)).results.map(r=>r.ref),['builder-cli','builder-second']);
  const {outputPath}=require('../scripts/run-holdout');for(const dir of ['answer-key','fixtures','tests/fixtures'])assert.throws(()=>outputPath(path.join(root,dir,'builder-refused.json')));
  const link=path.join(folder,'alias');fs.symlinkSync(path.join(root,'fixtures'),link);assert.throws(()=>outputPath(path.join(link,'refused.json')));
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('builder: runtime has no sealed reads or network code',()=>{
 for(const file of fs.readdirSync(path.join(root,'lib'))){const text=fs.readFileSync(path.join(root,'lib',file),'utf8');assert.ok(!text.includes('answer-key'));assert.ok(!/require\(['"](?:node:)?(?:fs|http|https|net)['"]\)|fetch\(/.test(text),file);}
 const original=JSON.parse(fs.readFileSync(path.join(root,'fixtures/questions.json'),'utf8'));assert.deepEqual(require('../config/questions.json'),original);
});
