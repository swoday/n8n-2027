'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),h=require('./helpers'),{build}=require('../scripts/build-workflow'),{handleSubmission}=require('../lib/engine'),{registry}=require('../lib/channels');
const generated=build(),workflow=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../workflow.json'),'utf8'));
function execute(jsCode,value,env=h.switches(),extras={}){
 const context={TextEncoder,AbortController,setTimeout,clearTimeout,console,$env:env,$input:{first:()=>({json:value})},$getWorkflowStaticData:()=>({}),...extras};
 return vm.runInNewContext('(async()=>{'+jsCode+'\n})()',context,{timeout:2000});
}
test('generated JSON and SDK have exact embedded source parity',()=>{a.deepEqual(workflow,generated.workflow);a.equal(fs.readFileSync(require('node:path').join(__dirname,'../workflow.sdk.ts'),'utf8'),generated.sdk);});
for(const c of registry())test('export executes same sole entry point '+c.channel_key,async()=>{const raw=h.input();raw.channel=c.channel_key;const expected=await handleSubmission(raw,{env:h.switches(),asOf:h.policy.reference_date}),node=workflow.nodes.find(n=>n.name==='Insurance Gate · single entry point'),out=await execute(node.parameters.jsCode,{submission:raw});a.deepEqual(JSON.parse(JSON.stringify(out[0].json.decision)),expected);});
test('workflow error route preserves an expired secondary payment floor',async()=>{const raw=h.input();raw.lines[1].expiry_date=h.evidence('2026-01-01');const node=workflow.nodes.find(n=>n.name==='Safe Failure Router'),out=await execute(node.parameters.jsCode,{},h.switches(),{$:()=>({first:()=>({json:{submission:raw}})})});a.equal(out[0].json.decision.status,'HOLD_PAYMENT');a.equal(out[0].json.card,null);});
test('mock workflow storage preserves all trace fields and detects tampering',async()=>{const engine=workflow.nodes.find(n=>n.name==='Insurance Gate · single entry point'),append=workflow.nodes.find(n=>n.name==='Append Mock Decision/Audit'),db={};const out=await execute(engine.parameters.jsCode,{submission:h.input()});const saved=await execute(append.parameters.jsCode,out[0].json,h.switches(),{$getWorkflowStaticData:()=>db});for(const k of ['line_evidence','channel','floors','judge','switches','retries','latency_ms','cost_usd'])a.ok(Object.hasOwn(saved[0].json.audit[0].record,k));db.mockAudit[0].record.channel='tampered';await a.rejects(()=>execute(append.parameters.jsCode,out[0].json,h.switches(),{$getWorkflowStaticData:()=>db}));});
test('export is inactive, Manual Trigger only, all sends disabled, credentials unbound',()=>{
 a.equal(workflow.active,false);a.equal(workflow.name,'Subcontractor Insurance Gate');a.deepEqual(workflow.nodes.filter(n=>/Trigger$/.test(n.type)).map(n=>n.type),['n8n-nodes-base.manualTrigger']);
 for(const n of workflow.nodes){a.ok(!/payment|stripe|paypal|xero|quickbooks/i.test(n.type));if(/slack|emailSend|httpRequest/i.test(n.type))a.equal(n.disabled,true);for(const credential of Object.values(n.credentials||{})){a.equal(credential.id,undefined);a.equal(credential.name,'Jev (TypeSafe) Header Auth');}a.ok(!(n.alwaysOutputData&&n.onError==='continueErrorOutput'));a.ok(!n.retryOnFail);if(n.onError==='continueErrorOutput')a.equal(workflow.connections[n.name].main[1][0].node,'Safe Failure Router');if(n.type.endsWith('.dataTable'))a.doesNotMatch(JSON.stringify(n.parameters),/"id"\s*:/);}
 a.equal(workflow.settings.saveDataSuccessExecution,'none');
});
test('known generated and runtime artifacts contain no keys or bound secret values',()=>{const files=[...require('../scripts/build-workflow').files,'workflow.json','workflow.sdk.ts'];for(const f of files){const text=fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');a.doesNotMatch(text,/sk-[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9_.-]{12,}|-----BEGIN.*PRIVATE KEY|https?:\/\/[^\s"']+\.n8n\./);}});
test('SDK describes identical nodes, connections and credential names',()=>{
 const nodes=[],edges={},make=definition=>{const n={...definition.config,type:definition.type,typeVersion:definition.version};nodes.push(n);const handle={name:n.name,onError(other){edges[n.name]??={main:[[]]};edges[n.name].main[1]=[{node:other.name,type:'main',index:0}];return handle;}};return handle;};
 let current;const graph={add(n){current=n;return graph;},to(n){edges[current.name]??={main:[[]]};edges[current.name].main[0]=[{node:n.name,type:'main',index:0}];current=n;return graph;},group(){return graph;}};
 const source=generated.sdk.replace(/^import[^\n]+\n/,'').replace('export default','globalThis.result =');
 vm.runInNewContext(source,{node:make,trigger:make,newCredential:name=>({name}),expr:s=>'='+s,workflow:()=>graph});
 a.equal(nodes.length,workflow.nodes.length);for(const n of nodes){const expected=workflow.nodes.find(x=>x.name===n.name),{id,position,...rest}=expected;a.deepEqual(JSON.parse(JSON.stringify(n)),rest);}a.deepEqual(edges,workflow.connections);
});
module.exports={execute};
