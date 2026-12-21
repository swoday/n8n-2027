'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{registry}=require('../lib/channels'),{classes}=require('../lib/floor'),{clean,execute}=require('./helpers');
const covered=['processor_dispute_webhook','dispute_email','staff_note','csv_import'];
test('channel coverage inventory requires explicit coverage for additions',()=>assert.deepEqual(registry().map(x=>x.key).sort(),covered.sort()));
for(const c of registry())for(const type of ['clean',...Object.keys(classes)])for(const source of ['support_thread','issuer_customer_message','delivery_notes'])test('class channel '+c.key+' '+type+' '+source,async()=>{const v=clean();v.channel=c.key;if(type!=='clean'){if(source==='support_thread')v.texts.support_thread[0].body=classes[type][0];else v.texts[source]=classes[type][0];}assert.equal((await execute(v)).decision.status,type==='clean'?'READY':'HUMAN_REVIEW_HOLD');});
