'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {extractEvidence,quantityEvidence}=require('../lib/evidence');
const {assembleOutline,checkOutline,runProposalPipeline,computeTranscriptHash}=require('../lib');
const {rateCard,rules,makeTranscript,makeCandidate}=require('../scripts/probe-round1');
function assemble(texts, ids) {
  const t=makeTranscript(texts);
  const a=assembleOutline(t,rateCard,{acceptedIds:ids},extractEvidence(t,rateCard,rules),rules);
  const v=checkOutline(a.outline,t,rateCard,rules);
  assert.equal(v.pass,true,JSON.stringify(v));assert.equal(v.route,a.route);
  return {t,a};
}
function forceCount(t,id,n=1,literal=null) {
  const c=makeCandidate(t,id),line=c.priceLines[0],turn=t.turns[1];
  const start=literal===null?-1:turn.text.indexOf(literal);
  Object.assign(line,{quantity:n,quantityQuote:literal===null?null:{turnId:turn.turnId,start,end:start+literal.length,text:literal},lineTotalPence:line.unitPricePence*n});
  c.totalPence=line.lineTotalPence;
  return c;
}
function quantityOpen(text,id='contact_form') {
  const {t,a}=assemble([text],[id]);
  assert.deepEqual(a.outline.scopeLines,[]);assert.deepEqual(a.outline.priceLines,[]);
  assert.deepEqual(a.openQuestionIds,[`${id}_quantity`]);assert.equal(a.route,'human');
  const v=checkOutline(forceCount(t,id),t,rateCard,rules);
  assert.ok(v.violations.some(x=>x.code==='QUANTITY_UNSUPPORTED'),JSON.stringify(v));
  return {t,a};
}
for(const text of [
  'Please build contact forms for the support team.',
  'We require booking links on the new site.',
  'Add landing pages for the regional teams.',
  'We need project galleries for the trades.',
  'Please arrange site surveys for the offices.'
]) test(`round5 uncounted plural asks a quantity question: ${text}`,()=>quantityOpen(text,text.includes('booking')?'booking_link':text.includes('landing')?'landing_page':text.includes('galleries')?'gallery':text.includes('surveys')?'survey':'contact_form'));
for(const text of [
  'Please create a contact form for the office.',
  'Please add the contact form to the footer.',
  'We require the gallery for our finished work.'
]) test(`round5 singular request defaults to one: ${text}`,()=>{
  const id=text.includes('gallery')?'gallery':'contact_form';const {a}=assemble([text],[id]);
  assert.equal(a.outline.priceLines[0]?.quantity,1);assert.equal(a.outline.priceLines[0].quantityQuote,null);assert.equal(a.route,'review');
});
for(const [text,literal,n] of [
  ['Please create 4 x contact forms for our teams.','4',4],
  ['Please add contact forms x 5 for the depots.','5',5],
  ['We require three of the contact forms for enquiries.','three',3],
  ['We need contact forms, 6 of them for the six desks.','6',6],
  ['Please add 2 more contact forms for the offices.','2',2],
  ['Please create two × contact forms for the teams.','two',2]
]) test(`round5 attached count grammar: ${text}`,()=>{
  const {t,a}=assemble([text],['contact_form']);const line=a.outline.priceLines[0];
  assert.equal(line?.quantity,n);assert.equal(line.quantityQuote.text,literal);
  assert.equal(t.turns[1].text.slice(line.quantityQuote.start,line.quantityQuote.end),literal);assert.equal(a.route,'review');
});
for(const text of [
  'We need 4 or so contact forms for the desks.',
  'Please make 3ish contact forms for the branches.',
  'We need 2 new and 3 refreshed contact forms for enquiries.'
]) test(`round5 nonexact or split prefix cannot default to one: ${text}`,()=>quantityOpen(text));
for(const ending of ['give or take','approximately','or so','ish','roughly','at least','or more']) {
  test(`round5 trailing approximate count: ${ending}`,()=>{
    for(const comma of ['',',']) {
      const text=`Please add 4 contact forms${comma} ${ending}.`;
      const {t}=quantityOpen(text);
      assert.deepEqual(quantityEvidence(text,'contact_form',rules),[]);
      assert.equal(checkOutline(forceCount(t,'contact_form',4,'4'),t,rateCard,rules).pass,false);
    }
  });
}
for(const prefix of ['Our','My','The existing','Current','Old','We have','We already have','We currently have']) {
  test(`round5 existing counts do not set requested quantity: ${prefix}`,()=>{
    const text=`${prefix} 4 landing pages are old, please create a landing page for the workshop.`;
    const {t}=quantityOpen(text,'landing_page');
    assert.equal(checkOutline(forceCount(t,'landing_page',4,'4'),t,rateCard,rules).pass,false);
  });
}
for(const state of ['are old','is broken','already exist']) test(`round5 state predicate excludes count: ${state}`,()=>{
  const text=`The 4 contact forms ${state}, we need a contact form for the new branch.`;
  quantityOpen(text,'contact_form');
});
for(const reason of [
  'because visitors might send photographs',
  'so customers could reach the desk',
  'so that customers might ask for advice',
  'as people could need help',
  'since we might close early',
  'to let customers ask if we are available',
  'in case customers might have questions'
]) test(`round5 subordinate purpose keeps main request confirmed: ${reason}`,()=>{
  for(const comma of ['',',']) {
    const {a}=assemble([`We require a contact form${comma} ${reason}.`],['contact_form']);
    assert.equal(a.outline.priceLines[0]?.quantity,1);assert.deepEqual(a.openQuestionIds,[]);
  }
});
for(const hedge of [
  'budget permitting','should the budget stretch','in principle','provisionally',
  'as an optional extra','but let me talk to our accountant first',"we’ll see",'pencil in','if possible',
  'up in the air','all being well','ideally','run it past the director'
]) test(`round5 hedge family isolated from confirmed scope: ${hedge}`,()=>{
  for(const text of [
    `Please add a gallery, ${hedge}; copy editing on the welcome page please.`,
    `Copy editing on the welcome page please, we need a gallery ${hedge}.`
  ]) {
    const {t,a}=assemble([text],['gallery','copy_edit']);
    assert.deepEqual(a.outline.scopeLines.map(x=>x.itemId),['copy_edit']);
    assert.deepEqual(a.outline.priceLines.map(x=>x.itemId),['copy_edit']);assert.deepEqual(a.openQuestionIds,['gallery']);assert.equal(a.route,'human');
    const c=forceCount(t,'gallery');const quote=c.scopeLines[0].quote;
    const end=text.indexOf('gallery')+'gallery'.length;
    quote.end=end;quote.text=text.slice(0,end);
    assert.ok(checkOutline(c,t,rateCard,rules).violations.some(x=>x.code==='SCOPE_UNSUPPORTED'));
  }
});
for(const text of [
  'Visitor analytics setup, absolutely. A gallery might be useful.',
  'A gallery, possibly; visitor analytics setup for sure.',
  'Visitor analytics setup yes please, we need contact forms for the depots.',
  'Visitor analytics setup, definitely; please add a gallery, budget permitting.'
]) test(`round5 short confirmation survives another open item: ${text}`,()=>{
  const {a}=assemble([text],['analytics_setup','gallery','contact_form'].filter(id=>id==='analytics_setup' || text.includes(id==='gallery'?'gallery':'contact forms')));
  assert.deepEqual(a.outline.scopeLines.map(x=>x.itemId),['analytics_setup']);assert.equal(a.route,'human');assert.ok(a.openQuestionIds.length);
});
test('round5 declined and unclear items preserve confirmed prices and subtotal',()=>{
  const {a}=assemble(['Please add 2 contact forms. We do not want a gallery. Please add booking links.'],['contact_form','gallery','booking_link']);
  assert.deepEqual(a.outline.priceLines.map(x=>[x.itemId,x.quantity]),[['contact_form',2]]);
  assert.deepEqual(a.openQuestionIds,['booking_link_quantity','gallery']);
  assert.equal(a.outline.totalPence,2*rateCard.items.find(x=>x.id==='contact_form').unitPricePence);assert.equal(a.route,'human');
});
test('round5 Jev acceptance is still required per confirmed item',()=>{
  const {a}=assemble(['Please add a gallery. Copy editing on the pricing page please.'],['copy_edit']);
  assert.deepEqual(a.outline.scopeLines.map(x=>x.itemId),['copy_edit']);assert.deepEqual(a.openQuestionIds,['gallery']);
});
test('round5 pipeline and embedded workflow keep confirmed lines on the human branch',async()=>{
  const old=process.env.PROPOSAL_GENERATION_ENABLED;process.env.PROPOSAL_GENERATION_ENABLED='true';
  try {
    const t=makeTranscript(['Please add a gallery if possible, copy editing on the about page please. We need contact forms.']);
    const decisions={acceptedIds:['gallery','copy_edit','contact_form']};
    const r=await runProposalPipeline(t,{rateCard,requestRules:rules,apiKey:'mock-only',
      manifest:{enforce:true,approvedHashes:{[t.id]:computeTranscriptHash(t)}},
      fetchImpl:async()=>({ok:true,status:200,json:async()=>({model:'jev-1.14.0',answers:Object.fromEntries(rateCard.items.map(x=>[x.id,{type:'noul',noul:decisions.acceptedIds.includes(x.id)?0.99:0.01}]))})})});
    assert.equal(r.route,'human');assert.ok(r.outline);assert.equal(r.quarantinedOutline,null);assert.deepEqual(r.violations,[]);
    assert.deepEqual(r.outline.scopeLines.map(x=>x.itemId),['copy_edit']);assert.deepEqual(r.openQuestionIds,['contact_form_quantity','gallery']);
    assert.ok(r.markdown.includes('Professional Copy Editing'));
    const wf=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../workflow.json'),'utf8'));
    const run=(name,input)=>new Function('require','$input',wf.nodes.find(x=>x.name===name).parameters.jsCode)(require,{item:{json:input}})[0].json;
    const assembled=run('Assemble outline',{transcript:t,decisions});
    const validated=run('Validate outline',assembled);const human=run('Mark human review',validated);
    assert.equal(validated.validatorPass,true);assert.equal(human.route,'human');assert.deepEqual(human.outline,r.outline);assert.equal(human.quarantinedOutline,null);
  } finally {if(old===undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;else process.env.PROPOSAL_GENERATION_ENABLED=old;}
});
for(const text of [
  'Please include a gallery and a contact form if possible.',
  'A contact form, possibly, visitor analytics setup absolutely.',
  'A contact form might help and visitor analytics setup definitely.',
  'Please add a contact form, because people might use the contact form if we close early.'
]) test(`round5 named clauses and reasons do not share hedges: ${text}`,()=>{
  const ids=text.includes('analytics')?['analytics_setup','contact_form']:text.includes('gallery')?['gallery','contact_form']:['contact_form'];
  const {a}=assemble([text],ids);
  const expected=text.includes('analytics')?'analytics_setup':text.includes('gallery')?'gallery':'contact_form';
  assert.deepEqual(a.outline.scopeLines.map(x=>x.itemId),[expected]);
});
test('round5 conjunction can carry request intent to a plain service noun',()=>{
  const {a}=assemble(['Please add a contact form and a gallery for the work examples.'],['contact_form','gallery']);
  assert.deepEqual(a.outline.scopeLines.map(x=>x.itemId),['contact_form','gallery']);assert.equal(a.route,'review');
});
for(const text of [
  'Please add contact forms x 4 or more.',
  'Please add contact forms x 4 to 6.',
  'Please add contact forms x 4, approximately.'
]) test(`round5 postfix quantities retain approximation and range safety: ${text}`,()=>quantityOpen(text));
test('round5 repeated equal counts in a turn never fall back to one',()=>{
  const {a}=assemble(['We need 3 contact forms; please add 3 contact forms overall.'],['contact_form']);
  assert.equal(a.outline.priceLines[0]?.quantity,3);
});
test('round5 possessive count grammar remains existing with multiplication',()=>{
  quantityOpen('Our 4 x contact forms need repairs, please add a contact form for the shop.','contact_form');
});
