'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),workflow=require('../workflow.json');
test('inactive no secrets no enabled sending or model nodes',()=>{
 assert.equal(workflow.active,false);assert.equal(workflow.name,'Source Check');
 const nodes=workflow.nodes,raw=JSON.stringify(workflow);
 assert.equal(/Bearer [A-Za-z0-9_-]{16,}|sk-[A-Za-z0-9]{10,}|https?:\/\/[^" ]*n8n/i.test(raw),false);
 assert.equal(nodes.some(n=>n.credentials&&Object.values(n.credentials).some(c=>c.id)),false);
 for(const n of nodes){
  if(/httpRequest|gmail|slack|emailSend|chainLlm|openAi|publish/i.test(n.type+' '+n.name))assert.equal(n.disabled,true,n.name);
  if(n.type==='n8n-nodes-base.code'){assert.equal(n.parameters.language,'javaScript');assert.equal(n.alwaysOutputData&&n.onError==='continueErrorOutput',undefined);}
 }
 for(const name of ['Disabled LLM split stub','Disabled publish stub']){const n=nodes.find(n=>n.name===name);assert.equal(n.disabled,true);assert.equal(n.credentials,undefined);assert.equal(workflow.connections[name],undefined);}
 const jev=nodes.find(n=>n.name==='Disabled Jev judge transport');
 assert.equal(jev.disabled,true);assert.equal(workflow.connections[jev.name],undefined);assert.deepEqual(jev.credentials,{httpHeaderAuth:{name:'Jev (TypeSafe) Header Auth'}});assert.match(jev.parameters.url,/^=\{\{ \$env\./);
 assert.equal(Object.values(workflow.connections).some(c=>c.main.flat().some(e=>nodes.find(n=>n.name===e.node).disabled)),false);
});
test('Data Tables use name placeholders and ref user columns',()=>{for(const n of workflow.nodes.filter(n=>n.type.endsWith('.dataTable'))){assert.equal(n.parameters.dataTableId.mode,'name');if(n.parameters.operation==='insert'){assert.ok(Object.hasOwn(n.parameters.columns.value,'ref'));assert.equal(Object.hasOwn(n.parameters.columns.value,'id'),false);}assert.equal(n.retryOnFail,false);}});
test('all code and native writes have a held error route',()=>{for(const n of workflow.nodes.filter(n=>n.onError==='continueErrorOutput'))assert.equal(workflow.connections[n.name].main[1][0].node,'Local failure receipt');});
test('SDK describes the same nodes and graph with static builder syntax',()=>{
 const source=fs.readFileSync('workflow.sdk.ts','utf8').replace(/^import[^\n]+\n/,'').replace('export default ','globalThis.built = ');
 const nodes=[],edges=[],groups=[];let current;
 const make=data=>{const n={...data,onError(target){edges.push([data.config.name,target.config.name,1]);return this;}};nodes.push(n);return n;};
 const builder={add(n){current=n;return this;},to(n){edges.push([current.config.name,n.config.name,0]);current=n;return this;},group(name,members,options){groups.push({name,members,options});return this;}};
 vm.runInNewContext(source,{node:make,trigger:make,newCredential:name=>({name}),expr:x=>'='+x,workflow:(slug,name)=>{assert.equal(slug,'product-claim-check');assert.equal(name,workflow.name);return builder;}});
 assert.equal(nodes.length,workflow.nodes.length);
 for(const n of workflow.nodes){const s=nodes.find(x=>x.config.name===n.name);assert.equal(s.type,n.type);assert.equal(s.version,n.typeVersion);const {id,type,typeVersion,position,...config}=n;assert.deepEqual(JSON.parse(JSON.stringify(s.config)),config);}
 const expected=[];for(const [name,c]of Object.entries(workflow.connections))c.main.forEach((list,index)=>list.forEach(e=>expected.push([name,e.node,index])));
 assert.deepEqual(edges.sort(),expected.sort());assert.equal(groups.length,1);assert.ok(groups[0].options.description.length<=145);
});
test('run restoration uses original engine output after native inserts',()=>{const source=workflow.nodes.find(n=>n.name==='Restore original run').parameters.jsCode;assert.ok(source.includes('$("Shared entry point")'));});
test('regular-output lookup nodes have no unreachable error edges',()=>{for(const n of workflow.nodes.filter(n=>n.onError==='continueRegularOutput'))assert.ok(!workflow.connections[n.name]?.main[1]?.length,n.name);});
test('empty source and audit lookups reach the held validator',()=>{for(const name of ['Read synthetic product snapshot','Read retained audit','Read retained head']){const n=workflow.nodes.find(n=>n.name===name);assert.equal(n.alwaysOutputData,true);assert.equal(n.executeOnce,true);assert.equal(n.onError,'continueRegularOutput');}assert.equal(workflow.connections['Read retained audit'].main[0][0].node,'Read retained head');assert.equal(workflow.connections['Read retained head'].main[0][0].node,'Shared entry point');});

