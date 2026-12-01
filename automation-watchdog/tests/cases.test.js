'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runScenario}=require('../lib');
const {compare}=require('../scripts/eval');
const inputs=require('./fixtures/inputs.json');
const key=JSON.parse(fs.readFileSync('answer-key/cases.json','utf8'));
for(const c of inputs)test('sealed synthetic '+c.id,async()=>{
 const got=await runScenario(c);assert.deepEqual(compare(key.find(k=>k.id===c.id).expected,got),[]);
});
