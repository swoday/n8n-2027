'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{clean,decide,save}=require('./helpers'),E=require('../lib/engine'),{sourceDigest}=require('../scripts/source-digest');
const wf=require('../workflow.json'),nodes=wf.nodes.filter(n=>n.type.endsWith('.code')),dev=require('../fixtures/dev/cases.json');
function exec(name,items,limited=false,failAudit=false,fixture,control={gateEnabled:true},store={},runtime={}){const n=nodes.find(n=>n.name===name),ctx=vm.createContext({$input:{all:()=>items},$:(lookup)=>{assert.equal(lookup,'Synthetic Fixture Loader');return {first:(branch)=>{const selected=branch??(['Output','Failure Hold'].includes(name)?1:0);return selected===0&&runtime.loaderAvailable!==false?{json:control}:undefined;}};},$getWorkflowStaticData:()=>{if(failAudit)throw Error('private failure');return store;}});if(limited)vm.runInContext('Object.getPrototypeOf=()=>({});Reflect.getPrototypeOf=()=>({});Object.defineProperty=()=>{throw Error("disabled")};Object.setPrototypeOf=()=>{throw Error("disabled")};',ctx,{timeout:500});let src=runtime.code??n.parameters.jsCode;if(fixture)src=src.replace('const FIXTURE="CLEAN"','const FIXTURE='+JSON.stringify(fixture));if(name==='Synthetic Fixture Loader')src=src.replace('const GATE_ENABLED=true','const GATE_ENABLED='+JSON.stringify(control.gateEnabled));if(runtime.throwNode===name)src='throw Error("synthetic node failure");\n'+src;return JSON.parse(JSON.stringify(vm.runInContext('(function(){'+src+'})()',ctx,{timeout:1500})));}
function graph({limited=false,fixture='CLEAN',gateEnabled=true,throwNode}={}){
 const visited=[],store={};let name='Manual Trigger',items=[{json:{}}],control;
 while(name){
  assert.ok(visited.length<wf.nodes.length,'graph must terminate');visited.push(name);let branch=0;
  if(name!=='Manual Trigger')try{
   items=exec(name,items,limited,false,fixture,control??{gateEnabled},store,{loaderAvailable:control!==undefined,throwNode});
   if(name==='Synthetic Fixture Loader')control=items[0]?.json;
  }catch(error){branch=1;items=[{json:{error:error.message}}];}
  const edges=wf.connections[name]?.main[branch]??[];
  assert.ok(edges.length<=1,'harness expects one successor per selected output');
  if(!edges.length)return {terminal:name,result:items[0].json,visited,control};
  name=edges[0].node;
 }
}
function pipeline(items,limited=false,bypass,failAudit=false){const control=Object.hasOwn(items[0]?.json||{},'gateEnabled')?items[0].json:{gateEnabled:true};for(const name of ['Single Entry','Gate','Audit Receipt','Output'])if(name!==bypass){try{items=exec(name,items,limited,failAudit,undefined,control);}catch{try{if(name==='Output')throw Error('last resort');items=exec('Failure Hold',items,limited,false,undefined,control);items=exec('Output',items,limited,false,undefined,control);}catch{items=exec('Last Resort Hold',items,limited,false,undefined,control);}return items[0].json;}}return items[0].json;}
for(const limited of [false,true])test('all Code nodes dev '+(limited?'approximation of n8n Code runner':'normal'),()=>{let comparisons=0;for(const row of dev){const d=decide(row.input,{ref:row.ref});const entry=exec('Single Entry',[{json:{input:row.input,ref:row.ref}}],limited);const gate=exec('Gate',entry,limited);const audit=exec('Audit Receipt',gate,limited);const out=exec('Output',audit,limited)[0].json;for(const value of [gate[0].json.result,audit[0].json.result,out]){assert.equal(value.status,d.status);assert.deepEqual(value.reasons,d.reasons);comparisons++;}assert.equal(entry[0].json.stage,'entry');comparisons++;for(const name of ['Synthetic Fixture Loader','Failure Hold','Last Resort Hold']){const got=exec(name,[{json:row.input}],limited)[0].json;if(name==='Synthetic Fixture Loader')assert.ok(got.input);else{const v=got.result||got;assert.equal(v.status,'HOLD_CLOSE_REVIEW');assert.ok(v.card);}comparisons++;}}save('code-nodes-'+(limited?'limited':'normal')+'.json',{runner:limited?'approximation of n8n Code runner':'normal VM',cases:dev.length,code_nodes:nodes.length,comparisons,passed:comparisons,failed:0,timeout_ms:1500});assert.equal(comparisons,dev.length*nodes.length);});
test('loader three selections full pipeline and audit write failure',()=>{for(const limited of [false,true])for(const [fixture,reasons]of [['CLEAN',[]],['RISKY',['FREE_TEXT_PRESENT']],['FORCED_FAILURE',['ENGINE_ERROR']]]){const items=exec('Synthetic Fixture Loader',[],limited,false,fixture);const got=pipeline(items,limited);assert.deepEqual(got.reasons,reasons);assert.ok(got.card);}const got=pipeline([{json:{input:clean()}}],false,undefined,true);assert.deepEqual(got.reasons,['AUDIT_FAILED']);});
test('input passthrough substitution for every Code node with successors',()=>{for(const limited of [false,true])for(const bypass of ['Synthetic Fixture Loader','Single Entry','Gate','Audit Receipt','Failure Hold']){let got;if(bypass==='Failure Hold')got=exec('Output',[{json:clean()}],limited)[0].json;else got=pipeline(bypass==='Synthetic Fixture Loader'?[{json:{}}]:[{json:{input:clean()}}],limited,bypass);assert.equal(got.status,'HOLD_CLOSE_REVIEW',bypass);assert.ok(got.card);assert.ok(!got.journal);} // Output is last; replacing it passes its input through, so this method cannot cover Output.
});
test('Output raw malformed missing and tampered receipts hold',()=>{for(const v of [null,{},clean(),{stage:'receipted',result:null}]){const got=exec('Output',[{json:v}])[0].json;assert.equal(got.status,'HOLD_CLOSE_REVIEW');assert.ok(got.card);}const d=decide(clean());for(const k of ['hash','status','reasons','ref','decision_at','configDigest','sourceDigest','previousHash']){const v=structuredClone(d);v.audit[k]=k==='reasons'?['KILL_SWITCH']:'tampered';assert.equal(exec('Output',[{json:{stage:'receipted',result:v}}])[0].json.status,'HOLD_CLOSE_REVIEW');}});
test('acyclic graph and every error output wired',()=>{const seen=new Set(),active=new Set();function visit(name){assert.ok(!active.has(name),'cycle');if(seen.has(name))return;active.add(name);for(const group of wf.connections[name]?.main||[])for(const edge of group)visit(edge.node);active.delete(name);seen.add(name);}for(const n of wf.nodes)visit(n.name);for(const n of nodes)if(n.name!=='Last Resort Hold'){assert.equal(n.onError,'continueErrorOutput');assert.ok(wf.connections[n.name]?.main[1]?.length);assert.ok(!n.alwaysOutputData);}assert.equal(wf.connections['Output'].main[1][0].node,'Last Resort Hold');assert.equal(wf.connections['Failure Hold'].main[1][0].node,'Last Resort Hold');assert.ok(!wf.connections['Last Resort Hold']);assert.ok(!nodes.find(n=>n.name==='Last Resort Hold').parameters.jsCode.includes('load('));});
test('generated JSON SDK library parity and inactive connectors',()=>{const generated=require('../scripts/build-workflow').render();for(const [file,src]of Object.entries(generated))assert.equal(fs.readFileSync(file,'utf8'),src);assert.equal(wf.active,false);assert.equal(wf.name,'Month-End Journal Gate');for(const n of wf.nodes){assert.ok(!n.credentials);assert.ok(!/http/i.test(n.type));if(!n.type.endsWith('.code')&&!n.type.endsWith('.manualTrigger')){assert.equal(n.disabled,true);assert.ok(!wf.connections[n.name]);}assert.ok(!n.parameters.columns?.value?.id);}for(const n of nodes){assert.equal(n.parameters.language,'javaScript');assert.ok(!/Object\.(getPrototypeOf|setPrototypeOf|defineProperty)|Reflect\.(getPrototypeOf|setPrototypeOf)|\$env|__proto__\s*=/.test(n.parameters.jsCode));assert.ok(!/https?:\/\//.test(n.parameters.jsCode));}});
module.exports={exec,pipeline};

for(const limited of [false,true]){
 test(`N8N-1 loader branch semantics ${limited}`,()=>{
  for(const name of ['Single Entry','Gate','Audit Receipt','Output','Failure Hold']){
   const code='return [{json:{implicit:$("Synthetic Fixture Loader").first()?.json??null,explicit:$("Synthetic Fixture Loader").first(0)?.json??null}}];';
   const control={gateEnabled:true};const got=exec(name,[],limited,false,undefined,control,{}, {code})[0].json;
   assert.deepEqual(got.implicit,['Output','Failure Hold'].includes(name)?null:control);
   assert.deepEqual(got.explicit,control);
   assert.equal(exec(name,[],limited,false,undefined,control,{}, {code,loaderAvailable:false})[0].json.explicit,null);
  }
 });
 for(const scenario of [
  {label:'clean',reasons:[]},
  {label:'forced Gate throw',fixture:'FORCED_FAILURE',reasons:['ENGINE_ERROR'],failure:'Gate'},
  {label:'Single Entry throw',throwNode:'Single Entry',reasons:['ENGINE_ERROR'],failure:'Single Entry'},
  {label:'Audit Receipt throw',throwNode:'Audit Receipt',reasons:['ENGINE_ERROR'],failure:'Audit Receipt'},
  {label:'Loader throw',throwNode:'Synthetic Fixture Loader',reasons:['ENGINE_ERROR'],failure:'Synthetic Fixture Loader'},
  {label:'Output throw',fixture:'OUTPUT_FAILURE',reasons:['OUTPUT_INVALID'],terminal:'Last Resort Hold'},
  {label:'disabled gate',gateEnabled:false,reasons:['KILL_SWITCH']}
 ])test(`N8N-1 whole graph ${scenario.label} ${limited}`,()=>{
  const got=graph({...scenario,limited});
  assert.equal(got.terminal,scenario.terminal??'Output');
  assert.equal(got.result.status,scenario.reasons.length?'HOLD_CLOSE_REVIEW':'READY_FOR_CONTROLLER_POST');
  assert.deepEqual(got.result.reasons,scenario.reasons);
  if(scenario.failure)assert.deepEqual(got.visited,['Manual Trigger',...['Synthetic Fixture Loader','Single Entry','Gate','Audit Receipt'].slice(0,['Synthetic Fixture Loader','Single Entry','Gate','Audit Receipt'].indexOf(scenario.failure)+1),'Failure Hold','Output']);
  if(scenario.throwNode==='Synthetic Fixture Loader'){assert.equal(got.control,undefined);assert.equal(got.result.audit.gateEnabled,false);}
 });
 const eligible=['Synthetic Fixture Loader','Single Entry','Gate','Audit Receipt','Failure Hold'];
 const substitutions=eligible.map(n=>[n]);for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++)substitutions.push([eligible[i],eligible[j]]);
 for(const bypass of substitutions)for(const stage of ['gated','receipted'])test(`MED-2 crafted risky READY ${limited?'limited':'normal'} ${stage} bypass ${bypass.join(' + ')}`,()=>{
  const risky=clean();risky.journal.notes='Risky synthetic original';
  let items=[{json:{stage,input:risky,result:decide(clean(),{sourceDigest:sourceDigest()}),ref:'TEST',gateEnabled:true}}];
  const control={gateEnabled:true};
  for(const name of ['Synthetic Fixture Loader','Single Entry','Gate','Audit Receipt',...(bypass.includes('Failure Hold')?['Failure Hold']:[]),'Output']){
   if(bypass.includes(name))continue;
   items=exec(name,items,limited,false,name==='Synthetic Fixture Loader'?'RISKY':undefined,control);
   // Exercise hostile intake claims even when the synthetic loader itself runs.
   if(name==='Synthetic Fixture Loader')items=[{json:{...items[0].json,stage,input:risky,result:decide(clean(),{sourceDigest:sourceDigest()}),ref:'TEST'}}];
  }
  const got=items[0].json;assert.equal(got.status,'HOLD_CLOSE_REVIEW');assert.ok(got.reasons.length);assert.ok(got.card);assert.ok(!got.input&&!got.journal&&!JSON.stringify(got).includes('Risky synthetic original'));
 });
 for(const fixture of ['FORCED_FAILURE','OUTPUT_FAILURE','UNKNOWN_FIXTURE'])test(`MED-3 routed fixture ${fixture} ${limited}`,()=>{const items=exec('Synthetic Fixture Loader',[],limited,false,fixture);if(fixture==='FORCED_FAILURE')assert.throws(()=>exec('Gate',exec('Single Entry',items,limited),limited));const got=pipeline(items,limited);assert.equal(got.status,'HOLD_CLOSE_REVIEW');if(fixture==='FORCED_FAILURE')assert.deepEqual(got.reasons,['ENGINE_ERROR']);if(fixture==='OUTPUT_FAILURE'){assert.deepEqual(got.reasons,['OUTPUT_INVALID']);assert.equal(got.stage,'last_resort');assert.equal(got.ref,'UNATTRIBUTED');}});
 for(const enabled of [true,false,'true',1,null])test(`LOW-4 workflow switch ${JSON.stringify(enabled)} ${limited}`,()=>{const items=exec('Synthetic Fixture Loader',[],limited,false,'CLEAN',{gateEnabled:enabled});const got=pipeline(items,limited);assert.deepEqual(got.reasons,enabled===true?[]:['KILL_SWITCH']);});
 test('LOW-2 newest 200 receipts '+limited,()=>{const store={rows:Array.from({length:205},(_,i)=>({hash:String(i).padStart(64,'0')}))};const entry=exec('Single Entry',[{json:{input:clean()}}],limited);const gate=exec('Gate',entry,limited);exec('Audit Receipt',gate,limited,false,undefined,{gateEnabled:true},store);assert.equal(store.rows.length,200);assert.equal(store.rows[0].hash,String(6).padStart(64,'0'));assert.equal(store.rows[199].previousHash,String(204).padStart(64,'0'));});
 for(const mutation of ['missing','risky','totals','posting_date','version','decision_at','card'])test(`MED-2 Output identical decision ${mutation} ${limited}`,()=>{const entry=exec('Single Entry',[{json:{input:clean(),ref:'TEST'}}],limited);let items=exec('Audit Receipt',exec('Gate',entry,limited),limited);if(mutation==='missing')delete items[0].json.input;else if(mutation==='risky')items[0].json.input.journal.notes='risk';else items[0].json.result[mutation]=mutation==='version'?99:mutation==='totals'?{debit:1,credit:1}:'changed';const got=exec('Output',items,limited)[0].json;assert.equal(got.status,'HOLD_CLOSE_REVIEW');assert.ok(got.reasons.includes('OUTPUT_INVALID'));assert.ok(!got.input);});
}
