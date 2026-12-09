'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {extractEvidence,quantityEvidence,DEFAULT_REQUEST_RULES}=require('../lib/evidence');
const {assembleOutline}=require('../lib/assemble');
const {checkOutline}=require('../lib/validate');
const {rateCard,rules,makeTranscript,makeCandidate}=require('../scripts/probe-round1');
const {sameIds,writeReport,main}=require('../scripts/eval');

function plantedCount(transcript,itemId,literal) {
  const candidate=makeCandidate(transcript,itemId);
  const turn=transcript.turns.find(t=>t.turnId.startsWith('request'));
  const start=turn.text.lastIndexOf(literal), quantity=Number(literal);
  Object.assign(candidate.priceLines[0],{quantity,quantityQuote:{turnId:turn.turnId,start,end:start+literal.length,text:literal},lineTotalPence:candidate.priceLines[0].unitPricePence*quantity});
  candidate.totalPence=candidate.priceLines[0].lineTotalPence;
  return candidate;
}
for(const [label,text,literal,itemId='landing_page'] of [
  ['availability','Please add a 24/7 booking link for workshop customers.','7','booking_link'],
  ['currency','Please include the £550 landing page for the workshop.','550'],
  ['phase','Please include the phase 2 landing page for the workshop.','2'],
  ['year','Please include our 2032 landing page for the workshop.','2032'],
  ['cap','Please include 21 landing pages for workshop branches.','21'],
  ...['/','£','$','€','#','.',',',':','-'].map(prefix=>[`prefix ${prefix}`,`Please add ${prefix}3 landing pages for the workshop.`,'3']),
  ...['stage','version','v','year','no.','number','model','size'].map(word=>[`context ${word}`,`Please add ${word} 3 landing pages for the workshop.`,'3']),
  ...['%','/','k','hrs','weeks','days','pages per'].map(unit=>[`unit ${unit}`,`Please add 3${unit} landing pages for the workshop.`,'3'])
]) test(`count evidence rejects ${label} in extractor and planted candidate`,()=>{
  const t=makeTranscript([text]);
  assert.deepEqual(quantityEvidence(text,itemId,rules),[]);
  const evidence=extractEvidence(t,rateCard,rules);
  assert.ok(!evidence.supported.some(s=>s.itemId===itemId && typeof s.quantity==='number' && (s.quantity!==1 || s.quantityQuote!==null))); // Clear per-item requests now default to one.
  const assembled=assembleOutline(t,rateCard,{acceptedIds:[itemId]},evidence,rules);
  assert.ok(assembled.openQuestionIds.some(id=>id===itemId || id===`${itemId}_quantity`) || assembled.outline.priceLines.some(l=>l.itemId===itemId && l.quantity===1 && l.quantityQuote===null));
  assert.equal(checkOutline(assembled.outline,t,rateCard,rules).pass,true);
  const check=checkOutline(plantedCount(t,itemId,literal),t,rateCard,rules);
  assert.equal(check.pass,false);
  assert.ok(check.violations.some(v=>v.code==='QUANTITY_UNSUPPORTED' || v.code==='SCOPE_UNSUPPORTED'));
});

test('standalone counts 1..20 and plural nouns keep exact evidence offsets',()=>{
  for(const n of [1,2,9,20]) {
    const t=makeTranscript([`Please include ${n} landing pages for the workshop.`]);
    const evidence=extractEvidence(t,rateCard,rules);
    assert.equal(evidence.supported[0].quantity,n);
    const assembled=assembleOutline(t,rateCard,{acceptedIds:['landing_page']},evidence,rules);
    assert.equal(checkOutline(assembled.outline,t,rateCard,rules).pass,true);
  }
  assert.equal(quantityEvidence('2 landing pages','landing_page',rules)[0].quantity,2);
});

test('different counts across client turns cannot be resolved by an old or a new quote',()=>{
  const t=makeTranscript(['Please include 2 contact forms for the workshop.','Actually make that 4 contact forms for the branches.']);
  const evidence=extractEvidence(t,rateCard,rules);
  assert.equal(evidence.supported[0].quantity,'to confirm');
  assert.equal(evidence.supported[0].quantityQuote,null);
  const assembled=assembleOutline(t,rateCard,{acceptedIds:['contact_form']},evidence,rules);
  assert.ok(assembled.openQuestionIds.includes('contact_form_quantity'));
  assert.equal(checkOutline(assembled.outline,t,rateCard,rules).pass,true);
  for(const turn of [t.turns[1],t.turns[2]]) {
    const original=t.turns;
    const reordered={...t,turns:[original[0],turn,...original.filter(x=>x!==turn&&x!==original[0])]};
    const literal=turn.text.includes(' 2 ')?'2':'4';
    assert.ok(checkOutline(plantedCount(reordered,'contact_form',literal),t,rateCard,rules).violations.some(v=>v.code==='QUANTITY_UNSUPPORTED'));
  }
});

test('repeated equal counts and studio numbers do not create client count conflicts',()=>{
  const t=makeTranscript(['Please include 2 contact forms for the workshop.','We require 2 contact forms overall.']);
  t.turns.at(-1).text='Our studio could make 8 contact forms.';
  assert.equal(extractEvidence(t,rateCard,rules).supported[0].quantity,2);
});

