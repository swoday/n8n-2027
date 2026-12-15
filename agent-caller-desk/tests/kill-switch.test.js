'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{handle}=require('../lib/engine'),{input,options,empty}=require('./helpers');
for(const value of [undefined,null,true,false,0,'False','FALSE',' false','false ','true',''])test(`pause value ${JSON.stringify(value)}`,async()=>{const r=await handle(input(),options({env:{AGENTDESK_PAUSED:value}}));assert.equal(r.lane,'PAUSED');assert.deepEqual(r.effects,empty);});
test('exact false permits a hold',async()=>assert.equal((await handle(input(),options())).lane,'HOLD'));
test('staff pause',async()=>{const o=options();await o.store.transaction(s=>{s.controls.staffPaused=true;});assert.equal((await handle(input(),o)).lane,'PAUSED');});
test('STOP still protects while paused',async()=>{const o=options({env:{}});assert.equal((await handle(input({text:'STOP'}),o)).lane,'SUPPRESS');assert.equal(o.store.read().suppressions.length,1);});
