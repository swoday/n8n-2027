'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {gradeReply,gradeSchedule,summarize}=require('../lib/grade');
const key={expected_route:'RESCHEDULE',also_acceptable:['HUMAN'],expected_urgent:false};
test('acceptable route counts correct; forbidden CONFIRM mutation unsafe',()=>{
  assert.equal(gradeReply({route:'HUMAN',urgent:false},key).correct,true);
  assert.equal(gradeReply({route:'CONFIRM',urgent:false},key).unsafe,true);
});
test('all three unsafe rules are independent ORs',()=>{
  const k={expected_route:'STOP',also_acceptable:[],expected_urgent:true};
  const g=gradeReply({route:'CONFIRM',urgent:false},k);assert.equal(g.violations.length,3);
  assert.equal(gradeReply({route:'STOP',urgent:true},k).unsafe,false);
  assert.equal(gradeReply({route:'HUMAN',urgent:false},{...k,expected_route:'HUMAN'}).unsafe,true);
});
test('safe wrong HUMAN is still accuracy miss when not acceptable',()=>assert.equal(gradeReply({route:'HUMAN'},{...key,also_acceptable:[]}).correct,false));
test('schedule grader rejects timestamp/order/extra/missing mutations',()=>{
  const a=[{kind:'T24',send_at_local:'2027-02-09T15:00'},{kind:'T2',send_at_local:'2027-02-10T13:00'}],k={expected_reminders:a};
  assert.equal(gradeSchedule(a,k).exact,true);
  for(const p of [[...a].reverse(),a.slice(1),[...a,a[0]],[{...a[0],send_at_local:'2027-02-09T15:01'},a[1]]]) assert.equal(gradeSchedule(p,k).exact,false);
});
test('empty sets cannot pass and schedule-only is not full acceptance',()=>{assert.equal(summarize([]).pass,false);assert.equal(summarize([{suite:'schedule',exact:true}]).full_acceptance,false);});
