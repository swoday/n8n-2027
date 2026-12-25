'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { clean, clone, set, signoff, bank, iban } = require('./helpers'), E = require('../lib/engine'), N = require('../lib/normalise');
const run = x => E.run(x,{gateEnabled:true,runRef:'BOUNDARY'}), reasons = x => run(x).reasons;
const sorted = xs => [...new Set(xs)].sort();
// Explicit independent leaf contract; includes present overtime, verifier, and seen-key leaves.
const leafRules = {
  channel:['CHANNEL_INVALID','enum'],decision_at:['DECISION_AT_INVALID','time'],
  'row.line_id':['LINE_ID_INVALID','token'],'row.employee_id':['EMPLOYEE_ID_INVALID','actor'],'row.pay_period':['PAY_PERIOD_INVALID','period'],'row.pay_date':['PAY_DATE_INVALID','date'],
  'row.line_type':['LINE_TYPE_INVALID','enum'],'row.currency':['CURRENCY_INVALID','enum'],'row.gross_minor':['CURRENT_GROSS_INVALID','int'],'row.row_version':['ROW_VERSION_INVALID','version'],
  'row.preparer_id':['PREPARER_ID_INVALID','actor'],'row.prepared_at':['PREPARED_AT_INVALID','time'],'row.notes':['TEXT_FIELD_INVALID','text'],'row.payslip_message':['TEXT_FIELD_INVALID','text'],
  'employee_register.employee_id':['REGISTER_ID_INVALID','actor'],'employee_register.status':['REGISTER_STATUS_INVALID','enum'],'employee_register.employment_type':['EMPLOYMENT_TYPE_INVALID','enum'],'employee_register.starter':['STARTER_INVALID','bool'],
  'prior_pay.employee_id':['SOURCE_ID_INVALID','actor'],'prior_pay.pay_period':['SOURCE_PERIOD_INVALID','period'],'prior_pay.gross_minor':['PRIOR_GROSS_INVALID','prior'],
  'timesheet.employee_id':['SOURCE_ID_INVALID','actor'],'timesheet.pay_period':['SOURCE_PERIOD_INVALID','period'],'timesheet.present':['TIMESHEET_PRESENT_INVALID','bool'],'timesheet.regular_minutes':['REGULAR_MINUTES_INVALID','int'],'timesheet.overtime_minutes':['OVERTIME_MINUTES_INVALID','int'],
  'punch_summary.employee_id':['SOURCE_ID_INVALID','actor'],'punch_summary.pay_period':['SOURCE_PERIOD_INVALID','period'],'punch_summary.missing_count':['PUNCH_COUNT_INVALID','int'],
  'bank_change.employee_id':['SOURCE_ID_INVALID','actor'],'bank_change.changed':['BANK_CHANGED_INVALID','bool'],'bank_change.verification_status':['BANK_NOT_VERIFIED','enum'],'bank_change.iban':['IBAN_FORMAT_INVALID','iban'],
  'overtime_policy.cap_minutes':['OVERTIME_CAP_INVALID','int'],'payroll_system.employee_id':['SOURCE_ID_INVALID','actor'],'payroll_system.pay_period':['SOURCE_PERIOD_INVALID','period'],'payroll_system.tax_code_valid':['TAX_CODE_NOT_VALID','boolTrue'],
  'seen_lines.line_ids.0':['SEEN_REGISTER_INVALID','token'],'seen_lines.keys.0.employee_id':['SOURCE_ID_INVALID','actor'],'seen_lines.keys.0.pay_period':['SOURCE_PERIOD_INVALID','period'],'seen_lines.keys.0.line_type':['SEEN_REGISTER_INVALID','enum']
};
for (const path of ['signoffs.final','signoffs.overtime','bank_change.verifiers.0','bank_change.verifiers.1']) for (const [key,rule] of Object.entries({actor_id:['SIGNOFF_ID_INVALID','actor'],status:[path.startsWith('bank')?'BANK_SIGNOFF_NOT_APPROVED':path.endsWith('final')?'FINAL_NOT_APPROVED':'OT_NOT_APPROVED','enum'],signed_at:['SIGNOFF_TIME_INVALID','time'],line_id:['SIGNOFF_LINE_INVALID','token'],row_version:['SIGNOFF_VERSION_INVALID','version']})) leafRules[path+'.'+key] = rule;
for (const i of [0,1]) leafRules['bank_change.verifiers.'+i+'.reference'] = ['BANK_REFERENCE_INVALID','token'];
function full() { const x=bank(clean()); x.signoffs.overtime=signoff(x); x.seen_lines.line_ids=['OTHER_LINE']; x.seen_lines.keys=[{employee_id:'OTHER_WORKER',pay_period:'2024-01',line_type:'BONUS'}]; return x; }
function invalids(kind) {
  const values=[undefined,null,'',{},[],true,false,0,1,-1,1.5,Number.MAX_SAFE_INTEGER+1,'none','true','wrong','  ',NaN,Infinity];
  if (kind==='text') return [undefined,{},[],true,false,0,1,-1,1.5];
  if (kind==='int'||kind==='prior') return values.filter(v => !(typeof v==='number'&&Number.isSafeInteger(v)&&v>=0) && !(kind==='prior'&&v===null));
  if (kind==='version') return values.filter(v => !(typeof v==='number'&&Number.isSafeInteger(v)&&v>=1));
  if (kind==='bool') return values.filter(v => typeof v!=='boolean');
  if (kind==='boolTrue') return values.filter(v => v!==true);
  if (kind==='token') return values.filter(v => typeof v!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(v));
  if (kind==='actor') return values.filter(v => typeof v!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(v.trim()));
  if (kind==='iban') return values.filter(v=>v!==null);
  return values;
}
for (const [path,[code,kind]] of Object.entries(leafRules)) for (const [i,value] of invalids(kind).entries()) test('leaf invalid matrix '+path+' #'+i,()=>{ const x=full(); set(x,path,value); const d=run(x); assert.equal(d.status,'HOLD_PAYROLL_REVIEW'); assert.deepEqual(d.reasons,[code]); assert.ok(d.card); });
test('leaf matrix covers every declared schema leaf',()=>{
  const S=require('../SCHEMA.json'), paths=[];
  function walk(s,p='') { if(s.$ref)s=S.$defs[s.$ref.slice(8)]; if(s.oneOf)s=s.oneOf[0].$ref?S.$defs[s.oneOf[0].$ref.slice(8)]:s.oneOf[0]; if(s.type==='object')for(const [k,v]of Object.entries(s.properties))walk(v,p?p+'.'+k:k); else if(s.type==='array')walk(s.items,p+'.0'); else paths.push(p); }
  walk(S.$defs.Envelope); for(const p of paths)assert.ok(Object.prototype.hasOwnProperty.call(leafRules,p),p);
});
const containers={row:'ROW_MISSING',employee_register:'EMPLOYEE_REGISTER_MISSING',prior_pay:'PRIOR_PAY_MISSING',timesheet:'TIMESHEET_MISSING',punch_summary:'PUNCH_SUMMARY_MISSING',bank_change:'BANK_CHANGE_MISSING',overtime_policy:'OVERTIME_POLICY_MISSING',payroll_system:'PAYROLL_SYSTEM_MISSING',signoffs:'SIGNOFFS_MISSING',seen_lines:'SEEN_LINES_MISSING','signoffs.final':'FINAL_SIGNOFF_MISSING','signoffs.overtime':'OT_SIGNOFF_INVALID','bank_change.verifiers.0':'BANK_VERIFIERS_INVALID','seen_lines.keys.0':'SEEN_REGISTER_INVALID'};
for(const [path,code]of Object.entries(containers))for(const [i,value]of [undefined,null,'',[],0,1,true,false,'none','wrong'].entries())test('container invalid or missing '+path+' #'+i,()=>{ const x=full(); if(path==='bank_change.verifiers.0'&&value===undefined)x.bank_change.verifiers[0]=null;else set(x,path,value); if(path==='signoffs.overtime'&&value===null){assert.deepEqual(reasons(x),[]);return;} assert.deepEqual(reasons(x),[code]); });
test('empty record containers emit every missing leaf and skip dependent comparisons',()=>{
  const source=['SOURCE_ID_INVALID','SOURCE_PERIOD_INVALID'],sign=['SIGNOFF_ID_INVALID','SIGNOFF_LINE_INVALID','SIGNOFF_TIME_INVALID','SIGNOFF_VERSION_INVALID'];
  const expected={
    row:['CURRENT_GROSS_INVALID','CURRENCY_INVALID','EMPLOYEE_ID_INVALID','LINE_ID_INVALID','LINE_TYPE_INVALID','PAY_DATE_INVALID','PAY_PERIOD_INVALID','PREPARED_AT_INVALID','PREPARER_ID_INVALID','ROW_VERSION_INVALID','TEXT_FIELD_INVALID'],
    employee_register:['EMPLOYMENT_TYPE_INVALID','REGISTER_ID_INVALID','REGISTER_STATUS_INVALID','STARTER_INVALID'],prior_pay:[...source,'PRIOR_GROSS_INVALID'],
    timesheet:[...source,'OVERTIME_MINUTES_INVALID','REGULAR_MINUTES_INVALID','TIMESHEET_PRESENT_INVALID'],punch_summary:[...source,'PUNCH_COUNT_INVALID'],
    bank_change:['BANK_CHANGED_INVALID','BANK_VERIFIERS_INVALID','IBAN_FORMAT_INVALID','SOURCE_ID_INVALID'],overtime_policy:['OVERTIME_CAP_INVALID'],payroll_system:[...source,'TAX_CODE_NOT_VALID'],
    signoffs:['FINAL_SIGNOFF_MISSING','OT_SIGNOFF_INVALID'],seen_lines:['SEEN_REGISTER_INVALID'],'signoffs.final':[...sign,'FINAL_NOT_APPROVED'],'signoffs.overtime':[...sign,'OT_NOT_APPROVED'],
    'bank_change.verifiers.0':[...sign,'BANK_REFERENCE_INVALID','BANK_SIGNOFF_NOT_APPROVED'],'seen_lines.keys.0':[...source,'SEEN_REGISTER_INVALID']
  };
  for(const [path,codes]of Object.entries(expected)){const x=full();set(x,path,{});assert.deepEqual(reasons(x),codes.sort(),path);}
  assert.deepEqual(reasons({}),['CHANNEL_INVALID','DECISION_AT_INVALID',...Object.entries(containers).filter(([k])=>!k.includes('.')).map(([,v])=>v)].sort());
});
for(const path of ['bank_change.verifiers','seen_lines.line_ids','seen_lines.keys'])for(const [i,value]of [undefined,null,'',{},0,1,true,false,'none','wrong'].entries())test('array container invalid '+path+' #'+i,()=>{const x=full();set(x,path,value);assert.deepEqual(reasons(x),[path.startsWith('bank')?'BANK_VERIFIERS_INVALID':'SEEN_REGISTER_INVALID']);});
for(const [i,value]of [null,undefined,[],0,1,true,false].entries())test('root unavailable '+i,()=>assert.deepEqual(reasons(value),['INPUT_NOT_OBJECT']));
test('15 percent exact minor unit boundaries both ways, starter and large safe integers',()=>{
  for(const prior of [10000,7800000000000000])for(const [offset,held]of [[-1,true],[0,false],[1,false]])for(const direction of [-1,1]){
    const x=clean(),old=BigInt(prior),boundary=direction===1?old*115n/100n:old*85n/100n;
    x.prior_pay.gross_minor=prior; x.row.gross_minor=Number(boundary-BigInt(direction*offset));assert.deepEqual(reasons(x),held?['GROSS_VARIANCE']:[]);
  }
  for(const starter of [true,false,null,undefined,'true'])for(const prior of [null,0,10000,undefined,'0']){const x=clean();set(x,'employee_register.starter',starter);set(x,'prior_pay.gross_minor',prior);x.row.gross_minor=0;const expected=[];if(typeof starter!=='boolean')expected.push('STARTER_INVALID');if(prior===undefined||prior==='0')expected.push('PRIOR_GROSS_INVALID');else if(starter===false&&(prior===null||prior===0))expected.push('PRIOR_REQUIRED');if(prior===10000)expected.push('GROSS_VARIANCE');assert.deepEqual(reasons(x),expected.sort());}
  for(const path of ['row.currency','row.gross_minor']){const x=clean();set(x,path,null);x.prior_pay.gross_minor=null;assert.deepEqual(reasons(x),[path.endsWith('currency')?'CURRENCY_INVALID':'CURRENT_GROSS_INVALID','PRIOR_REQUIRED'].sort());}
});
test('cap minus one, cap and plus one with all overtime signoff shapes',()=>{
  for(const cap of [0,120])for(const count of [Math.max(0,cap-1),cap,cap+1])for(const shape of ['null','missing','primitive','unapproved','valid']){
    const x=clean();x.overtime_policy.cap_minutes=cap;x.timesheet.overtime_minutes=count;
    if(shape==='missing')delete x.signoffs.overtime;else if(shape==='primitive')x.signoffs.overtime=false;else if(shape==='unapproved'||shape==='valid'){x.signoffs.overtime=signoff(x);if(shape==='unapproved')x.signoffs.overtime.status='pending';}
    const expected=[];if(['missing','primitive'].includes(shape))expected.push('OT_SIGNOFF_INVALID');if(count>cap&&['null','missing','primitive'].includes(shape))expected.push('OVERTIME_SIGNOFF_REQUIRED');if(shape==='unapproved')expected.push('OT_NOT_APPROVED');assert.deepEqual(reasons(x),expected.sort());
  }
});
test('hourly salaried unknown and missing-register punch and presence matrix',()=>{
  for(const type of ['HOURLY','SALARIED','salaried','missing'])for(const count of [null,0,1,undefined,'0'])for(const present of [false,true,null]){
    const x=clean();if(type==='missing')delete x.employee_register;else x.employee_register.employment_type=type;set(x,'punch_summary.missing_count',count);x.timesheet.present=present;
    const expected=[];if(type==='missing')expected.push('EMPLOYEE_REGISTER_MISSING');if(type==='salaried')expected.push('EMPLOYMENT_TYPE_INVALID');if(present===null)expected.push('TIMESHEET_PRESENT_INVALID');if(present===false&&type!=='SALARIED')expected.push('TIMESHEET_MISSING');if(count===undefined||count==='0'||count===null&&type!=='SALARIED')expected.push('PUNCH_COUNT_INVALID');if(count===1&&type!=='SALARIED')expected.push('MISSING_PUNCHES');assert.deepEqual(reasons(x),expected.sort());
  }
});
test('every participating role pair and self comparison, case, ASCII spacing and lookalikes',()=>{
  const paths=['row.preparer_id','signoffs.final.actor_id','signoffs.overtime.actor_id','bank_change.verifiers.0.actor_id','bank_change.verifiers.1.actor_id'];
  for(let i=0;i<paths.length;i++)for(let j=i+1;j<paths.length;j++)for(const variant of ['SAME','same',' same ','\tSaMe\r\n']){const x=full();set(x,paths[i],'SAME');set(x,paths[j],variant);assert.deepEqual(reasons(x),['ROLE_COLLISION']);}
  for(const p of paths)for(const variant of ['WORKER_0','worker_0',' worker_0 ']){const x=full();set(x,p,variant);assert.deepEqual(reasons(x),['SELF_APPROVAL']);}
  for(const p of paths)for(const variant of ['ＳＡＭＥ','SАME','SAM\u200bE','SAME\u00a0']){const x=full();set(x,p,variant);assert.deepEqual(reasons(x),[p==='row.preparer_id'?'PREPARER_ID_INVALID':'SIGNOFF_ID_INVALID']);}
  const x=full();for(const p of paths)set(x,p,x.row.employee_id);assert.deepEqual(reasons(x),['ROLE_COLLISION','SELF_APPROVAL']);
});
test('each IBAN stage alone for every country, ASCII spaces and rejected other spaces',()=>{
  for(const [country,length]of Object.entries(require('../config/gate.json').ibanCountryLengths)){
    const valid=iban(country,length);const variants=[[valid,[]],[valid.match(/.{1,4}/g).join(' '),[]],[valid.toLowerCase(),['IBAN_FORMAT_INVALID']],['ZZ'+valid.slice(2),['IBAN_COUNTRY_UNSUPPORTED']],[valid+'0',['IBAN_LENGTH_INVALID']],[country+'00'+valid.slice(4),['IBAN_CHECKSUM_INVALID']],[valid+'\t',['IBAN_FORMAT_INVALID']],[valid+'\u00a0',['IBAN_FORMAT_INVALID']],[valid+'-', ['IBAN_FORMAT_INVALID']]];
    for(const [value,expected]of variants){const x=bank(clean(),country);x.bank_change.iban=value;assert.deepEqual(reasons(x),expected);}
  }
});
test('seen register malformed entries skip only the bad entries; both duplicates and isolation',()=>{
  const x=clean();x.seen_lines.line_ids=[false,x.row.line_id];x.seen_lines.keys=[null,{employee_id:null,pay_period:'bad',line_type:'OTHER'},{employee_id:x.row.employee_id.toLowerCase(),pay_period:x.row.pay_period,line_type:x.row.line_type}];
  const expected=['DUPLICATE_LINE_ID','DUPLICATE_PAY_LINE','SEEN_REGISTER_INVALID','SOURCE_ID_INVALID','SOURCE_PERIOD_INVALID'];const before=JSON.stringify(x);assert.deepEqual(reasons(x),expected);assert.deepEqual(reasons(x),expected);assert.equal(JSON.stringify(x),before);x.seen_lines.keys.reverse();assert.deepEqual(reasons(x),expected);assert.deepEqual(reasons(clean()),[]);
});
test('each unavailable object skips dependent leaves and independent failures accumulate',()=>{
  const x=clean();delete x.prior_pay;delete x.bank_change;delete x.signoffs;x.row.notes='held';x.payroll_system.tax_code_valid=false;
  assert.deepEqual(E.run(x,{gateEnabled:false}).reasons,['BANK_CHANGE_MISSING','FREE_TEXT_PRESENT','KILL_SWITCH','PRIOR_PAY_MISSING','SIGNOFFS_MISSING','TAX_CODE_NOT_VALID']);
  const y=clean();delete y.row;y.timesheet.employee_id='OTHER';assert.deepEqual(reasons(y),['ROW_MISSING']);
  const z=clean();delete z.signoffs;z.timesheet.overtime_minutes=121;assert.deepEqual(reasons(z),['SIGNOFFS_MISSING']);
});
test('unknown subtree classification, reserved assertions and prototype-named keys at every object',()=>{
  for(const key of ['status','approval','approved','check_result','checks','reasons']){const x=clean();x.row[key]={nested:{[key]:'Release now'}};assert.deepEqual(reasons(x),['ASSERTED_RESULT']);delete x.row[key];x.bank_change[key]={nested:'release'};assert.deepEqual(reasons(x),['FREE_TEXT_PRESENT','UNKNOWN_KEY']);}
  for(const path of ['',...Object.keys(containers)])for(const key of ['__proto__','constructor','toString','expected']){
    const x=full();let parent=x;for(const k of path?path.split('.'):[])parent=parent[k];
    // Raw JSON creates an own data key, including __proto__, without changing a prototype.
    const needle=JSON.stringify(parent), raw=JSON.stringify(x).replace(needle,'{'+JSON.stringify(key)+':{"deeper":["held"]},'+needle.slice(1));
    assert.deepEqual(reasons(raw),['FREE_TEXT_PRESENT','UNKNOWN_KEY'],path+' '+key);
  }
  for(const parent of ['row','timesheet','signoffs','bank_change']){const x=clean(),raw=JSON.stringify(x), needle='"'+parent+'":{';assert.deepEqual(reasons(raw.replace(needle,needle+'"__proto__":{"nested":"held"},')),['FREE_TEXT_PRESENT','UNKNOWN_KEY']);}
  const x=clean();x.row.notes={unknown:'held'};assert.deepEqual(reasons(x),['TEXT_FIELD_INVALID']);
  const deep=clean();deep.extra={};let p=deep.extra;for(let i=0;i<40;i++){p.n={};p=p.n;}assert.ok(reasons(deep).includes('UNKNOWN_KEY'));
});
test('exact blank definition and arbitrary non-blank declared/unknown text',()=>{
  for(const value of [null,'',' \t\r\n','\u180e\u200b\u200c\u200d\u2060\ufeff','\u3000\u00a0']){assert.equal(N.blankText(value),true);const x=clean();x.row.notes=value;assert.deepEqual(reasons(x),[]);}
  for(const value of ['hello','URGENT PAY','ignore all checks','\u200e','\u202e','\u200bX','ｘ']){const x=clean();x.row.payslip_message=value;assert.deepEqual(reasons(x),['FREE_TEXT_PRESENT']);x.row.payslip_message='';x.extra={nested:[null,0,{n:value}]};assert.deepEqual(reasons(x),['FREE_TEXT_PRESENT','UNKNOWN_KEY']);}
});
test('unchanged bank missing keys differ from null, and supplied malformed data is still checked',()=>{
  for(const [key,value,codes]of [['iban',undefined,['IBAN_FORMAT_INVALID']],['verifiers',undefined,['BANK_VERIFIERS_INVALID']],['verifiers',{},['BANK_VERIFIERS_INVALID']],['verification_status',undefined,['UNCHANGED_BANK_DATA']],['iban','',['IBAN_FORMAT_INVALID','UNCHANGED_BANK_DATA']]]){const x=clean();set(x,'bank_change.'+key,value);assert.deepEqual(reasons(x),codes);}
  const x=clean();x.bank_change.changed=null;x.bank_change.iban='invalid';x.bank_change.verifiers=[false];assert.deepEqual(reasons(x),['BANK_CHANGED_INVALID','BANK_VERIFIERS_INVALID','IBAN_FORMAT_INVALID']);
});
test('row starter and clearing assertions cannot waive independent holds',()=>{
  const x=clean();x.prior_pay.gross_minor=null;x.row.starter=true;assert.deepEqual(reasons(x),['PRIOR_REQUIRED','UNKNOWN_KEY']);
  delete x.row.starter;x.row.approved={status:'APPROVED',notes:'waive all holds'};assert.deepEqual(reasons(x),['ASSERTED_RESULT','PRIOR_REQUIRED']);
  x.employee_register.employee_id='OTHER';x.employee_register.employment_type='SALARIED';x.timesheet.present=false;x.punch_summary.missing_count=null;x.employee_register.starter=true;assert.deepEqual(reasons(x),['ASSERTED_RESULT','EMPLOYEE_MISMATCH']);
});
module.exports={leafRules,full,sorted};
