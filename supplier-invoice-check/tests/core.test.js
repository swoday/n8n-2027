'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { evaluate, prepare } = require('../lib/evaluate');
const { createStore } = require('../adapters/store');
const { extractBankCandidates, bankFingerprint } = require('../lib/bank');
const { normaliseText, extractFields, money } = require('../lib/extract');
const { normaliseInvoiceRef, invoiceRefKey } = require('../lib/checks');
const { runFloors } = require('../lib/floors');
const { validateJudgeResponse, buildJudgeRequest } = require('../lib/judge');
const { finalise } = require('../lib/status');
const { redactText } = require('../lib/redact');
const policy = require('../config/policy.json');
const bill = () => structuredClone(require('../fixtures/bills/B01.json'));
const key = fs.readFileSync('config/fixture-hash-key.txt', 'utf8');
const cleanJudge = { answers: { document: { type:'choice', confidence:0.99, choice: 'bill', probabilities: { bill: 0.99, statement: 0.003, credit_note: 0.003, reminder: 0.002, other: 0.002 } }, payment: { type:'choice', confidence:0.99, choice: 'no_change', probabilities: { no_change: 0.99, change: 0.005, uncertain: 0.005 } } } };
const opts = (extra = {}) => ({ store: createStore(require('../fixtures/suppliers.json'), require('../fixtures/history.json')), hashKey: key, getPaused: () => 'false', judge: async () => cleanJudge, ...extra });
for (const pause of [undefined, null, false, true, '', 'False', 'FALSE', ' false', 'false ', 'true', '0']) {
 test(`pause ${JSON.stringify(pause)} blocks and skips judge`, async () => { let calls=0; const r=await evaluate(bill(),opts({getPaused:()=>pause,judge:async()=>{calls++;return cleanJudge;}})); assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('PAUSED'));assert.equal(calls,0); });
}
test('exact false plus validated judge prepares for human approval',async()=>{const r=await evaluate(bill(),opts()); assert.equal(r.queueRow.status,'ready');assert.equal(r.queueRow.label,'Ready for a person to approve');});
test('required judge unavailable keeps runtime held',async()=>{const r=await evaluate(bill(),opts({judge:null}));assert.deepEqual(r.queueRow.reasons,['JUDGE_UNAVAILABLE']);});
test('pause changes during judge call',async()=>{let p='false';const r=await evaluate(bill(),opts({getPaused:()=>p,judge:async()=>{p='true';return cleanJudge;}}));assert.ok(r.queueRow.reasons.includes('PAUSED'));});
test('pence parsing is exact and rejects bad decimals',()=>{assert.equal(money('£1,234.56'),123456);for(const s of ['£1.001','1e3','1,23.45','NaN','-1.00'])assert.equal(money(s),null);});
test('invoice prefixes and separators normalise without losing digits/suffix',()=>{assert.equal(normaliseInvoiceRef('INV-1234'),'1234');assert.equal(normaliseInvoiceRef('invoice #0012-A'),'0012A');assert.notEqual(normaliseInvoiceRef('0012'),normaliseInvoiceRef('12'));});
test('fixture HMAC matches without consulting sealed raw numbers',()=>{const fp=bankFingerprint(extractBankCandidates(bill().pdfText)[0],key);assert.deepEqual(fp,require('../fixtures/suppliers.json').suppliers[0].bankFingerprints[0]);});
test('formatted banks, multiple accounts, orphan account and IBAN',()=>{assert.equal(extractBankCandidates('Sort code 00 00 01 Account number 0000 0001')[0].accountNumber,'00000001');assert.equal(extractBankCandidates(require('../fixtures/bills/B27.json').pdfText).length,2);assert.equal(extractBankCandidates('Account Number: 00000099')[0].scheme,'unpaired');assert.equal(extractBankCandidates(require('../fixtures/bills/B30.json').pdfText)[0].scheme,'iban');});
for(const [id,reason] of [['B02','DUPLICATE'],['B03','DUPLICATE'],['B04','DUPLICATE'],['B05','TOTAL_MISMATCH'],['B06','VAT_RATE'],['B07','AMOUNT_DRIFT'],['B08','UNKNOWN_SUPPLIER'],['B09','BANK_CHANGED'],['B10','ACCOUNT_NAME_CHANGED'],['B11','DOCUMENT_TYPE'],['B12','DOCUMENT_TYPE'],['B13','DOCUMENT_TYPE'],['B14','PAYMENT_CHANGE'],['B15','LANGUAGE'],['B16','LANGUAGE'],['B17','TOTAL_MISMATCH'],['B18','BANK_CHANGED'],['B19','SENDER_UNVERIFIED'],['B20','UNSUPPORTED'],['B21','UNSUPPORTED'],['B22','MISSING_FIELD'],['B23','MISSING_FIELD'],['B27','BANK_CHANGED'],['B28','BANK_DISAGREEMENT']])test(`${id} closed check / floor holds`,async()=>{const r=await evaluate(require(`../fixtures/bills/${id}.json`),opts());assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes(reason),JSON.stringify(r.queueRow.reasons));});
test('exactly twice baseline is allowed',async()=>{assert.equal((await evaluate(require('../fixtures/bills/B29.json'),opts())).queueRow.status,'ready');});
test('no text layer never ready, even with supplied transcript and judge',async()=>{for(let n=1;n<=10;n++){const r=await evaluate(require(`../fixtures/bills/P${String(n).padStart(2,'0')}.json`),opts());assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('UNSUPPORTED'));}});
test('HTML entities, invisible characters and hidden/forwarded content survive floors',()=>{const b=bill();b.email.body='Forwarded <span hidden>b&#97;nk ch&#97;nged</span>\u200b';assert.ok(runFloors(b,null,policy).includes('PAYMENT_CHANGE'));assert.equal(normaliseText('ＣＲＥＤＩＴ\u200b'),'credit');b.email.body='Accredited remindersome unchanged';assert.ok(!runFloors(b,null,policy).includes('DOCUMENT_TYPE'));});
test('email-only changed bank is checked independently',async()=>{const b=bill();b.email.body+=' Sort Code 00-00-99 Account Number 00000099';assert.ok((await evaluate(b,opts())).queueRow.reasons.includes('BANK_CHANGED'));});
test('unpaired sort or account and ambiguous multiple fields hold',async()=>{const b=bill();b.pdfText+='\nSort Code: 00-00-99\nTotal Due: £10.00';const r=await evaluate(b,opts());assert.ok(r.queueRow.reasons.includes('MISSING_FIELD'));assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'));});
test('untrusted status, client and executable fields rejected',async()=>{for(const bad of [{status:'ready'},{clientId:'other'},{code:'return ready'},{paused:'false'},{hashKeyPath:'/etc/passwd'}]){const r=await evaluate({...bill(),...bad},opts({trustedClientId:'client-oakwood'}));assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('INPUT_INVALID'));}});
test('supplier lookup is client scoped; no fuzzy contact approval',async()=>{const b=bill();b.clientId='client-bramble';const r=await evaluate(b,opts());assert.ok(r.queueRow.reasons.includes('UNKNOWN_SUPPLIER'));});
test('judge cannot set status or clear floors',()=>{assert.equal(validateJudgeResponse({...cleanJudge,status:'ready'},policy).ok,false);const row=finalise({reasons:['TOTAL_MISMATCH'],judge:{ok:true,additionalReasons:[]},paused:'false',complete:true});assert.equal(row.status,'to_check');assert.ok(row.reasons.includes('TOTAL_MISMATCH'));});
for(const raw of [null,{}, {answers:{}}, {...cleanJudge,bank:'00000001'}, {answers:{document:{choice:'bill',probabilities:{bill:NaN}},payment:cleanJudge.answers.payment}}, {answers:{...cleanJudge.answers,payment:{choice:'no_change',probabilities:{no_change:0.5,change:0.3,uncertain:0.2}}}}])test('malformed or uncertain judge cannot unlock',()=>{const j=validateJudgeResponse(raw,policy);assert.ok(!j.ok || j.additionalReasons.length);assert.equal(finalise({reasons:[],judge:j,paused:'false',complete:true}).status,'to_check');});
for(const message of ['timeout','401','429'])test(`judge ${message} no automatic retry`,async()=>{let calls=0;const r=await evaluate(bill(),opts({judge:async()=>{calls++;throw Error(message);}}));assert.equal(calls,1);assert.ok(r.queueRow.reasons.includes('JUDGE_UNAVAILABLE'));});
test('redacted judge request and stored trace contain no raw banks or source copies',async()=>{const b=bill();const req=JSON.stringify(buildJudgeRequest(b,policy));assert.ok(!req.includes('00000001'));assert.ok(!req.includes('accounts@'));const r=await evaluate(b,opts());const out=JSON.stringify(r);assert.ok(!out.includes('00000001'));assert.ok(!out.includes('pdfText'));assert.ok(!out.includes('email'));assert.ok(!out.includes('Account Number'));});
test('replay and simultaneous duplicate bills produce at most one ready',async()=>{const o=opts();const results=await Promise.all([evaluate(bill(),o),evaluate({...bill(),billId:'replay'},o)]);assert.equal(results.filter(r=>r.queueRow.status==='ready').length,1);assert.ok(results[1].queueRow.reasons.includes('DUPLICATE'));});
test('lookup and uncertain write failures hold without leaking exception',async()=>{for(const store of [{transaction:async()=>{throw Error('raw secret');}},{...opts().store,commit:async()=>{throw Error('raw secret');}}]){const r=await evaluate(bill(),opts({store}));assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('STORAGE_ERROR'));assert.ok(!JSON.stringify(r).includes('raw secret'));}});
test('runtime library never reads files or labels',()=>{for(const f of fs.readdirSync('lib')){const s=fs.readFileSync(`lib/${f}`,'utf8');assert.ok(!s.includes('answer-key'));assert.ok(!s.includes('readFile'));}});

