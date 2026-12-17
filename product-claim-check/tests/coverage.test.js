'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),split=require('../lib/split');
const {handle}=require('../lib/engine'),{input,setup}=require('./helpers');
for(const text of ['Unit weight: 31.4 kg. And magic.','- Unit weight: 31.4 kg.\n- No pain.','| Product | Value |\n|---|---|\n| Jack | 31.4 kg |','N.f.k.c. word.\nA second line.','[Jack](https://ridgeway-garage.test/products/rgs-trolley-jack-25t).']){
 test('split covers '+text,()=>{const d=split.document(text);assert.equal(split.verifyCoverage(text,d).ok,true);for(const s of d.statements)assert.equal(text.slice(s.start,s.end),s.text);});
}
test('deliberate dropped clause detected independently',()=>{const text='Weight: 31.4 kg. Prevents harm.',d=split.document(text);d.statements.pop();assert.equal(split.verifyCoverage(text,d).ok,false);});
test('dropped duplicate and invented structural spans rejected',()=>{const text='Unit weight: 31.4 kg.',d=split.document(text);d.structural=[{start:0,end:text.length}];d.statements=[];assert.equal(split.verifyCoverage(text,d).ok,false);});
for(const text of ['', '   ','![photo](x.png)','<div>31.4 kg</div>','Weight: 31.4 kg and cures pain','| Value |\n|---|\n| 31.4 kg |'])test('unsupported coverage held '+text,async()=>{const o=setup(),r=await handle(input({text}),o.store,o.server);assert.equal(r.pagePass,false);});
test('table headers heading and bullet context remain attached to original spans',()=>{const d=split.document('# Tools\n| Tool | Value |\n|---|---|\n| Jack | 31.4 kg |\n- Unit weight: 31.4 kg.');assert.deepEqual(d.statements[1].context.tableHeaders,['Tool','Value']);assert.equal(d.statements[1].context.heading,'# Tools');assert.equal(d.statements[2].context.bullet,true);assert.equal(d.structural.length,2);assert.equal(split.verifyCoverage('# Tools\n| Tool | Value |\n|---|---|\n| Jack | 31.4 kg |\n- Unit weight: 31.4 kg.',d).ok,true);});

