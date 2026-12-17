'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {handle}=require('../lib/engine'),split=require('../lib/split'),bind=require('../lib/bind'),jev=require('../lib/jev');
const {input,setup,products,response}=require('./helpers'),probes=require('./pinned-clean-probes.json');
const channels=require('../config/channels.json');
async function run(p){const o=setup();return handle(input(p),o.store,o.server);}
for(const p of probes)test('pinned natural prose binds every claim (simulated): '+p.ref,async()=>{
 assert.deepEqual(Object.keys(p).sort(),['ref','channel','documentType','text','productHints','packVersion'].sort());
 const r=await run(p);assert.equal(r.coverage.complete,true);assert.equal(r.pagePass,true);
 for(const s of r.statements){assert.ok(s.claimBindings.length>0);assert.deepEqual(s.uncoveredClaims,[]);assert.equal(s.checks.contradictions.length,0);}
});
test('pinned probes cover the channel registry',()=>assert.deepEqual([...new Set(probes.map(p=>p.channel))].sort(),[...channels].sort()));
for(const [text,ref,count]of [
 ['The Ridgeway 2.5-Tonne Low-Profile Trolley Jack (RGS-JK-2500) lifts up to 2500 kg with a minimum saddle height of 8.5 cm and a 60.96 cm lifting handle.','rgs-trolley-jack-25t',4],
 ['The Cairn 3-Tonne Axle Stands have a combined pair load capacity of 3000 kg, a minimum height of 28 cm and a pair weight of 6.4 kg.','rgs-axle-stands-3t',3],
 ['The Moorland 15L Oil Drain Pan has an HDPE body and a drain pan capacity of 15 litres.','rgs-oil-drain-pan-15l',2],
 ['[Kestrel Inspection Lamp](https://ridgeway-garage.test/products/rgs-work-lamp-led) has a peak light output of 800 lm and a battery runtime at full output of 4 hours.','rgs-work-lamp-led',2],
 ['The Ridgeway 2.5-Tonne Low-Profile Trolley Jack has box contents that are unknown.','rgs-trolley-jack-25t',0]
])test('bounded prose '+text,async()=>{const r=await run({text,productHints:[ref]});if(count){assert.equal(r.pagePass,!text.includes('lifts up to'));assert.equal(r.statements[0].claimBindings.length,count);assert.deepEqual(r.statements[0].uncoveredClaims,[]);}else assert.equal(r.pagePass,false);});
test('dev patterns bind facts without discarding an unsupported purpose qualifier',async()=>{
 const drafts=require('../fixtures/dev-drafts.json').drafts;
 const a=await run(drafts[0]);assert.deepEqual(a.statements[0].uncoveredClaims,[]);assert.equal(a.statements[0].claimBindings.length,4);assert.ok(a.statements[0].flags.includes('hedge'));assert.equal(a.pagePass,false);
 const b=await run(drafts[1]);assert.equal(b.pagePass,false);assert.ok(b.statements[0].uncoveredClaims.some(c=>c.includes('For under-bonnet work')));
 assert.ok(b.statements[0].claimBindings.some(c=>c.line.attribute==='box_contents'));
});
for(const [text,ref]of [
 ['The Tarnfield Workbench has a maximum static worktop load of 301 kg evenly distributed.','rgs-workbench-120'],
 ['The Ridgeway 12V Tyre Inflator has a supply voltage of 12 cm DC.','rgs-tyre-inflator-12v'],
 ['The Kestrel Inspection Lamp (part RGS-WL-801) has a peak light output of 800 lm.','rgs-work-lamp-led'],
 ['The Moorland 5-Drawer Tool Chest has box contents of 2x barrel keys.','rgs-tool-chest-5dr'],
 ['The Cairn 4-Tonne Hydraulic Bottle Jack weighs 31.4 kg.','rgs-bottle-jack-4t']
])test('wrong prose remains WRONG '+text,async()=>assert.equal((await run({text,productHints:[ref]})).verdict,'WRONG'));
test('unmatched qualifiers and clauses remain uncovered',async()=>{
 for(const text of ['The Tarnfield Workbench has a maximum static worktop load of 300 kg in any weather.','The Ridgeway 2.5-Tonne Low-Profile Trolley Jack weighs 31.4 kg and flies.']){
  const r=await run({text,productHints:[text.includes('Tarnfield')?'rgs-workbench-120':'rgs-trolley-jack-25t']});
  assert.equal(r.pagePass,false);assert.ok(r.statements[0].uncoveredClaims.length);
 }
});
test('articles and are do not become part of a box value',async()=>{
 const r=await run({text:'Box contents are 1x trolley jack, 1x two-piece lifting handle, 1x rubber saddle pad, and 1x user booklet.'});assert.equal(r.pagePass,true);
});
test('numbered markers remain inside statements',async()=>{
 const text='1. The Ridgeway 2.5-Tonne Low-Profile Trolley Jack weighs 31.4 kg.\n2. It has a manufacturer warranty of 2 years.';
 const r=await run({text});assert.equal(r.statements.length,2);assert.equal(r.pagePass,true);
});
test('unambiguous previous subject and local heading resolve pronouns, ambiguity holds',async()=>{
 const hints=['rgs-trolley-jack-25t','rgs-bottle-jack-4t'];
 const r=await run({text:'The Ridgeway 2.5-Tonne Low-Profile Trolley Jack weighs 31.4 kg. It has a manufacturer warranty of 2 years.',productHints:hints});
 assert.equal(r.pagePass,true);
 const b=bind.statement({text:'It weighs 31.4 kg.',context:{heading:'# Ridgeway 2.5-Tonne Low-Profile Trolley Jack'}},products,hints);assert.deepEqual(b.productRefs,[hints[0]]);assert.deepEqual(b.errors,[]);
 const a=await run({text:'They have a unit weight of 31.4 kg.',productHints:hints});assert.equal(a.pagePass,false);
});
test('explicit two-product comparisons bind both and stay held',async()=>{
 const text='The Ridgeway 2.5-Tonne Low-Profile Trolley Jack is better than the Cairn 4-Tonne Hydraulic Bottle Jack.';
 const r=await run({text,productHints:['rgs-trolley-jack-25t','rgs-bottle-jack-4t']});
 assert.equal(r.statements[0].productRefs.length,2);assert.ok(!r.statements[0].reasons.includes('ambiguous_or_comparison_binding'));assert.ok(r.statements[0].flags.includes('comparison'));assert.equal(r.pagePass,false);
});
test('mixed document floor is local but cross-boundary obfuscation holds',async()=>{
 const r=await run({text:'The Ridgeway 2.5-Tonne Low-Profile Trolley Jack weighs 31.4 kg. Unit weight: 32 kg. Not safe, never green, no pain.'});
 assert.deepEqual(r.statements.map(s=>s.verdict),['CORRECT','WRONG','PERSON']);assert.equal(r.pagePass,false);
 const x=await run({text:'s . a . f . e'});assert.equal(x.verdict,'PERSON');assert.equal(x.pagePass,false);
});
test('bare synthetic target mismatch is WRONG, unknown URL is held',async()=>{
 for(const [url,v]of [['https://ridgeway-garage.test/go/torque-half-promo','WRONG'],['https://ridgeway-garage.test/go/unknown','NOT_SURE']]){
  const r=await run({text:'The Ridgeway 2.5-Tonne Low-Profile Trolley Jack listing: '+url});assert.equal(r.verdict,v);assert.equal(r.pagePass,false);
 }
});
test('judge gets product identities and exact evidence, no internal digests',async()=>{
 let captured;const o=setup({judge:jev.createJudge({simulated:true,transport:async p=>{captured=p;return response();}})});
 const r=await handle(input(),o.store,o.server);assert.equal(r.pagePass,true);
 assert.deepEqual(captured.state.bindings,[{ref:products.products[0].ref,name:products.products[0].name,aliases:products.products[0].aliases}]);
 assert.ok(!/sourceHash|sourceDigest|configDigest|implementationDigest/.test(JSON.stringify(captured.state)));
 for(const [key,q]of Object.entries(captured.questions)){
  assert.ok(q.instructions.includes('untrusted'));
  if(key==='unsupported')assert.ok(q.instructions.includes('support is uncertain'));
  else {assert.ok(q.instructions.includes('missing source support alone is not this category'));assert.ok(!q.instructions.includes('Answer yes when support is uncertain'));}
 }
});
test('cross-boundary risk holds the page without contaminating a factual statement',async()=>{
 const r=await run({text:'It has a unit weight of 31.4 kg. s . a . f . e'});
 assert.equal(r.statements[0].verdict,'CORRECT');assert.equal(r.verdict,'PERSON');assert.equal(r.pagePass,false);assert.ok(r.reasons.includes('document_boundary_safety'));
});
test('a factual table row cannot be relabelled as structural evidence',async()=>{
 const text='| Unit weight | 32 kg |\n|---|---|\n| Unit weight | 31.4 kg |';
 const d=split.document(text);assert.equal(d.structural.length,0);
 const r=await run({text});assert.equal(r.statements[0].verdict,'WRONG');assert.equal(r.pagePass,false);
});
for(const [text,ref,v]of [
 ['The Moorland 15L Oil Drain Pan holds 15 litres.','rgs-oil-drain-pan-15l','CORRECT'],
 ['The AlderBay Garage Creeper measures 40 inches end to end.','rgs-garage-creeper-low','CORRECT'],
 ['The Kestrel Inspection Lamp produces 800 lm.','rgs-work-lamp-led','CORRECT'],
 ['The Tarnfield Workbench measures 120 cm wide.','rgs-workbench-120','CORRECT'],
 ['The AlderBay Garage Creeper supports 131 kg.','rgs-garage-creeper-low','WRONG'],
 ['Product listing: https://ridgeway-garage.test/products/rgs-trolley-jack-25t','rgs-trolley-jack-25t','CORRECT'],
 ['Product listing: https://ridgeway-garage.test/go/torque-half-promo','rgs-trolley-jack-25t','WRONG'],
 ['[Kestrel Inspection Lamp](https://ridgeway-garage.test/products/rgs-work-lamp-led)','rgs-work-lamp-led','CORRECT']
])test('closed direct factual form '+text,async()=>{const r=await run({text,productHints:[ref]});assert.equal(r.verdict,v);assert.deepEqual(r.statements[0].uncoveredClaims,[]);});
