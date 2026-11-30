'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {planActions,orderStaff,TEMPLATES}=require('../lib/actions');
const base={replyId:'reply',appointment:{ref:'apt',start_local:'2027-02-10T15:00'},paused:false,envPaused:'false'};
const plan=(route,extra={})=>planActions({...base,replyText:({CONFIRM:'yes',CANCEL:'cancel it',STOP:'STOP',RESCHEDULE:'move it',HUMAN:'uncertain'})[route],decision:{route,urgent:false},...extra});
test('confirmation changes local state, no draft',()=>{const r=plan('CONFIRM');assert.equal(r.stateChanges[0].confirmed,true);assert.equal(r.drafts.length,0);});
test('reschedule holds and offers only first two actual open slots',()=>{
  const openSlots=[1,2,3].map(i=>({ref:'slot'+i,available:true,start_local:'2027-02-11T1'+i+':00'}));
  const r=plan('RESCHEDULE',{openSlots});assert.equal(r.stateChanges[0].held,true);assert.deepEqual(r.drafts[0].slot_refs,['slot1','slot2']);
  const empty=plan('RESCHEDULE');assert.equal(empty.drafts.length,0);assert.equal(empty.staffItems.length,1);
});
test('cancel requested and first eligible waitlist only',()=>{
  const r=plan('CANCEL',{waitlist:[{ref:'out',eligible:true,opted_out:true},{ref:'first',eligible:true,opted_out:false},{ref:'second',eligible:true,opted_out:false}]});
  // FIX r8 STOP floor: "cancel" is a floor token, so the cancel request also suppresses reminders.
  assert.equal(r.stateChanges.find(x=>x.status).status,'cancel requested');assert.equal(r.stateChanges.some(x=>x.opted_out),true);
  assert.equal(r.drafts.length,2);assert.equal(r.drafts[1].waitlist_ref,'first');
  assert.equal(plan('CANCEL').drafts.length,1);
});
test('STOP acknowledgement fixed; urgent only fixed handoff',()=>{
  const stop=plan('STOP');assert.equal(stop.stateChanges[0].opted_out,true);assert.equal(stop.drafts.length,1);assert.equal(stop.drafts[0].text,TEMPLATES.stop);
  const harm=plan('HUMAN',{decision:{route:'HUMAN',urgent:true}});assert.equal(harm.drafts.length,1);assert.equal(harm.drafts[0].text,TEMPLATES.urgent);
});
test('pause rechecked at effects; no ordinary booking mutations or drafts',()=>{
  for(const route of ['CONFIRM','CANCEL','RESCHEDULE','STOP','HUMAN']) {
    // FIX r8: floor-token replies ('STOP', 'cancel it') record only the opt-out while paused.
    const r=plan(route,{paused:true});assert.equal(r.drafts.length,0);assert.equal(r.staffItems.length,1);assert.equal(r.stateChanges.length,['STOP','CANCEL'].includes(route)?1:0);
    assert.ok(r.stateChanges.every(x=>x.opted_out));
  }
  const r=plan('CONFIRM',{envPaused:'true',replyText:'STOP, my eyes are streaming'});
  assert.equal(r.stateChanges.length,1);assert.equal(r.stateChanges[0].opted_out,true);assert.equal(r.staffItems[0].urgent,true);assert.equal(r.drafts.length,0);
});
test('stable IDs plus caller processed IDs prevent replay',()=>{
  assert.deepEqual(plan('CANCEL'),plan('CANCEL'));
  const r=plan('CANCEL',{processedIds:['reply']});assert.equal(r.duplicate,true);assert.equal(r.stateChanges.length+r.drafts.length+r.staffItems.length,0);
});
test('all local records require human approval and staff urgency sorts stably',()=>{
  for(const route of ['CONFIRM','CANCEL','STOP','RESCHEDULE','HUMAN']) {const r=plan(route);for(const x of [...r.stateChanges,...r.drafts,...r.staffItems]) assert.equal(x.requires_approval,true);}
  assert.deepEqual(orderStaff([{id:'a',urgent:false},{id:'b',urgent:true},{id:'c',urgent:true},{id:'d',urgent:false}]).map(x=>x.id),['b','c','a','d']);
});
