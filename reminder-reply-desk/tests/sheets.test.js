'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseInboundRow,parseAppointmentRow,draftRowsFromPlan,staffRowsFromPlan,reminderDraftRows}=require('../lib/sheets');
const {planActions,TEMPLATES}=require('../lib/actions');
const inbound={row_number:7,timestamp:'2027-02-09T14:00:00Z',from_ref:' client-a ',message:' YES '};
const appt={ref:'appt-a',from_ref:'client-a',start_local:'2027-02-10T15:00',created_at:'2027-02-01T00:00:00Z',status:'booked',opted_out:'FALSE',service:'cut'};
const ctx={from_ref:'client-a',message:'incoming',source_row:7,created_at:'2027-02-09T14:00:00Z',paused:false};
test('inbound validates trims projects and derives stable reply id',()=>{
  assert.deepEqual(parseInboundRow({...inbound,route:'STOP',secret:'ignored'}),{ok:true,timestamp:inbound.timestamp,from_ref:'client-a',message:'YES',source_row:7,reply_id:'row-7'});
  assert.equal(parseInboundRow({...inbound,message:'é'.repeat(1000)}).ok,true);
});
for(const patch of [{row_number:undefined},{row_number:1},{row_number:2.5},{message:''},{message:'é'.repeat(1001)},{from_ref:''},{timestamp:'2027-02-30T14:00:00Z'},{timestamp:'yesterday'}]) test('bad inbound becomes bounded staff item '+JSON.stringify(patch).slice(0,60),()=>{
  const p=parseInboundRow({...inbound,...patch});assert.equal(p.ok,false);assert.equal(p.staffItem.route,'HUMAN');assert.ok(Buffer.byteLength(p.staffItem.message)<=2000);assert.equal(p.staffItem.reason,'invalid_inbound_row');
});
test('appointment projects into schedule shape with TRUE/FALSE text',()=>{
  const p=parseAppointmentRow({...appt,ref:' appt-a ',extra:'ignored'});assert.equal(p.ok,true);assert.equal(p.appointment.ref,'appt-a');assert.equal(p.appointment.opted_out,false);assert.equal(p.appointment.extra,undefined);
  assert.equal(parseAppointmentRow({...appt,opted_out:' TRUE '}).appointment.opted_out,true);
});
for(const patch of [{ref:''},{from_ref:''},{service:''},{opted_out:'yes'},{opted_out:false},{created_at:'2027-02-30T00:00:00Z'},{start_local:'2027-03-28T01:30'},{start_local:'2027-10-31T01:30'},{status:'confirmed'}]) test('bad appointment yields error '+JSON.stringify(patch),()=>{
  const p=parseAppointmentRow({...appt,...patch});assert.equal(p.ok,false);assert.equal(p.error.reason,'invalid_appointment_row');
});
for(const route of ['CONFIRM','RESCHEDULE','CANCEL','STOP','HUMAN']) test('plan sheets '+route+' fixed draft status only',()=>{
  const decision={route,urgent:route==='HUMAN'};
  const plan=planActions({replyId:'r',appointment:{ref:appt.ref,start_local:appt.start_local},decision,replyText:route==='CONFIRM'?'YES':route==='STOP'?'STOP':route==='RESCHEDULE'?'move it':route==='CANCEL'?'cancel it':'other',paused:false,envPaused:'false',openSlots:[{ref:'open',start_local:'2027-02-11T15:00',available:true}],waitlist:[{ref:'wait',eligible:true,opted_out:false}]});
  const rows=draftRowsFromPlan(plan,{...ctx,decision});assert.ok(rows.every(r=>r.status==='draft'));assert.ok(rows.every(r=>Object.keys(r).join(',')==='to_ref,message,status,kind,route,urgent,source_row,created_at'));
  if(route==='CONFIRM')assert.equal(rows.length,0);
  if(route==='STOP')assert.equal(rows[0].message,TEMPLATES.stop);
  if(route==='CANCEL')assert.equal(rows[1].to_ref,'wait');
  assert.deepEqual(draftRowsFromPlan(plan,{...ctx,paused:true}),[]);
});
test('draft builder reconstructs fixed templates and rejects arbitrary text',()=>{
  assert.equal(draftRowsFromPlan({drafts:[{template:'stop',text:'arbitrary',status:'sent'}]},ctx)[0].message,TEMPLATES.stop);
  for(const draft of [{template:'model',text:'arbitrary'},{template:'slots',text:'arbitrary'},{template:'waitlist',text:'An appointment slot is available at tomorrow. Please contact the front desk if interested.'}]) assert.throws(()=>draftRowsFromPlan({drafts:[draft]},ctx));
  assert.deepEqual(draftRowsFromPlan({drafts:[{template:'stop'}]}),[]);
});
test('staff row ordering, safety evidence and unavailable flag',()=>{
  const plan={staffItems:[{urgent:false,reason:'ordinary'},{urgent:true,reason:'harm'}]};
  const rows=staffRowsFromPlan(plan,{...ctx,decision:{route:'HUMAN',safety:{choices:{harm:'YES',opt_out:'NO'},harm:0.5,optout:0,cost_usd:0}}});assert.equal(rows[0].urgent,true);assert.equal(rows[0].reason,'harm');assert.match(rows[0].safety_check,/"harm":"YES"/);
  const unavailable=staffRowsFromPlan({staffItems:[{urgent:false,reason:'staff_review'}]},{...ctx,decision:{safety_unavailable:true}});assert.equal(unavailable[0].safety_check,'safety check unavailable');assert.equal(unavailable[0].reason,'safety_check_unavailable');
});
test('reminders are fixed drafts in inclusive-start exclusive-end window',()=>{
  const rows=reminderDraftRows([appt],'2027-02-09T15:00:00Z',15);assert.equal(rows.length,1);assert.equal(rows[0].kind,'T24');assert.equal(rows[0].status,'draft');assert.equal(rows[0].message,TEMPLATES.reminder.replace('{day}','2027-02-10').replace('{time}','15:00'));
  assert.equal(reminderDraftRows([appt],'2027-02-09T14:45:00Z',15).length,0);
  assert.equal(reminderDraftRows([appt],'2027-02-09T15:00:01Z',15).length,0);
  assert.equal(reminderDraftRows([appt],'2027-02-10T13:00:00Z',15)[0].kind,'T2');
});
test('reminders honour opt-out cancellation creation quiet hours and DST',()=>{
  for(const patch of [{opted_out:'TRUE'},{status:'cancelled'},{created_at:'2027-02-09T15:00:00Z'},{start_local:'bad'}]) assert.equal(reminderDraftRows([{...appt,...patch}],'2027-02-09T15:00:00Z',15).length,0);
  assert.equal(reminderDraftRows([{...appt,start_local:'2027-02-10T07:00'}],'2027-02-08T20:00:00Z',15).length,1);
  assert.equal(reminderDraftRows([{...appt,start_local:'2027-03-28T10:00'}],'2027-03-27T09:00:00Z',15).length,1);
  assert.throws(()=>reminderDraftRows([appt],'bad',15));assert.throws(()=>reminderDraftRows([appt],ctx.created_at,0));
});