for(const [family,tokens] of Object.entries({
  decline:['scrap','ditch','lose','nix','drop','bin','pass on','rather than','instead of','no need for','skip'],
  defer:['eventually','later','next year','next month','next quarter','next phase','next time','in the future','in future','down the line','phase two','phase 2','not yet','not now','another time'],
  condition:['unless','only if','provided','providing','assuming','depending on','if the price','if budget','if cost']
})) test(`${family} families block source clauses, trailing fragments, and later client turns`,()=>{
  for(const token of tokens) for(const texts of [
    [`${token}, please include 1 photo gallery for the workshop.`],
    [`Please include 1 photo gallery for the workshop, ${token}.`],
    ['Please include 1 photo gallery for the workshop.',`About the photo gallery: ${token}.`]
  ]) {
    const t=makeTranscript(texts), evidence=extractEvidence(t,rateCard,rules);
    assert.ok(!evidence.supported.some(s=>s.itemId==='gallery'),`${token}: ${texts}`);
    const assembled=assembleOutline(t,rateCard,{acceptedIds:['gallery']},evidence,rules);
    assert.equal(assembled.route,'human');assert.ok(assembled.openQuestionIds.includes('gallery'));
    assert.ok(checkOutline(makeCandidate(t,'gallery'),t,rateCard,rules).violations.some(v=>v.code==='SCOPE_UNSUPPORTED'));
  }
});

test('word boundaries and independently named clauses preserve clear requests',()=>{
  for(const text of [
    'Please include 1 landing page for the skilled repair team; next year we need a photo gallery.',
    'Please include 1 landing page and ditch the photo gallery for the workshop.',
    'Please include 1 landing page and eventually we need a photo gallery for the workshop.'
  ]) {
    const t=makeTranscript([text]);
    const evidence=extractEvidence(t,rateCard,rules);
    assert.deepEqual(evidence.supported.map(s=>s.itemId),['landing_page']);
    assert.equal(checkOutline(makeCandidate(t,'landing_page'),t,rateCard,rules).pass,true);
  }
});

test('bounded indirect intent plus card-description synonyms pass both gates with exact client quotes',()=>{
  for(const [id,text] of [
    ['gallery','We’d love customers to browse project photographs on the workshop site.'],
    ['booking_link','We would like people to book appointments on the workshop website.'],
    ['landing_page','Could you build a single page website for the workshop?'],
    ['contact_form','Please create a customer inquiry form for the workshop.'],
    ['survey','We are looking for technical scoping for the workshop site.'],
    ['analytics_setup','We need visitor tracking for our workshop site.']
  ]) {
    const t=makeTranscript([text]), evidence=extractEvidence(t,rateCard,rules);
    assert.ok(evidence.supported.some(s=>s.itemId===id),text);
    const assembled=assembleOutline(t,rateCard,{acceptedIds:[id]},evidence,rules);
    const line=assembled.outline.scopeLines.find(s=>s.itemId===id);
    assert.ok(line,text);assert.equal(line.quote.text,text);
    assert.equal(checkOutline(assembled.outline,t,rateCard,rules).pass,true,text);
    const disagreement=assembleOutline(t,rateCard,{rejectedIds:[id]},evidence,rules);
    assert.equal(disagreement.outline.scopeLines.length,0);assert.ok(disagreement.openQuestionIds.includes(id));
  }
});

test('service synonyms without request intent, or in studio suggestions, stay unconfirmed',()=>{
  for(const text of ['A project portfolio sounds interesting.', 'Visitors could book appointments on other websites.', 'Our competitor has a one-page website.']) {
    const t=makeTranscript([text]);
    assert.equal(extractEvidence(t,rateCard,rules).supported.length,0,text);
  }
  const t=makeTranscript(['That sounds useful for customers.']);
  t.turns.at(-1).text='We would love to add a booking button.';
  assert.equal(extractEvidence(t,rateCard,rules).supported.length,0);
});

test('config and workflow default request families are identical',()=>assert.deepEqual(rules,DEFAULT_REQUEST_RULES));

test('scope grading compares sets, including the deterministic baseline',async()=>{
  assert.equal(sameIds(['gallery','landing_page'],['landing_page','gallery']),true);
  assert.equal(sameIds(['gallery'],['landing_page']),false);
  const dir=fs.mkdtempSync(path.join(__dirname,'.r3-eval-'));
  try {
    const t=makeTranscript(['Please include 1 landing page and 1 contact form for the workshop.'],'R3-ORDER');
    fs.writeFileSync(path.join(dir,'R3-ORDER.json'),JSON.stringify(t));
    fs.writeFileSync(path.join(dir,'labels.json'),JSON.stringify({cases:[{id:t.id,transcriptRef:t.id,expected:{scopeIds:['contact_form','landing_page'],openQuestionIds:[],route:'review'}}]}));
    // Synthetic admission reads only transcript JSON, so keep the grading key elsewhere.
    const transcripts=path.join(dir,'transcripts');fs.mkdirSync(transcripts);
    fs.renameSync(path.join(dir,'R3-ORDER.json'),path.join(transcripts,'R3-ORDER.json'));
    const report=await main(['--offline','--transcripts',transcripts,'--key',path.join(dir,'labels.json'),'--synthetic-dir',transcripts,'--out',path.join(dir,'report')]);
    assert.equal(report.e2e.cases[0].exactScopeMatch,true);
    assert.equal(report.e2e.cases[0].baselineExactMatch,true);
    assert.equal(report.overallPass,true);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});

test('report labels distinguish live measurements from offline stub output',()=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'.r3-report-'));
  try {
    for(const mode of ['live Jev','offline deterministic stub (no network)']) {
      const prefix=path.join(dir,'report');
      writeReport(prefix,{mode,timestamp:'synthetic',overallPass:true,e2e:{totals:{totalCases:6,allCostsComplete:true},cases:[]}});
      const text=fs.readFileSync(`${prefix}.md`,'utf8');
      assert.equal(text.includes('Offline decisions use'),mode.startsWith('offline'));
      if(mode==='live Jev') assert.match(text,/Live model: jev-1.14.0; scored runs: 6; costs complete: true/);
    }
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
