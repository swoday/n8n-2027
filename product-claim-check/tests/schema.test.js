'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {handle}=require('../lib/engine'),{input,setup}=require('./helpers');
for(const value of [null,[],true,0,'',{}, {text:4}])test('malformed envelope '+JSON.stringify(value),async()=>{const o=setup(),r=await handle(value,o.store,o.server);assert.equal(r.pagePass,false);assert.equal(r.verdict,'NOT_SURE');});
for(const key of ['judge','judgeResult','receipt','verdict','clearance','productHint','paused'])test('untrusted key '+key,async()=>{const o=setup(),r=await handle(input({[key]:true}),o.store,o.server);assert.equal(r.pagePass,false);});
test('simulated clean control is explicit',async()=>{const o=setup(),r=await handle(input(),o.store,o.server);assert.equal(r.pagePass,true);assert.equal(r.statements[0].judge.provenance,'simulated');});

