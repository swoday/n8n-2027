'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{handle}=require('../lib/engine'),{input,options,empty}=require('./helpers');
for(const field of ['text','channel','kind','language','ref','claimedCustomerRef','bookingRef','targetSlotRef','callbackEndpoint','holdRef','token','declaredSender','optOut','optOtu','authenticated','firstPerson','trustedMockEnvelope'])for(const value of [3,[],true,false,0,{},''])test(`schema ${field} / ${JSON.stringify(value)}`,async()=>{const r=await handle(input({[field]:value}),options());assert.ok(['PERSON','SUPPRESS'].includes(r.lane));assert.deepEqual(r.effects,empty);});
test('malformed unknown key cannot mask STOP',async()=>assert.equal((await handle(input({text:'STOP',optOtu:3}),options())).lane,'SUPPRESS'));
