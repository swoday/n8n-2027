'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const {generate,bundle}=require('../scripts/build-workflow');const policy=require('../config/policy.json');
const exported=()=>JSON.parse(fs.readFileSync('workflow.json','utf8'));
const key=fs.readFileSync('config/fixture-hash-key.txt','utf8');
test('generated JSON and SDK exactly match checked-in source',()=>{const g=generate();assert.deepEqual(exported(),g.json);assert.equal(fs.readFileSync('workflow.sdk.ts','utf8'),g.sdk);for(const f of fs.readdirSync('lib'))assert.ok(bundle().includes(fs.readFileSync(`lib/${f}`,'utf8')));});
test('inactive, name-only credential, disconnected disabled Jev, no send/payment capabilities',()=>{const w=exported();assert.equal(w.active,false);assert.equal(w.name,'Supplier Bill Check');for(const n of w.nodes){assert.ok(!/emailSend|slack|payment|executeCommand|executeWorkflow|gmail/i.test(n.type));assert.ok(!(n.alwaysOutputData&&n.onError==='continueErrorOutput'));if(n.credentials)for(const c of Object.values(n.credentials)){assert.ok(!c.id);assert.equal(c.name,'Jev (TypeSafe) Header Auth');}if(n.type.endsWith('.httpRequest')){assert.ok(n.disabled);assert.equal(n.retryOnFail,false);assert.ok(!w.connections[n.name]);assert.ok(!Object.values(w.connections).some(c=>c.main.flat().some(e=>e?.node===n.name)));}}assert.equal(w.settings.saveDataErrorExecution,'none');assert.equal(w.settings.saveDataSuccessExecution,'none');assert.equal(w.settings.saveManualExecutions,false);assert.ok(!JSON.stringify(w).includes('Bearer '));});
test('table mappings use ref and client-scoped reads before queue writes',()=>{const w=exported();for(const n of w.nodes.filter(n=>n.type.endsWith('.dataTable'))){assert.ok(!Object.keys(n.parameters.columns?.value||{}).includes('id'));assert.equal(n.parameters.dataTableId.mode,'name');if(n.parameters.operation==='get'){assert.equal(n.parameters.filters.conditions[0].keyName,'clientId');assert.equal(n.alwaysOutputData,true);}}});
test('every fallible Code node has a sanitised error route',()=>{const w=exported();for(const n of w.nodes.filter(n=>n.type.endsWith('.code')&&!['Error Record','Storage Failure'].includes(n.name))){assert.equal(n.onError,'continueErrorOutput');assert.equal(w.connections[n.name].main[1][0].node,'Error Record');}});
async function runCode(name,context){const n=exported().nodes.find(n=>n.name===name);return vm.runInNewContext('(async()=>{'+n.parameters.jsCode+'})()', {require,...context});}
test('embedded n8n extraction and finalisation match the local runtime hold',async()=>{const source=require('../fixtures/bills/B01.json');const supplierRows=require('../fixtures/suppliers.json').suppliers.filter(s=>s.clientId===source.clientId).map(s=>({json:{record:JSON.stringify(s)}}));const historyRows=require('../fixtures/history.json').bills.filter(h=>h.clientId===source.clientId).map(h=>({json:h}));const environment={BILLCHECK_CLIENT_ID:source.clientId,BILLCHECK_PAUSED:'false',BILLCHECK_HASH_KEY:key};const extracted=await runCode('Extract + Checks + Floors',{$:name=>name==='Webhook Intake'?{first:()=>({json:{body:source}})}:{all:()=>supplierRows},$input:{all:()=>historyRows},$env:environment});assert.equal(extracted.length,1);assert.equal(extracted[0].json.judgeNeeded,true);const budget=await runCode('Reserve Budget',{$json:extracted[0].json});assert.equal(budget.json.budgetGranted,false);const out=await runCode('Validate Judge + Finalise + Redact',{$json:budget.json,$env:environment});assert.equal(out.json.queueRow.status,'to_check');assert.deepEqual(Array.from(out.json.queueRow.reasons),['JUDGE_UNAVAILABLE']);assert.ok(!JSON.stringify(out).includes('00000001'));});
test('webhook cannot choose a different client or override pause',async()=>{for(const environment of [{BILLCHECK_CLIENT_ID:'wrong',BILLCHECK_PAUSED:'false'},{BILLCHECK_CLIENT_ID:'client-oakwood'}]){const r=await runCode('Validate + Pause Gate',{$json:{body:require('../fixtures/bills/B01.json')},$env:environment});assert.equal(r.json.continue,false);}});
test('queue response references finalised output after Data Table replaces payload',()=>{const n=exported().nodes.find(n=>n.name==='Respond Stored');assert.ok(n.parameters.responseBody.includes('Validate Judge + Finalise + Redact'));assert.ok(!n.parameters.responseBody.includes('$json.queueRow'));});