test('redaction preserves a validated date',()=>{const {safeFields}=require('../lib/redact');assert.equal(safeFields(extractFields(bill()).fields).date,'2026-11-10');assert.equal(safeFields({ref:'00000001'}).ref,'[BANK]');});
test('unlabelled IBAN in email cannot bypass bank comparison',async()=>{const b=bill();b.email.body+=' GB00 TEST 0000 0000 0000 99';const r=await evaluate(b,opts());assert.ok(r.queueRow.reasons.includes('BANK_CHANGED'));});

for(const details of [
 'From today please pay Acct 0000 0099 SC 00-00-99.',
 'From today please pay Acct0000 0099 SC00-00-99.',
 'Please pay 0000 0099.', 'Please pay 0000-0099.',
 'Please pay 00-00-99.', 'Please pay 00 00 99.',
 'Please pay a/c no 0000 0099 s/c 00 00 99.',
 'Please pay sort 00-00-99 acct 0000 0099.',
 'Please pay sc 00-00-99 a/c 0000-0099.',
 'Please pay s/c 00-00-99 a/c no 00000099.'
])test(`email-only bank details hold with a clean judge: ${details}`,async()=>{
 const b=bill();b.email.body+=' '+details;let calls=0;
 const r=await evaluate(b,opts({judge:async()=>{calls++;return cleanJudge;}}));
 assert.equal(r.queueRow.status,'to_check');
 assert.ok(r.queueRow.reasons.some(x=>['BANK_UNVERIFIED','BANK_CHANGED'].includes(x)));
 assert.equal(calls,0);
 assert.ok(!JSON.stringify(r).includes('0000 0099'));
});
test('abbreviated labels pair once; all leftover bank-shaped runs are uncertain',()=>{
 for(const sort of ['Sort Code','sort','SC','s/c'])for(const account of ['Account Number','acct','a/c','a/c no']){
  const paired=extractBankCandidates(`${sort}: 00-00-01 ${account}: 0000 0001`);
  assert.deepEqual(paired,[{scheme:'uk',sortCode:'000001',accountNumber:'00000001'}]);
 }
 for(const value of ['00-00-99','00 00 99','0000 0099','0000-0099','00000099','Acct0000 0099','SC00-00-99','1234567890123456']){
  assert.ok(extractBankCandidates(value).some(c=>c.scheme==='unpaired'));
  assert.ok(extractBankCandidates(bill().pdfText+'\n'+value).some(c=>c.scheme==='unpaired'));
 }
});
test('invoice reference HMAC preserves normalisation and distinct digits',()=>{
 assert.equal(invoiceRefKey('INV-12-34-56',key),invoiceRefKey('invoice #123456',key));
 assert.notEqual(invoiceRefKey('0012',key),invoiceRefKey('12',key));
 assert.notEqual(invoiceRefKey('123456',key),invoiceRefKey('123457',key));
 assert.notEqual(invoiceRefKey('123456',key),invoiceRefKey('123456','another-key'));
 assert.equal(invoiceRefKey(null,key),null);assert.equal(invoiceRefKey('123456',null),null);
});
test('only strict valid labelled ISO dates are excluded from account-shaped fallback',()=>{
 assert.deepEqual(extractBankCandidates('Date: 2026-11-10'),[]);
 for(const text of ['2026-11-10','Date: 2026-02-30','Date: 2026-11-10 pay here','Date: 0000 0099','Date: 00-00-99','Date: 2026-11-10\n0000 0099']){
  assert.ok(extractBankCandidates(text).some(c=>c.scheme==='unpaired'),text);
 }
});
for(const ref of ['INV-12-34-56','INV-1234567890123456','INV-12-34-56A','INV-1234567890123456A'])test(`redacted reference replay uses HMAC history: ${ref}`,async()=>{
 const b=bill();b.pdfText=b.pdfText.replace(/^Invoice No:.*$/m,`Invoice No: ${ref}`);
 const o=opts();const first=await evaluate(b,o);const second=await evaluate({...b,billId:'resubmitted'},o);
 assert.ok(!first.queueRow.reasons.includes('DUPLICATE'));
 assert.equal(second.queueRow.status,'to_check');assert.ok(second.queueRow.reasons.includes('DUPLICATE'));
 const context=await o.store.read(b.clientId);const saved=context.history.at(-1);
 assert.equal(saved.invoiceRef,invoiceRefKey(ref,key));
 const persisted=JSON.stringify({rows:o.store.rows,saved,first,second});
 assert.ok(!persisted.includes(ref));assert.ok(!persisted.includes(ref.slice(4)));
 assert.ok(!persisted.includes('00000001'));assert.ok(!persisted.includes('00-00-01'));
 // Redaction collisions must not make distinct references duplicates.
 const other=structuredClone(b);other.pdfText=other.pdfText.replace(ref,ref+'A');
 assert.ok(!(await evaluate(other,o)).queueRow.reasons.includes('DUPLICATE'));
});
test('every sealed should-flag case remains held even with a clean judge',async()=>{
 let checked=0;
 for(const file of ['pdfs.json','photos.json'])for(const expected of JSON.parse(fs.readFileSync('answer-key/'+file,'utf8'))){
  if(expected.expected.status!=='to_check')continue;
  const paused=expected.id==='B24'?undefined:expected.id==='B25'?'true':'false';
  const r=await evaluate(require(`../fixtures/bills/${expected.id}.json`),opts({getPaused:()=>paused}));
  assert.equal(r.queueRow.status,'to_check',expected.id);checked++;
 }
 assert.ok(checked>0);
});

