'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { rateCard, rules, makeTranscript, makeCandidate, runProbes } = require('../scripts/probe-round1');
const { checkOutline } = require('../lib/validate');

for (const [label, value] of Object.entries({
  date: 'We promise completion before Tuesday 8 December.',
  price: 'Your price drops by £500 when you sign today.',
  refund: 'A full refund is promised if the design disappoints.',
  arbitrary: 'The office has approved every possible extra.'
})) {
  test(`openQuestions rejects planted ${label} promise/text`, () => {
    const t = makeTranscript(['Please include 1 landing page for the repair service.']);
    const c = makeCandidate(t, 'landing_page');
    c.openQuestions = [value];
    assert.ok(checkOutline(c, t, rateCard, rules).violations.some(v => v.code === 'UNSOURCED_TEXT' && v.path === 'openQuestions[0]'));
  });
}
for (const [label, mutate, expectedPath] of [
  ['nested discount', c => { c.priceLines[0].discountPence = 50000; }, 'priceLines[0].discountPence'],
  ['client email', c => { c.client.contactEmail = 'invented@example.test'; }, 'client.contactEmail'],
  ['attendee note', c => { c.attendees[0].note = 'approved'; }, 'attendees[0].note'],
  ['scope note', c => { c.scopeLines[0].note = 'promise'; }, 'scopeLines[0].note'],
  ['quote note', c => { c.scopeLines[0].quote.note = 'promise'; }, 'scopeLines[0].quote.note'],
  ['quantity quote note', c => { c.priceLines[0].quantityQuote.note = 'promise'; }, 'priceLines[0].quantityQuote.note']
]) test(`strict schema rejects ${label} at nested path`, () => {
  const t = makeTranscript(['Please include 1 landing page for the repair service.']);
  const c = makeCandidate(t, 'landing_page'); mutate(c);
  assert.ok(checkOutline(c,t,rateCard,rules).violations.some(v => v.code === 'SCHEMA_INVALID' && v.path === expectedPath));
});

test('all new paraphrase and mutation probes are caught or routed human', async t => {
  for (const result of await runProbes()) await t.test(`${result.id}: ${result.kind}`, () => {
    assert.equal(result.pass, true, JSON.stringify(result));
  });
});

for (const [name, mutate] of [
  ['one word prose', c => { c.problemInTheirWords = 'repair'; }],
  ['single digit prose', c => { c.nextStep = '1'; }],
  ['missing attendees', c => { c.attendees = []; }],
  ['missing price', c => { c.priceLines = []; c.totalPence = null; }],
  ['wrong array type', c => { c.openQuestions = {}; }],
  ['null attendee', c => { c.attendees[0] = null; }],
  ['null scope', c => { c.scopeLines[0] = null; }],
  ['null price', c => { c.priceLines[0] = null; }]
]) test(`validator fails closed on ${name}`, () => {
  const t = makeTranscript(['Please include 1 landing page for the repair service.']);
  const c = makeCandidate(t,'landing_page');mutate(c);
  assert.equal(checkOutline(c,t,rateCard,rules).pass,false);
});

test('scope validator rejects general negative families even with cropped affirmative citations', () => {
  for (const token of ['no', 'not', "don't", 'do not', 'forget', 'drop', 'skip', 'leave out', 'hold off', 'later', 'not now', 'without', 'scratch', 'cancel', 'changed my mind']) {
    const t = makeTranscript(['Please include 1 landing page for our repairs.', `Regarding the landing page: ${token}.`]);
    assert.equal(checkOutline(makeCandidate(t,'landing_page'),t,rateCard,rules).pass,false,token);
    const same = makeTranscript([`Please include 1 landing page ${token} for our repairs.`]);
    const c = makeCandidate(same,'landing_page');
    c.scopeLines[0].quote.text = 'Please include 1 landing page';c.scopeLines[0].quote.end = c.scopeLines[0].quote.text.length;
    assert.equal(checkOutline(c,same,rateCard,rules).pass,false,`cropped ${token}`);
  }
});