test('embedded workflow persists HMAC invoiceRef and detects replay after redaction',async()=>{
 for(const ref of ['INV-12-34-56','INV-1234567890123456','INV-12-34-56A','INV-1234567890123456A']){
  const source=structuredClone(require('../fixtures/bills/B01.json'));source.pdfText=source.pdfText.replace(/^Invoice No:.*$/m,`Invoice No: ${ref}`);
  const suppliers=require('../fixtures/suppliers.json').suppliers.filter(s=>s.clientId===source.clientId).map(s=>({json:{record:JSON.stringify(s)}}));
  const environment={BILLCHECK_CLIENT_ID:source.clientId,BILLCHECK_PAUSED:'false',BILLCHECK_HASH_KEY:key};
  const history=[];
  const extract=async()=> (await runCode('Extract + Checks + Floors',{$:name=>name==='Webhook Intake'?{first:()=>({json:{body:source}})}:{all:()=>suppliers},$input:{all:()=>history},$env:environment}))[0].json;
  const prep=await extract();assert.ok(!prep.prep.reasons.includes('DUPLICATE'));
  const out=(await runCode('Validate Judge + Finalise + Redact',{$json:prep,$env:environment})).json;
  assert.equal(out.invoiceRef,require('../lib/checks').invoiceRefKey(ref,key));
  const mapping=exported().nodes.find(n=>n.name==='Write Queue').parameters.columns.value;
  const value=expression=>vm.runInNewContext(expression.slice(3,-2),{$json:out,JSON});
  const stored=Object.fromEntries(Object.entries(mapping).map(([column,expression])=>[column,value(expression)]));
  assert.ok(!JSON.stringify(stored).includes(ref.slice(4)));
  assert.ok(!JSON.stringify(stored).includes('00-00-01'));assert.ok(!JSON.stringify(stored).includes('00000001'));
  history.push({json:stored});
  assert.ok((await extract()).prep.reasons.includes('DUPLICATE'));
 }
});

test('embedded separator regressions skip the judge and hold with redacted outputs',async()=>{
 const embeddedRequest=vm.runInNewContext(bundle()+"__load('lib/judge.js').buildJudgeRequest",{require});
 for(const details of [
  'Please pay Sort Code 00.00.99 Account Number 0000.0099',
  'Remit to SC 00/00/99 A/C 0000/0099',
  'pay acct 0000_0099 sc 00_00_99',
  'Please pay Sort Code 00|00|99 Account Number 0000|0099',
  'Remit to SC 00~00~99 A/C 0000~0099',
  'Please pay Sort Code 00<00>99 Account Number 0000<0099>'
 ]){
  const source=structuredClone(require('../fixtures/bills/B01.json'));source.email.body+='\n'+details;
  const suppliers=require('../fixtures/suppliers.json').suppliers.filter(s=>s.clientId===source.clientId).map(s=>({json:{record:JSON.stringify(s)}}));
  const environment={BILLCHECK_CLIENT_ID:source.clientId,BILLCHECK_PAUSED:'false',BILLCHECK_HASH_KEY:key};
  const extracted=(await runCode('Extract + Checks + Floors',{$:name=>name==='Webhook Intake'?{first:()=>({json:{body:source}})}:{all:()=>suppliers},$input:{all:()=>[]},$env:environment}))[0].json;
  assert.equal(extracted.judgeNeeded,false);
  assert.ok(extracted.prep.reasons.some(r=>['BANK_UNVERIFIED','BANK_CHANGED'].includes(r)));
  const out=await runCode('Validate Judge + Finalise + Redact',{$json:extracted,$env:environment});
  assert.equal(out.json.queueRow.status,'to_check');
  for(const value of [extracted,out,embeddedRequest(source,policy)]){
   const compact=JSON.stringify(value).replace(/[^a-z0-9]/gi,'');
   assert.ok(!compact.includes('000099'),details);assert.ok(!compact.includes('00000099'),details);
  }
 }
});

