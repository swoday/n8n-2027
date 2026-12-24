'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {clean,reverse,second,decide,set,config}=require('./helpers');

for(const p of ['posting','reversal'])for(const bad of ['start','end'])for(const outside of [false,true])test(`MED-1 ${p} invalid ${bad} independent containment ${outside}`,()=>{
 const x=p==='reversal'?reverse(clean()):clean(),period=x.calendar[p+'_period'];
 period[bad]='invalid';
 if(outside)period[bad==='start'?'end':'start']=p==='posting'?(bad==='start'?'2026-12-23':'2026-12-25'):(bad==='start'?'2026-12-31':'2027-01-02');
 const expected=[p.toUpperCase()+'_PERIOD_'+bad.toUpperCase()+'_INVALID'];
 if(outside){expected.push(p.toUpperCase()+'_DATE_OUTSIDE_PERIOD');if(p==='posting'&&bad==='end')expected.push('POSTING_PERIOD_FUTURE');}
 assert.deepEqual(decide(x).reasons,expected.sort());
});
for(const bad of ['start','end'])test('MED-1 future uses valid start only '+bad,()=>{const x=clean();x.journal.posting_date='2026-12-31';x.calendar.posting_period.start='2026-12-30';x.calendar.posting_period[bad]='invalid';assert.deepEqual(decide(x).reasons,['POSTING_DATE_FUTURE',...(bad==='end'?['POSTING_PERIOD_END_INVALID','POSTING_PERIOD_FUTURE']:['POSTING_PERIOD_START_INVALID'])]);});
for(const p of ['posting','reversal'])test('MED-1 invalid range skips containment and future '+p,()=>{const x=p==='reversal'?reverse(clean()):clean();Object.assign(x.calendar[p+'_period'],{start:'2027-02-01',end:'2027-01-01'});assert.deepEqual(decide(x).reasons,[p.toUpperCase()+'_PERIOD_RANGE_INVALID']);});

function dated(posting,decision){const x=clean();x.decision_at=decision;x.journal.posting_date=posting;x.journal.prepared_at='2026-01-01T09:00:00.000Z';for(const role of ['reviewer','approver'])x.signoffs[role].signed_at='2026-01-01T10:00:00.000Z';Object.assign(x.calendar,{lock_date:'2025-12-31',posting_period:{ref:'PERIOD',start:posting.slice(0,7)+'-01',end:posting.slice(0,7)+(posting.startsWith('2028-02')?'-29':'-31'),status:'OPEN'}});return x;}
for(const [posting,decision,reasons]of [
 ['2026-07-01','2026-06-30T23:30:00.000Z',[]],
 ['2026-07-02','2026-06-30T23:30:00.000Z',['POSTING_DATE_FUTURE']],
 ['2027-01-01','2026-12-31T23:59:59.999Z',['POSTING_DATE_FUTURE','POSTING_PERIOD_FUTURE']],
 ['2027-01-01','2027-01-01T00:00:00.000Z',[]],
 ['2028-02-29','2028-02-29T12:00:00.000Z',[]]
])test('MED-4 engine date '+posting+' '+decision,()=>assert.deepEqual(decide(dated(posting,decision)).reasons,reasons));
for(const reversal of ['2026-12-31','2027-01-01'])test('MED-4 reversal year ordering '+reversal,()=>{const x=reverse(dated('2026-12-31','2026-12-31T12:00:00.000Z'));x.journal.reversal_date=reversal;Object.assign(x.calendar.reversal_period,{start:'2026-12-01',end:'2027-01-31'});assert.deepEqual(decide(x).reasons,reversal==='2026-12-31'?['REVERSAL_NOT_AFTER_POSTING']:[]);});

for(const char of ['\u00a0','\ufeff','\u3000','\u2028','é'])for(const [path,reason]of [['journal.channel','CHANNEL_INVALID'],['signoffs.reviewer.journal_id','REVIEWER_JOURNAL_ID_INVALID'],['evidence.reference','EVIDENCE_REFERENCE_INVALID'],['coa.accounts.0.status','COA_STATUS_INVALID'],['seen_register.duplicate_check','DUPLICATE_CHECK_INVALID']])for(const side of ['before','after'])test(`LOW-1 ASCII ${path} ${char.charCodeAt(0)} ${side}`,()=>{const x=clean();const value=path.split('.').reduce((a,k)=>a[k],x);set(x,path,side==='before'?char+value:value+char);assert.deepEqual(decide(x).reasons,[reason]);});
for(const cap of [99999,100000,100001,Number.MAX_SAFE_INTEGER])for(const amount of [99999,100000,100001])for(const supplied of [false,true])test(`cap maximum ${cap} amount ${amount} second ${supplied}`,()=>{const x=supplied?second(clean()):clean();x.journal.lines[0].debit=amount;x.journal.lines[1].credit=amount;assert.deepEqual(decide(x,{config:{...config,auto_ready_cap:cap}}).reasons,[...(cap>100000?['CONFIG_INVALID']:[]),...(amount>Math.min(cap,100000)&&!supplied?['SECOND_MISSING']:[])]);});
