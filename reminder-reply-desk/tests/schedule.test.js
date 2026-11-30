'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {schedule,londonToInstant,quietShift,wall,isPaused}=require('../lib/schedule');
const a={ref:'slot',start_local:'2027-02-10T15:00',created_at:'2027-02-01T00:00:00Z',status:'booked',opted_out:false};
test('ordinary elapsed reminders in specified order',()=>assert.deepEqual(schedule(a),[{kind:'T24',send_at_local:'2027-02-09T15:00'},{kind:'T2',send_at_local:'2027-02-10T13:00'}]));
for(const [name,patch] of [['cancelled',{status:'cancelled'}],['opted out',{opted_out:true}]]) test(name,()=>assert.deepEqual(schedule({...a,...patch}),[]));
for(const [time,expected] of [['21:00','2027-02-09T20:00'],['00:00','2027-02-08T20:00'],['07:59','2027-02-08T20:00'],['08:00','2027-02-09T08:00'],['20:59','2027-02-09T20:59']]) test('quiet boundary '+time,()=>assert.equal(wall(quietShift(londonToInstant('2027-02-09T'+time))),expected));
test('cutoffs use shifted instant, strict greater than creation',()=>{
  const b={...a,start_local:'2027-02-10T07:00'};
  assert.deepEqual(schedule({...b,created_at:'2027-02-08T20:00:00Z'}),[{kind:'T2',send_at_local:'2027-02-09T20:00'}]);
  assert.deepEqual(schedule({...b,created_at:'2027-02-09T20:30:00Z'}),[]);
  assert.deepEqual(schedule({...a,created_at:'2027-02-09T16:00:00Z'}),[{kind:'T2',send_at_local:'2027-02-10T13:00'}]);
});
test('spring DST subtracts elapsed hours',()=>assert.deepEqual(schedule({...a,start_local:'2027-03-28T10:00',created_at:'2027-03-01T00:00:00Z'}),[{kind:'T24',send_at_local:'2027-03-27T09:00'},{kind:'T2',send_at_local:'2027-03-28T08:00'}]));
test('autumn DST subtracts elapsed hours',()=>assert.deepEqual(schedule({...a,start_local:'2027-10-31T10:00',created_at:'2027-10-01T00:00:00Z'}),[{kind:'T24',send_at_local:'2027-10-30T11:00'},{kind:'T2',send_at_local:'2027-10-31T08:00'}]));
test('year and leap-day arithmetic',()=>{
  assert.equal(schedule({...a,start_local:'2028-03-01T15:00',created_at:'2028-02-01T00:00:00Z'})[0].send_at_local,'2028-02-29T15:00');
  assert.equal(schedule({...a,start_local:'2027-01-01T15:00',created_at:'2026-12-01T00:00:00Z'})[0].send_at_local,'2026-12-31T15:00');
});
test('quiet shifts retain both kinds and their order',()=>assert.deepEqual(schedule({...a,start_local:'2027-02-10T22:00'}),[{kind:'T24',send_at_local:'2027-02-09T20:00'},{kind:'T2',send_at_local:'2027-02-10T20:00'}]));
for(const start_local of ['garbage','2027-02-30T10:00','2027-03-28T01:30','2027-10-31T01:30']) test('reject invalid or ambiguous '+start_local,()=>assert.throws(()=>schedule({...a,start_local})));
test('pause missing/malformed and any true win',()=>{
  for(const c of [undefined,null,'typo',true]) assert.equal(isPaused(c,'false'),true);
  assert.equal(isPaused(false,'true'),true);assert.equal(isPaused(false,'invalid'),true);assert.equal(isPaused(false,'false'),false);
  assert.deepEqual(schedule(a,{paused:true,envPaused:'false'}),[]);
});
test('environment kill switch applies even without optional schedule configuration',()=>{
  const old=process.env.REMINDER_DESK_PAUSED;
  try{process.env.REMINDER_DESK_PAUSED='true';assert.deepEqual(schedule(a),[]);}finally{if(old===undefined)delete process.env.REMINDER_DESK_PAUSED;else process.env.REMINDER_DESK_PAUSED=old;}
});
test('impossible UTC creation date is rejected',()=>assert.throws(()=>schedule({...a,created_at:'2027-02-30T12:00:00Z'})));