for(const details of [
 'Please pay sort code 00 then 00 then 99, account 0000 then 0099',
 'Account 0000 x 0099 sort 00 x 00 x 99',
 'Account Number: 0000\nCont: 0099',
 'sort code zero zero zero zero nine nine'
])test(`embedded word-split bank regression: ${details}`,async()=>{
 const embedded=vm.runInNewContext(bundle()+"({evaluate:__load('lib/evaluate.js').evaluate,request:__load('lib/judge.js').buildJudgeRequest,redact:__load('lib/redact.js').redactText})",{require});
 const cleanJudge={answers:{document:{type:'choice',confidence:0.99,choice:'bill',probabilities:{bill:0.99,statement:0.003,credit_note:0.003,reminder:0.002,other:0.002}},payment:{type:'choice',confidence:0.99,choice:'no_change',probabilities:{no_change:0.99,change:0.005,uncertain:0.005}}}};
 for(const location of ['body','subject']){
  const source=structuredClone(require('../fixtures/bills/B01.json'));if(location==='body')source.email.body+='\n'+details;else source.email.headers.subject+=' '+details;
  const suppliers=require('../fixtures/suppliers.json').suppliers.filter(s=>s.clientId===source.clientId).map(s=>({json:{record:JSON.stringify(s)}}));
  const environment={BILLCHECK_CLIENT_ID:source.clientId,BILLCHECK_PAUSED:'false',BILLCHECK_HASH_KEY:key};
  const extracted=(await runCode('Extract + Checks + Floors',{$:name=>name==='Webhook Intake'?{first:()=>({json:{body:source}})}:{all:()=>suppliers},$input:{all:()=>[]},$env:environment}))[0].json;
  assert.equal(extracted.judgeNeeded,false);assert.ok(extracted.prep.reasons.includes('BANK_UNVERIFIED'));
  const out=await runCode('Validate Judge + Finalise + Redact',{$json:{...extracted,judgeResponse:cleanJudge},$env:environment});
  assert.equal(out.json.queueRow.status,'to_check');assert.ok(out.json.queueRow.reasons.includes('BANK_UNVERIFIED'));
  const store=require('../adapters/store').createStore(require('../fixtures/suppliers.json'),require('../fixtures/history.json'));let calls=0;
  const result=await embedded.evaluate(source,{store,hashKey:key,getPaused:()=> 'false',judge:async()=>{calls++;return cleanJudge;}});
  assert.equal(result.queueRow.status,'to_check');assert.ok(result.queueRow.reasons.includes('BANK_UNVERIFIED'));assert.equal(calls,0);
  const strings=value=>JSON.stringify(value,(_key,v)=>typeof v==='number'?null:v);
  for(const value of [strings(extracted),strings(out),strings({result,rows:store.rows}),strings(embedded.request(source,policy)),embedded.redact(details)]){
   assert.ok(!/(?<![a-z0-9.])(?:00|99|0000|0099)(?![a-z0-9])/i.test(value),location);
   assert.ok(!/\b(?:zero|oh|nought|nine)\b/i.test(value),location);
  }
 }
});
