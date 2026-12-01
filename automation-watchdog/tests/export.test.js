'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {createHash}=require('node:crypto');
const {bundle,EVALUATE_TAIL,MODULE_NAMES}=require('../scripts/build-workflow');
const {makeConfig}=require('../lib/config');
const {runCycle}=require('../lib');
const inputs=require('./fixtures/inputs.json');
const graph=JSON.parse(fs.readFileSync('workflow.json','utf8'));

test('library and generated JSON/SDK have exact source parity',()=>{
 const expected=bundle()+EVALUATE_TAIL;
 const actual=graph.nodes.find(n=>n.name==='Evaluate / Prepare Digest / Route').parameters.jsCode;
 const sdk=fs.readFileSync('workflow.sdk.ts','utf8');
 const jsonMatches=actual===expected,sdkMatches=sdk.includes(JSON.stringify(expected));
 const hash=text=>createHash('sha256').update(text).digest('hex');
 const sources=Object.fromEntries(MODULE_NAMES.map(name=>[name,fs.readFileSync('lib/'+name+'.js','utf8')]));
 const moduleHashes=Object.fromEntries(Object.entries(sources).map(([name,source])=>{
  const marker=JSON.stringify('./'+name)+': function(module, exports, require) {\n';
  const start=actual.indexOf(marker);
  const embedded=start<0?'':actual.slice(start+marker.length,start+marker.length+source.length);
  return [name,{sourceSha256:hash(source),embeddedSha256:hash(embedded),matches:start>=0&&embedded===source}];
 }));
 fs.writeFileSync('evidence/source-parity.json',JSON.stringify({pass:jsonMatches&&sdkMatches&&Object.values(moduleHashes).every(m=>m.matches),modules:Object.keys(sources),jsonMatches,sdkMatches,expectedCodeSha256:hash(expected),exportedCodeSha256:hash(actual),moduleHashes,method:'byte-for-byte embedding; executing embedded Code nodes tested separately'},null,2)+'\n');
 assert.equal(actual,expected);assert(sdkMatches);
});
test('embedded n8n evaluator executes without Node modules and matches local logic',async()=>{
 const c=inputs[1],config=makeConfig(c.fixture.configOverrides,c.initialState.monitoringStart),envelope={config,feed:c.fixture.feed,priorState:c.initialState,now:c.clockSteps[0].at};
 const expected=await runCycle(config,envelope.feed,envelope.priorState,envelope.now,c.env,{deferPing:true});
 const context=vm.createContext({$input:{first:()=>({json:envelope})},$env:c.env});
 const actual=await new vm.Script('(async function(){'+bundle()+EVALUATE_TAIL+'})()').runInContext(context);
 assert.deepEqual(JSON.parse(JSON.stringify(actual[0].json)),expected);
});
test('inactive graph has no enabled send, HTTP, credential or repair capability',()=>{
 assert.equal(graph.active,false);assert.equal(graph.name,'Quiet-Failure Watch');
 const edges=[];for(const [source,ports]of Object.entries(graph.connections))for(const output of ports.main)for(const target of output||[])edges.push([source,target.node]);
 const templates=graph.nodes.filter(n=>/httpRequest|slack|emailSend/.test(n.type));
 const runtime=MODULE_NAMES.map(n=>fs.readFileSync('lib/'+n+'.js','utf8')).join('\n');
 const disconnected=nodes=>nodes.every(n=>!edges.some(e=>e.includes(n.name)));
 const network=templates.filter(n=>n.type.endsWith('.httpRequest')),send=templates.filter(n=>/slack|emailSend/.test(n.type));
 const pingUrl=graph.nodes.find(n=>n.name==='External Ping').parameters.url;
 const repairNodes=graph.nodes.filter(n=>(n.type.endsWith('.httpRequest')&&(n.parameters.method||'GET')!=='GET')||/\.(n8n|executeWorkflow)$/.test(n.type));
 const scan={inactive:graph.active===false,networkTemplatesDisconnected:disconnected(network),sendTemplatesDisconnected:disconnected(send),credentials:graph.nodes.filter(n=>n.credentials).length,repairCapabilities:repairNodes.length,repairNodeNames:repairNodes.map(n=>n.name),runtimeAnswerKeyAccess:/answer-key/.test(runtime),pingUrlEnvironmentOnly:pingUrl==='={{ $env.WATCHDOG_HC_URL }}',pingUrl,disabledTemplates:templates.filter(n=>n.disabled===true).map(n=>n.name),disconnectedTemplates:templates.filter(n=>disconnected([n])).map(n=>n.name),httpMethods:Object.fromEntries(network.map(n=>[n.name,n.parameters.method||'GET']))};
 fs.writeFileSync('evidence/security-scan.json',JSON.stringify(scan,null,2)+'\n');
 for(const n of templates){assert.equal(n.disabled,true,n.name);assert(!n.credentials);assert(!edges.some(e=>e.includes(n.name)),n.name);}
 for(const n of graph.nodes){assert(!n.credentials);assert(!(n.alwaysOutputData&&n.onError==='continueErrorOutput'));assert(!n.retryOnFail);}
 assert.equal(graph.nodes.find(n=>n.name==='Fallback Email').typeVersion,1);
 assert.equal(pingUrl,'={{ $env.WATCHDOG_HC_URL }}');
 assert(fs.readFileSync('workflow.sdk.ts','utf8').includes('"url":expr("{{ $env.WATCHDOG_HC_URL }}")'));
 assert.equal(scan.repairCapabilities,0);assert.equal(scan.credentials,0);
 const text=JSON.stringify(graph);assert(!/https?:\/\//.test(text));assert(!/api[_-]?key\s*[=:]\s*["'][A-Za-z0-9_-]{12}/i.test(text));
 for(const n of graph.nodes.filter(n=>n.type.endsWith('.dataTable')))assert(!Object.hasOwn(n.parameters.columns?.value||{},'id'));
 assert(!/answer-key|readFile|https?:\/\/|fetch\(/.test(runtime));
});
test('all graph edges target existing nodes and Code/storage errors reach failure queue',()=>{
 const names=new Set(graph.nodes.map(n=>n.name));assert.equal(names.size,graph.nodes.length);
 for(const [from,ports]of Object.entries(graph.connections)){assert(names.has(from));for(const output of ports.main)for(const t of output||[])assert(names.has(t.node));}
 for(const n of graph.nodes.filter(n=>n.onError==='continueErrorOutput'))assert(graph.connections[n.name]?.main[1]?.some(t=>t.node==='Record Failure'));
 assert.equal(graph.connections['Write Digest'].main[0][0].node,'Write State');assert.equal(graph.connections['Write State'].main[0][0].node,'Finish Check');
});
test('table insert responses cannot replace evaluation envelope',async()=>{
 const node=graph.nodes.find(n=>n.name==='Finish Check');const wanted={labels:['error'],route:'suppressed'};
 const context=vm.createContext({$input:{first:()=>({json:{id:123}})},$:name=>({first:()=>({json:wanted})})});
 const result=await new vm.Script('(async function(){'+node.parameters.jsCode+'})()').runInContext(context);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),[{json:wanted}]);
});
test('degraded error record never copies upstream exception or secret text',async()=>{
 const code=graph.nodes.find(n=>n.name==='Record Failure').parameters.jsCode;
 const context=vm.createContext({$input:{first:()=>({json:{error:'token@example.com'}})}});
 const result=await new vm.Script('(async function(){'+code+'})()').runInContext(context);
 assert(!JSON.stringify(result).includes('token@example.com'));assert(JSON.stringify(result).includes('ops_unknown'));
});