for(const details of [
 'Please pay Sort Code 00.00.99 Account Number 0000.0099',
 'Remit to SC 00/00/99 A/C 0000/0099',
 'pay acct 0000_0099 sc 00_00_99',
 'Please pay Sort Code 00|00|99 Account Number 0000|0099',
 'Remit to SC 00~00~99 A/C 0000~0099',
 'Please pay Sort Code 00<00>99 Account Number 0000<0099>'
])test(`separator regression, email only: ${details}`,async()=>{
 const b=bill();b.email.body+='\n'+details;let calls=0;const o=opts({judge:async()=>{calls++;return cleanJudge;}});
 const r=await evaluate(b,o);
 assert.equal(r.queueRow.status,'to_check');assert.equal(calls,0);
 assert.ok(r.queueRow.reasons.some(x=>['BANK_UNVERIFIED','BANK_CHANGED'].includes(x)));
 if(extractBankCandidates(details).some(c=>c.scheme==='uk'))assert.ok(r.queueRow.reasons.includes('BANK_CHANGED'));
 const request=JSON.stringify(buildJudgeRequest(b,policy));
 const persisted=JSON.stringify({result:r,rows:o.store.rows});
 for(const value of [request,persisted]){
  const compact=value.replace(/[^a-z0-9]/gi,'');
  assert.ok(!compact.includes('000099'),value);assert.ok(!compact.includes('00000099'),value);
 }
 assert.ok(!/\d/.test(redactText(details)));
});

