'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{check,checkCode,harnessLookup}=require('./cross-node.cjs');
const root=path.resolve(__dirname,'..');
test.after(()=>{process.env.GATE_ENABLED='true';console.log(JSON.stringify(require('../scripts/source-digest').metadata('binary_tests',true)));});
test('cross-node source tree check',()=>assert.deepEqual(check(root).bad,[]));
test('unproven cross-node reads throw in code checking and lookup',()=>{assert.throws(()=>checkCode('return $("Unproven").first().json;',{root,node:'Entry'}));assert.throws(()=>harnessLookup({root,node:'Entry',lookup:()=>({})})('Unproven'));});
if(require.main===module&&!process.argv.includes('--test'))for(const name of ['contract','boundaries','channels','integrity','workflow','source-digest','grader','kill-switch','smoke','round1'])require('./'+name+'.test');
