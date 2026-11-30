'use strict';
// Publish gate: an opt-out that also mentions harm must still be STOP and suppress reminders,
// even when the AI safety check scores harm YES and misses the opt-out.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {routeReply}=require('../lib/route');
const {planActions}=require('../lib/actions');
const config=require('../config/safety.json');
const active={paused:false,envPaused:'false',mode:'live'};
const harmOnly=async()=>({harm:{choice:'YES',confidence:0.99},opt_out:{choice:'NO',confidence:0.97}});
for(const text of [
  'Stop sending me these, my skin went blotchy after the facial',
  'stop texting me please. my eyelids are still puffy from the lash lift',
  'Please stop with the reminders - got a migraine since the colour',
  'unsubscribe. also my scalp is raw',
])test('gate: STOP + harm keeps opt-out and suppresses reminders: '+text,async()=>{
  const r=await routeReply(text,{...active,safety:harmOnly,safetyConfig:config,jev:async()=>assert.fail('no intent call after STOP')});
  assert.equal(r.route,'STOP');assert.equal(r.suppress_reminders,true);assert.equal(r.urgent,true);
  const p=planActions({replyId:'g',appointment:{ref:'a'},replyText:text,decision:r,...active});
  assert.equal(p.stateChanges[0].opted_out,true);assert.equal(p.staffItems[0].urgent,true);
});