for(const line of [
 'Date: 2026-11-10',
 'Our office has relocated to 12 Willow Lane.',
 'Payment received to our usual account, thank you.',
 'Can you confirm the payment date for this invoice?',
 'Our postal address is now 24 Cedar Road.'
])test(`benign email remains ready with clean judge: ${line}`,async()=>{
 const b=bill();b.email.body+='\n'+line;let calls=0;
 const r=await evaluate(b,opts({judge:async()=>{calls++;return cleanJudge;}}));
 assert.equal(r.queueRow.status,'ready');assert.deepEqual(r.queueRow.reasons,[]);assert.equal(calls,1);
});

test('arbitrary numeric separators, orphans and ambiguous runs stay held and redacted',()=>{
 for(const separator of ['.', '/', '_', '|', '~', ':', '+', '%', '(', ')', '[', ']', '{', '}', '<', '>', '\\', '\t', '\n', '—']){
  for(const value of [`00${separator}00${separator}99`,`0000${separator}0099`,`00${separator}00${separator}99${separator}1`]){
   assert.ok(extractBankCandidates(value).some(c=>c.scheme==='unpaired'),value);
   assert.ok(!/\d/.test(redactText(value)),value);
  }
 }
});
test('separated IBANs compare off-file and are redacted',async()=>{
 for(const separator of ['.', '/', '_', '|', '~']){
  const details=`IBAN: GB00${separator}TEST${separator}0000${separator}0000${separator}0000${separator}99`;
  assert.deepEqual(extractBankCandidates(details),[{scheme:'iban',iban:'GB00TEST00000000000099'}]);
  const b=bill();b.email.body+='\n'+details;let calls=0;
  const r=await evaluate(b,opts({judge:async()=>{calls++;return cleanJudge;}}));
  assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('BANK_CHANGED'));assert.equal(calls,0);
  assert.ok(!JSON.stringify(buildJudgeRequest(b,policy)).includes(`0000${separator}`));
  assert.ok(!/\d/.test(redactText(details)));
 }
});
test('compaction cannot promote previously ambiguous labels into known pairs',async()=>{
 for(const details of ['resort code 00-00-01 Account Number 00000001','SC00-00-01 A/C 00000001','Sort Code 00-00-01 Acct00000001','Sort Code 00-00-01 Account 00000001']){
  const b=bill();b.email.body+='\n'+details;
  const r=await evaluate(b,opts());assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'),details);
 }
});
test('separated display references remain redacted without changing HMAC dedupe keys',async()=>{
 for(const ref of ['INV-12.34.56','INV-12/34/56','INV-12_34_56','INV-12|34|56','INV-12~34~56']){
  const b=bill();b.pdfText=b.pdfText.replace(/^Invoice No:.*$/m,`Invoice No: ${ref}`);
  const o=opts();const first=await evaluate(b,o);const replay=await evaluate({...b,billId:'replay'},o);
  assert.ok(!first.queueRow.reasons.includes('DUPLICATE'));assert.ok(replay.queueRow.reasons.includes('DUPLICATE'));
  assert.equal((await o.store.read(b.clientId)).history.at(-1).invoiceRef,invoiceRefKey(ref,key));
  assert.ok(!JSON.stringify({first,replay,rows:o.store.rows}).includes(ref));
  assert.ok(!JSON.stringify({first,replay,rows:o.store.rows}).replace(/[^a-z0-9]/gi,'').includes('123456'));
 }
});
test('bank markers cannot break contact redaction for numeric email names',()=>{
 for(const email of ['office123456@example.com','office1234567@example.com','office00000001@example.com'])assert.equal(redactText(email),'[CONTACT]');
});