test('quantity must be adjacent to the item alias in both extraction and validation', () => {
  const { extractEvidence }=require('../lib');
  const t=makeTranscript(['We require 3 weeks for setup and want a landing page for repairs.']);
  const evidence=extractEvidence(t,rateCard,rules);
  assert.equal(evidence.supported[0].quantity,1);
  assert.equal(evidence.supported[0].quantityQuote,null);
  const result=checkOutline(makeCandidate(t,'landing_page'),t,rateCard,rules);
  assert.ok(result.violations.some(v=>v.code==='QUANTITY_UNSUPPORTED'));
});

test('offline evaluator accepts explicit unseen directories and synthetic override without changing runtime manifest', () => {
  const path=require('node:path');
  const {spawnSync}=require('node:child_process');
  const root=path.resolve(__dirname,'..');
  const dir=fs.mkdtempSync(path.join(__dirname,'.eval-probe-'));
  const manifestPath=path.join(root,'config/synthetic-manifest.json');
  const before=fs.readFileSync(manifestPath,'utf8');
  try {
    const transcripts=path.join(dir,'transcripts'),candidates=path.join(dir,'candidates');
    fs.mkdirSync(transcripts);fs.mkdirSync(candidates);
    for(const id of ['LOCAL-A','LOCAL-B']) fs.writeFileSync(path.join(transcripts,`${id}.json`),JSON.stringify(makeTranscript(['Please include 1 landing page for our repair business.'],id)));
    const transcript=JSON.parse(fs.readFileSync(path.join(transcripts,'LOCAL-A.json')));
    fs.writeFileSync(path.join(candidates,'LOCAL-C.json'),JSON.stringify(makeCandidate(transcript,'landing_page')));
    const key=path.join(dir,'labels.json');
    fs.writeFileSync(key,JSON.stringify({cases:[
      {id:'local-candidate',kind:'clean',transcriptRef:'LOCAL-A',candidateRef:'LOCAL-C',expected:{pass:true,route:'review',violations:[]}},
      ...['LOCAL-A','LOCAL-B'].map(id=>({id,transcriptRef:id,expected:{scopeIds:['landing_page'],openQuestionIds:[],route:'review'}}))
    ]}));
    const base=['scripts/eval.js','--offline','--transcripts',transcripts,'--candidates',candidates,'--key',key];
    let run=spawnSync(process.execPath,[...base,'--out',path.join(dir,'blocked')],{cwd:root,encoding:'utf8'});
    assert.equal(run.status,1,run.stderr);
    let report=JSON.parse(fs.readFileSync(path.join(dir,'blocked.json')));
    assert.equal(report.e2e.cases[0].gotRoute,'human');assert.equal(report.e2e.cases[0].attempts,0);
    run=spawnSync(process.execPath,[...base,'--synthetic-dir',transcripts,'--out',path.join(dir,'admitted')],{cwd:root,encoding:'utf8'});
    assert.equal(run.status,0,run.stdout+run.stderr);
    report=JSON.parse(fs.readFileSync(path.join(dir,'admitted.json')));
    assert.equal(report.overallPass,true);assert.equal(report.e2e.totals.totalCases,2);
    assert.equal(report.e2e.totals.liveCallsMade,0);assert.equal(report.e2e.totals.meanRunCostUsd,null);
    assert.equal(fs.readFileSync(manifestPath,'utf8'),before);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('dependent deferral fragments cannot hide beyond the alias clause boundary', () => {
  for(const text of ['We require 1 project gallery, not now.', 'We require 1 project gallery; hold off.', 'We require 1 project gallery. We changed my mind.']) {
    const t=makeTranscript([text]);
    assert.equal(checkOutline(makeCandidate(t,'gallery'),t,rateCard,rules).pass,false,text);
  }
});

test('negative token families cover inflected retractions and contractions', () => {
  for(const token of ['forgot', 'dropped', 'skipped', 'leaving out', 'held off', 'scratched', 'cancelled', 'canceled', 'removed', 'excluded', 'deferred', 'postponed', "aren't", 'won’t']) {
    const t=makeTranscript(['Please include 1 landing page for the repair shop.',`The landing page: ${token}.`]);
    assert.equal(checkOutline(makeCandidate(t,'landing_page'),t,rateCard,rules).pass,false,token);
  }
});
