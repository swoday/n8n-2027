'use strict';
const { test }=require('node:test'),assert=require('node:assert/strict'),{clean,signoff,bank,set}=require('./helpers'),E=require('../lib/engine'),N=require('../lib/normalise');
const reasons=x=>E.run(x,{gateEnabled:true}).reasons;
function at(period,decision,payDate,prepared) {
  const x=clean();x.row.pay_period=period;x.row.pay_date=payDate;x.decision_at=decision;x.row.prepared_at=prepared||period+'-01T00:00:00Z';
  x.prior_pay.pay_period=N.previousPeriod(period);for(const name of ['timesheet','punch_summary','payroll_system'])x[name].pay_period=period;x.signoffs.final=signoff(x);return x;
}
test('prior month rolls over at year end and January 2000 permits 1999-12',()=>{
  for(const [month,previous]of [['2026-01','2025-12'],['2000-01','1999-12'],['2099-12','2099-11']]){const x=at(month,month+'-15T12:00:00Z',month+'-31');assert.equal(x.prior_pay.pay_period,previous);assert.deepEqual(reasons(x),[]);x.prior_pay.pay_period=month;assert.deepEqual(reasons(x),['SOURCE_MISMATCH']);}
  const x=at('2026-12','2027-01-01T00:00:00Z','2026-12-31');assert.deepEqual(reasons(x),['PAY_DATE_BEFORE_DECISION']);
});
test('strict Gregorian date and period syntax, leap years and range boundaries',()=>{
  for(const value of ['1999-12-31','2100-01-01','2026-00-01','2026-13-01','2026-01-00','2026-01-32','2026-04-31','2026-02-29','2026-02-30','2024-02-30','2026-1-01','2026-01-1',' 2026-01-01','2026-01-01 '])assert.equal(N.date(value),null,value);
  for(const value of ['2000-01-01','2000-02-29','2024-02-29','2026-02-28','2099-12-31'])assert.equal(N.date(value),value);
  for(const value of ['1999-12','2100-01','2026-00','2026-13','2026-1',' 2026-01','2026-01 '])assert.equal(N.period(value),null,value);
  assert.equal(N.period('1999-12',true),'1999-12');assert.equal(N.period('1999-11',true),null);
});
test('pay month first and last inclusive and adjacent valid calendar days',()=>{
  for(const [value,expected]of [['2026-04-01',[]],['2026-04-30',[]],['2026-03-31',['PAY_DATE_BEFORE_DECISION','PAY_DATE_OUTSIDE_PERIOD']],['2026-05-01',['PAY_DATE_OUTSIDE_PERIOD']]]){
    const x=at('2026-04','2026-04-01T00:00:00Z',value,'2026-03-31T09:00:00Z');assert.deepEqual(reasons(x),expected);
  }
});
test('strict timestamp boundaries, one step each side and impossible dates',()=>{
  for(const value of ['1999-12-31T23:59:59Z','2100-01-01T00:00:00Z','2026-02-29T00:00:00Z','2026-04-31T00:00:00Z','2026-01-01T24:00:00Z','2026-01-01T00:60:00Z','2026-01-01T00:00:60Z','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00+00:00','2026-01-01T00:00:00z','2026-01-01 00:00:00Z','2026-01-01T00:00Z',' 2026-01-01T00:00:00Z','2026-01-01T00:00:00Z '])assert.equal(N.timestamp(value),null,value);
  for(const value of ['2000-01-01T00:00:00Z','2099-12-31T23:59:59Z','2000-02-29T23:59:59Z','2024-02-29T00:00:00Z'])assert.equal(N.timestamp(value),Date.parse(value));
});
test('preparation inclusive, signoff strictly after prepared and inclusive decision, seconds each side for each object',()=>{
  for(const target of ['signoffs.final','signoffs.overtime','bank_change.verifiers.0','bank_change.verifiers.1'])for(const [time,expected]of [
    ['2026-01-19T08:59:59Z',['SIGNOFF_NOT_AFTER_PREPARED']],['2026-01-19T09:00:00Z',['SIGNOFF_NOT_AFTER_PREPARED']],['2026-01-19T09:00:01Z',[]],['2026-01-20T11:59:59Z',[]],['2026-01-20T12:00:00Z',[]],['2026-01-20T12:00:01Z',['SIGNOFF_AFTER_DECISION']]
  ]){const x=bank(clean());x.signoffs.overtime=signoff(x);set(x,target+'.signed_at',time);assert.deepEqual(reasons(x),expected);}
  for(const [prepared,expected]of [['2026-01-20T11:59:59Z',[]],['2026-01-20T12:00:00Z',['SIGNOFF_NOT_AFTER_PREPARED']],['2026-01-20T12:00:01Z',['PREPARED_AFTER_DECISION','SIGNOFF_NOT_AFTER_PREPARED']]]){const x=clean();x.row.prepared_at=prepared;assert.deepEqual(reasons(x),expected);}
  const x=bank(clean());x.signoffs.overtime=signoff(x);x.row.prepared_at='2026-01-21T00:00:00Z';for(const s of [x.signoffs.final,x.signoffs.overtime,...x.bank_change.verifiers])s.signed_at='2026-01-20T12:00:01Z';assert.deepEqual(reasons(x),['PREPARED_AFTER_DECISION','SIGNOFF_AFTER_DECISION','SIGNOFF_NOT_AFTER_PREPARED']);
});
test('London midnight winter/summer plus BST transitions explicitly, in portable date conversion',()=>{
  const samples=[
    ['2026-12-20T23:59:59Z','2026-12-20'],['2026-12-21T00:00:00Z','2026-12-21'],
    ['2026-06-20T22:59:59Z','2026-06-20'],['2026-06-20T23:00:00Z','2026-06-21'],
    ['2026-03-29T00:59:59Z','2026-03-29'],['2026-03-29T01:00:00Z','2026-03-29'],['2026-03-29T22:59:59Z','2026-03-29'],['2026-03-29T23:00:00Z','2026-03-30'],
    ['2026-10-25T00:59:59Z','2026-10-25'],['2026-10-25T01:00:00Z','2026-10-25'],['2026-10-25T23:59:59Z','2026-10-25'],['2026-10-26T00:00:00Z','2026-10-26']
  ];
  for(const [timestamp,date]of samples){assert.equal(N.londonDate(N.timestamp(timestamp)),date);const x=at(date.slice(0,7),timestamp,date,date.slice(0,7)+'-01T00:00:00Z');assert.deepEqual(reasons(x),[]);const prior=new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);x.row.pay_date=prior;assert.deepEqual(reasons(x),['PAY_DATE_BEFORE_DECISION']);}
});
test('only ACTIVE APPROVED VERIFIED and actor IDs trim; enum spacing/case never grants other exemptions',()=>{
  const base=bank(clean());base.signoffs.overtime=signoff(base);
  for(const [path,value]of [['employee_register.status',' ACTIVE '],['signoffs.final.status',' APPROVED '],['signoffs.overtime.status','\tAPPROVED\n'],['bank_change.verifiers.0.status',' APPROVED '],['bank_change.verification_status',' VERIFIED '],['row.preparer_id',' preparer '],['row.employee_id',' worker_0 ']]){const x=JSON.parse(JSON.stringify(base));set(x,path,value);assert.deepEqual(reasons(x),[]);}
  for(const [path,value,code]of [['channel',' SPREADSHEET_IMPORT ','CHANNEL_INVALID'],['row.line_type',' REGULAR ','LINE_TYPE_INVALID'],['row.currency',' GBP ','CURRENCY_INVALID'],['employee_register.status',' INACTIVE ','REGISTER_STATUS_INVALID'],['employee_register.status','active','REGISTER_STATUS_INVALID'],['employee_register.employment_type',' SALARIED ','EMPLOYMENT_TYPE_INVALID'],['row.line_id',' SMOKE_LINE_0 ','LINE_ID_INVALID'],['bank_change.verifiers.0.reference',' REF_0 ','BANK_REFERENCE_INVALID'],['signoffs.final.status','approved','FINAL_NOT_APPROVED'],['bank_change.verification_status','verified','BANK_NOT_VERIFIED']]){const x=JSON.parse(JSON.stringify(base));set(x,path,value);assert.deepEqual(reasons(x),[code]);}
});
