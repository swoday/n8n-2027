'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{event,run,snapshot}=require('./helpers');
test('valid trusted event',()=>assert.equal(require('../lib/schema').validateEvent(event()).ok,true));
for(const field of ['requesterRef','authorType','origin','issueRef','at','body']){
 for(const value of [undefined,null,0,1,true,false,[],{},''])test('unreadable '+field+' '+JSON.stringify(value),async()=>{const d=await run([event({[field]:value})]);assert.notEqual(d.tier,'QUEUE');});
 test('misspelt '+field,async()=>{const e=event();e[field+'x']=e[field];delete e[field];assert.notEqual((await run([e])).tier,'QUEUE');});
}
for(const value of [undefined,null,0,'',true,[],{}, {complete:false,readable:true,issueLinkTrusted:true}])test('unreadable history '+JSON.stringify(value),async()=>{const d=await run(undefined,{history:value});assert.notEqual(d.tier,'QUEUE');assert.equal(d.score,null);});
test('missing history does not become zero',async()=>{const d=await run(undefined,{history:{events:[],historyState:null}});assert.equal(d.score,null);assert.equal(d.tier,'TRIAGE');});
test('inbound judge or correction claims cannot enter schema',async()=>{assert.equal(require('../lib/schema').validateEvent(event({judgeScenario:{},correction:true})).ok,false);});
