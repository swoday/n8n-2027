'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),cross=require('./cross-node.cjs'),root=path.resolve(__dirname,'..');
test('cross-node checker accepts incoming-item graph',()=>a.deepEqual(cross.check(root).bad,[]));
test('unproven cross-node read throws in offline harness',()=>{a.throws(()=>cross.checkCode('return $("Earlier").first().json;',{root,node:'Output'}),/refused/);a.throws(()=>cross.harnessLookup({root,node:'Output',lookup:()=>({})})('Earlier'),/refused/);});
for(const file of fs.readdirSync(__dirname).filter(f=>f.endsWith('.test.js')).sort())require('./'+file);
