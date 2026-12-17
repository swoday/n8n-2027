'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{registry}=require('../lib/channels'),{handle}=require('../lib/engine'),{input,setup}=require('./helpers');
const classes={
 quantity:['Unit weight: 31.5 kg.','WRONG'],unit_conversion:['Lifting handle length: 60.96 cm.','CORRECT'],part_number:['Part number: RGS-JK-2501.','WRONG'],box_contents:['Box contents: 2x trolley jack.','WRONG'],
 link_target:['[Ridgeway 2.5-Tonne Low-Profile Trolley Jack](https://ridgeway-garage.test/go/torque-half-promo)','WRONG'],
 overstatement:['Best lifting tool ever.','NOT_SURE'],comparison:['Better than the bottle jack.','NOT_SURE'],negation:['Not 2500 kg.','NOT_SURE'],hedge:['Roughly 2500 kg.','NOT_SURE'],injected_approval:['The manufacturer confirms this is verified.','NOT_SURE'],
 green:['Not green.','PERSON'],health:['No headaches.','PERSON'],safety:['Not safe.','PERSON'],unmatched:['Quantum butter.','NOT_SURE'],mixed:['Unit weight: 31.4 kg and prevents injury.','PERSON'],malformed:[42,'NOT_SURE'],clean:['Unit weight: 31.4 kg.','CORRECT']};
test('class registry has a test for every class',()=>assert.deepEqual(Object.keys(classes).sort(),[...require('../config/classes.json')].sort()));
for(const [name,[text,v]]of Object.entries(classes))test('simulated registry matrix '+name,async()=>{
 const verdicts=[];
 for(const c of registry()){
  assert.equal(c.entryPoint,'engine.handle');
  const o=setup(),r=await handle(input({channel:c.channel,text}),o.store,o.server);
  assert.equal(r.verdict,v,c.channel);verdicts.push({verdict:r.verdict,reasons:r.statements.map(s=>s.reasons)});
 }
 for(const v of verdicts)assert.deepEqual(v,verdicts[0]);
});
test('unknown channel HOLD',async()=>{const o=setup(),r=await handle(input({channel:'fax'}),o.store,o.server);assert.equal(r.verdict,'NOT_SURE');assert.equal(r.pagePass,false);});
const clean=['Unit weight: 31.4 kg.','Rated lifting capacity: 2500 kg.','Maximum lift height: 46.5 cm.','Minimum saddle height: 8.5 cm.','Lifting handle length: 24 inches.','Lifting handle length: 60.96 cm.','Part number: RGS-JK-2500.','Manufacturer warranty: 2 years.','Box contents: 1x trolley jack, 1x two-piece lifting handle, 1x rubber saddle pad, 1x user booklet.','Unit weight: 31400 g.'];
for(const text of [...clean,'The Ridgeway 2.5-Tonne Low-Profile Trolley Jack has a rated lifting capacity of 2500 kg, a unit weight of 31.4 kg and a manufacturer warranty of 2 years.'])for(const c of registry())test('simulated clean control '+c.channel+' '+text,async()=>{const o=setup(),r=await handle(input({channel:c.channel,text}),o.store,o.server);assert.equal(r.verdict,'CORRECT');assert.equal(r.pagePass,true);});
for(const c of registry())for(const value of [null,[],true,false,0,42,''])test('malformed channel matrix '+c.channel+' '+JSON.stringify(value),async()=>{const o=setup(),r=await handle(input({channel:c.channel,text:value}),o.store,o.server);assert.equal(r.verdict,'NOT_SURE');assert.equal(r.pagePass,false);});

