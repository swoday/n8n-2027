'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{render,bundle,sourceDigests}=require('../scripts/build-workflow'),{accounts,event,snapshot,env}=require('./helpers');
const root=path.resolve(__dirname,'..'),workflow=JSON.parse(fs.readFileSync(path.join(root,'workflow.json'),'utf8'));
test('workflow and SDK have exact generated source parity',()=>{for(const [file,content]of Object.entries(render().files))a.equal(fs.readFileSync(path.join(root,file),'utf8'),content);});
test('inactive graph has no secrets, bound ids, enabled send or inbound live connector',()=>{
 a.equal(workflow.name,'Effort Alarm');a.equal(workflow.active,false);
 for(const n of workflow.nodes){
  if(/slack|emailSend|httpRequest/i.test(n.type))a.equal(n.disabled,true);
  a.equal(/webhook|ticketUpdate|imap/i.test(n.type),false);
  a.equal(!!(n.alwaysOutputData&&n.onError==='continueErrorOutput'),false);
  for(const credential of Object.values(n.credentials||{})){a.equal(Object.hasOwn(credential,'id'),false);a.equal(credential.name,'Jev (TypeSafe) Header Auth');}
  if(n.disabled)a.equal(Object.hasOwn(workflow.connections,n.name),false);
  if(n.type.endsWith('.dataTable')){a.equal(n.parameters.dataTableId.mode,'name');a.equal(Object.hasOwn(n.parameters.columns?.value||{},'id'),false);a.equal(n.retryOnFail,false);}
 }
 const source=JSON.stringify(workflow);
 a.equal(/sk-[A-Za-z0-9]{12}|Bearer [A-Za-z0-9]{16}/.test(source),false);
});
test('runtime has no filesystem access or sealed label dependency',()=>{
 for(const dir of ['lib','config'])for(const file of fs.readdirSync(path.join(root,dir))){const source=fs.readFileSync(path.join(root,dir,file),'utf8');a.equal(/answer-key|holdout-runs|quinn-holdout|require\(['"](?:node:)?(?:fs|path)['"]\)/.test(source),false);}
});
test('portable embedded entry point matches Node engine and hash vectors',async()=>{
 const context={TextEncoder,AbortController,setTimeout,clearTimeout,structuredClone,Date},source=bundle()+'\n__load("lib/engine.js");';
 const engine=vm.runInNewContext(source,{...context}),adapters=vm.runInNewContext(bundle()+'\n__load("lib/adapters.js");',{...context});
 const deps={history:snapshot(),accounts,now:'2026-12-07T10:05:00Z',env:env(),store:adapters.createMock()};
 const embedded=await engine.handleEvent(event(),deps),direct=await require('../lib/engine').handleEvent(event(),{...deps,store:require('../lib/adapters').createMock()});
 a.equal(embedded.score,direct.score);a.equal(embedded.tier,direct.tier);a.deepEqual(JSON.parse(JSON.stringify(embedded.reasons)),direct.reasons);a.equal(embedded.provenance.sourceHash,direct.provenance.sourceHash);
 const portable=vm.runInNewContext(bundle()+'\n__load("lib/audit.js").hash("abc");',{...context});a.equal(portable,require('node:crypto').createHash('sha256').update('abc').digest('hex'));
});
test('SDK declares the same nodes and main/error edges',()=>{
 const source=fs.readFileSync(path.join(root,'workflow.sdk.ts'),'utf8'),nodes=[],edges=[];
 const factory=spec=>{const h={spec,onError(target){edges.push([spec.config.name,target.spec.config.name,1]);return h;},onTrue(target){edges.push([spec.config.name,target.spec.config.name,0]);return h;},onFalse(target){edges.push([spec.config.name,target.spec.config.name,1]);return h;}};nodes.push(h);return h;};
 const graph={last:null,add(h){this.last=h;return this;},to(h){edges.push([this.last.spec.config.name,h.spec.config.name,0]);this.last=h;return this;},group(){return this;}};
 vm.runInNewContext(source.replace(/^import[^\n]+\n/,'').replace('export default ','result = '),{node:factory,trigger:factory,newCredential:name=>({name}),expr:x=>'='+x,workflow:()=>graph});
 a.deepEqual(nodes.map(h=>h.spec.config.name).sort(),workflow.nodes.map(n=>n.name).sort());
 const expected=[];for(const [name,c]of Object.entries(workflow.connections))for(let output=0;output<c.main.length;output++)for(const edge of c.main[output])expected.push([name,edge.node,output]);
 a.deepEqual(edges.map(x=>JSON.stringify(x)).sort(),expected.map(x=>JSON.stringify(x)).sort());
 for(const h of nodes){const original=workflow.nodes.find(n=>n.name===h.spec.config.name);a.deepEqual(JSON.parse(JSON.stringify(h.spec.config.parameters)),original.parameters);}
});
async function simulateGraph(tables,{correction=false,failDecisionWrite=false}={}){
 const outputs=new Map(),switches=env(),start=correction?'Manual synthetic correction fixture':'Manual synthetic run';let name=start,last=null,steps=0;
 while(name){
  if(++steps>100)throw Error('graph_cycle');const n=workflow.nodes.find(x=>x.name===name);let output=0,data;
  try{
   if(n.type.endsWith('.manualTrigger'))data=[{json:{}}];
   else if(n.type.endsWith('.code')){
    const js='(async function(){'+n.parameters.jsCode+'})()';
    data=await vm.runInNewContext(js,{TextEncoder,AbortController,setTimeout,clearTimeout,structuredClone,Date,$env:switches,$execution:{id:'123'},$input:{first:()=>last?.[0],all:()=>last||[]},$:label=>({first:()=>outputs.get(label)?.[0],all:()=>outputs.get(label)||[]})});
   }else if(n.type.endsWith('.dataTable')){
    const table=n.parameters.dataTableId.value;tables[table]??=[];
    if(n.parameters.operation==='get')data=(tables[table].length?tables[table]:[{}]).map(json=>({json:structuredClone(json)}));
    else{
     if(failDecisionWrite&&table==='effort_alarm_decisions')throw Error('simulated_table_failure');
     const payload=last[0].json,values=n.parameters.columns.value,record={id:tables[table].length+1};
     for(const [key,value]of Object.entries(values)){
      const expression=value.slice(3,-2).trim();
      record[key]=vm.runInNewContext(expression,{$json:payload,JSON});
     }
     tables[table].push(record);data=[{json:record}];
    }
   }else if(n.type.endsWith('.if')){data=last;output=last[0].json.shouldAppend?0:1;}
   else throw Error('unexpected_node');
  }catch{
   if(n.onError!=='continueErrorOutput')throw Error('unhandled_simulated_failure:'+name);
   data=[{json:{error:'simulated_failure'}}];output=1;
  }
  outputs.set(name,data);last=data;
  name=workflow.connections[name]?.main[output]?.[0]?.node||null;
 }
 return {result:last?.[0]?.json,outputs};
}
function seeded(){const dev=require('../fixtures/dev-events.json').cases[0];return {effort_alarm_accounts:accounts.map(x=>({...x,hours:JSON.stringify(x.hours)})),effort_alarm_history:dev.events.map(e=>({ref:e.ref,payloadJson:JSON.stringify(e)}))};}
test('simulated workflow acknowledges both writes, preserves envelope and suppresses replay',async()=>{
 const tables=seeded(),first=await simulateGraph(tables);a.equal(first.result.completed,true);a.equal(first.result.tier,'TRIAGE');a.equal(first.result.tableWritesAcknowledged,true);a.equal(tables.effort_alarm_audit.length,1);a.equal(tables.effort_alarm_decisions.length,1);
 const second=await simulateGraph(tables);a.equal(second.result.duplicate,true);a.equal(second.result.mockPost,null);a.equal(second.result.mockDestination,'none');a.equal(tables.effort_alarm_audit.length,2);a.equal(JSON.parse(tables.effort_alarm_audit[1].payloadJson).record.postSuppression,'identical_decision');
});
test('simulated workflow storage failure reports incomplete and retains failure artifact',async()=>{const tables=seeded(),result=await simulateGraph(tables,{failDecisionWrite:true});a.equal(result.result.completed,false);a.equal(result.result.durable,false);a.equal(result.result.mockPost,null);a.equal(tables.effort_alarm_failures.length,1);const next=await simulateGraph(tables);a.equal(next.result.completed,false);});
test('simulated workflow correction appends a separate chained record',async()=>{const tables=seeded();await simulateGraph(tables);const result=await simulateGraph(tables,{correction:true});a.equal(result.result.kind,'lead_correction');a.equal(result.result.actor,'Priya');a.equal(tables.effort_alarm_audit.length,2);a.equal(tables.effort_alarm_decisions.length,2);a.equal(JSON.parse(tables.effort_alarm_decisions[0].payloadJson).tier,'TRIAGE');const next=await simulateGraph(tables);a.equal(next.result.duplicate,true);});
