'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {handle}=require('../lib/engine'),{createMemory}=require('../lib/adapters'),{input,setup,products,links}=require('./helpers');
for(const p of [{productHints:[]},{productHints:['unknown']},{packVersion:'wrong'},{text:'Cairn 4-Tonne Hydraulic Bottle Jack has Unit weight: 31.4 kg.'},{productHints:['rgs-trolley-jack-25t','rgs-bottle-jack-4t']}])test('binding cannot release '+JSON.stringify(p),async()=>{const o=setup(),r=await handle(input(p),o.store,o.server);assert.equal(r.pagePass,false);});
for(const value of [null,undefined,4,[],true,false,0,''])test('unreadable source line '+JSON.stringify(value),async()=>{
 const pack=structuredClone(products),line=pack.products[0].linesJson.find(x=>x.attribute==='weight');line.text=value;
 pack.products[0].sourceHash=crypto.createHash('sha256').update(JSON.stringify(pack.products[0].linesJson)).digest('hex');
 const o=setup(),r=await handle(input(),createMemory({products:pack,links}),o.server);assert.equal(r.statements[0].verdict,'NOT_SURE');
});
test('changed source digest blocks use',async()=>{const pack=structuredClone(products);pack.products[0].linesJson[0].value='changed';const o=setup(),r=await handle(input(),createMemory({products:pack,links}),o.server);assert.equal(r.pagePass,false);assert.ok(r.reasons.includes('source_digest_mismatch'));});
test('unreadable known attribute is absent',async()=>{const o=setup(),r=await handle(input({text:'Foam density: 30 kg.',productHints:['rgs-garage-creeper-low']}),o.store,o.server);assert.equal(r.statements[0].verdict,'NOT_SURE');});