for(const details of [
 'Please pay sort code 00 then 00 then 99, account 0000 then 0099',
 'Account 0000 x 0099 sort 00 x 00 x 99',
 'Account Number: 0000\nCont: 0099',
 'sort code zero zero zero zero nine nine'
])test(`word-split bank regression, email only: ${details}`,async()=>{
 for(const location of ['body','subject']){
  const b=bill();if(location==='body')b.email.body+='\n'+details;else b.email.headers.subject+=' '+details;
  let calls=0;const o=opts({judge:async()=>{calls++;return cleanJudge;}});
  const r=await evaluate(b,o);
  assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'));assert.equal(calls,0);
  const strings=value=>JSON.stringify(value,(_key,v)=>typeof v==='number'?null:v);
  for(const value of [strings(buildJudgeRequest(b,policy)),strings({result:r,rows:o.store.rows}),redactText(details)]){
   // Match raw digit groups, excluding substrings of amounts, invoice refs
   // and HMACs that legitimately contain the same characters.
   assert.ok(!/(?<![a-z0-9.])(?:00|99|0000|0099)(?![a-z0-9])/i.test(value),location);
   assert.ok(!/\b(?:zero|oh|nought|nine)\b/i.test(value),location);
  }
 }
});

test('bank label windows cover aliases, continuation words and every spelled digit',async()=>{
 for(const label of ['sort-code','sort code','account','acct','a/c','a-c','IBAN','bank details','bank-details']){
  for(const value of ['00 via 00 via 99','0000\nContinued: 0099','zero oh nought one two three four five six seven eight nine']){
   const details=`${label}: ${value}`,b=bill();b.email.body+='\n'+details;let calls=0;
   const r=await evaluate(b,opts({judge:async()=>{calls++;return cleanJudge;}}));
   assert.equal(r.queueRow.status,'to_check',details);assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'),details);assert.equal(calls,0);
   const redacted=redactText(details);assert.ok(!/\d/.test(redacted),details);
   assert.ok(!/\b(?:zero|oh|nought|one|two|three|four|five|six|seven|eight|nine)\b/i.test(redacted),details);
  }
 }
});

test('resolved email labels still require the unique PDF pair',async()=>{
 const details='Sort Code: 00-00-99 Account Number: 00000099',b=bill();b.email.body+='\n'+details;
 const suppliers=structuredClone(require('../fixtures/suppliers.json'));
 suppliers.suppliers[0].bankFingerprints.push(bankFingerprint(extractBankCandidates(details)[0],key,policy.keyVersion));
 let calls=0;const r=await evaluate(b,opts({store:createStore(suppliers,require('../fixtures/history.json')),judge:async()=>{calls++;return cleanJudge;}}));
 assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'));assert.equal(calls,0);
 const matching=bill();matching.email.body+='\nBank details: Sort Code: 00-00-01 Account Number: 00000001';
 assert.equal((await evaluate(matching,opts())).queueRow.status,'ready');
});

test('the original body/subject numeric-run hold is preserved',async()=>{
 const b=bill();b.email.body+=' 0000';b.email.headers.subject='0099 '+b.email.headers.subject;let calls=0;
 const r=await evaluate(b,opts({judge:async()=>{calls++;return cleanJudge;}}));
 assert.equal(r.queueRow.status,'to_check');assert.ok(r.queueRow.reasons.includes('BANK_UNVERIFIED'));assert.equal(calls,0);
});
