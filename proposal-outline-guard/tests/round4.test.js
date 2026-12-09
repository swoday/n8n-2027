'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {extractEvidence, quantityEvidence} = require('../lib/evidence');
const {assembleOutline, checkOutline, runProposalPipeline, computeTranscriptHash} = require('../lib');
const {rateCard, rules, makeTranscript, makeCandidate} = require('../scripts/probe-round1');

function assembled(t, ids, card=rateCard) {
  return assembleOutline(t,card,{acceptedIds:ids},extractEvidence(t,card,rules),rules);
}
function planted(t, id, literal, quantity) {
  const c=makeCandidate(t,id), turn=t.turns.find(t=>t.turnId.startsWith('request'));
  const start=turn.text.indexOf(literal);
  assert.ok(start>=0);
  Object.assign(c.priceLines[0],{quantity,quantityQuote:{turnId:turn.turnId,start,end:start+literal.length,text:literal},lineTotalPence:c.priceLines[0].unitPricePence*quantity});
  c.totalPence=c.priceLines[0].lineTotalPence;
  return c;
}
function assertBlocked(t, id) {
  const a=assembled(t,[id]);
  assert.ok(!a.outline.scopeLines.some(l=>l.itemId===id));
  assert.ok(!a.outline.priceLines.some(l=>l.itemId===id));
  const quantityQuestion=a.openQuestionIds.includes(`${id}_quantity`);
  assert.ok(a.openQuestionIds.includes(id) || quantityQuestion);
  assert.equal(a.route,'human');
  assert.equal(checkOutline(a.outline,t,rateCard,rules).pass,true);
  const result=checkOutline(makeCandidate(t,id),t,rateCard,rules);
  assert.ok(result.violations.some(v=>v.code===(quantityQuestion?'QUANTITY_UNSUPPORTED':'SCOPE_UNSUPPORTED')));
}

for(const [id,text,literal,quantity] of [
  ['contact_form','Our team needs 2 simple contact forms for enquiries.','2',2],
  ['landing_page','Please create two distinct landing pages for our branches.','two',2],
  ['gallery','We need three compact project galleries for the launch.','three',3],
  ['booking_link','Please add four separate booking links to the header.','four',4],
  ['contact_form','Add nineteen secure customer enquiry forms for the locations.','nineteen',19],
  ['handover','We require 2 short video handover sessions for the administrators.','2',2],
  ['landing_page','Could you build a landing page for our new workshop?','',1],
  ['gallery','We need a gallery to display recent work.','',1],
  ['contact_form','Add a contact form to our website.','',1]
]) test(`round4 cardinal or per-item default: ${text}`,()=>{
  const t=makeTranscript([text]), a=assembled(t,[id]), line=a.outline.priceLines[0];
  assert.equal(line?.itemId,id);assert.equal(line.quantity,quantity);
  assert.equal(line.lineTotalPence,rateCard.items.find(i=>i.id===id).unitPricePence*quantity);
  assert.equal(line.quantityQuote?.text || '',literal);
  if(literal) assert.equal(t.turns[1].text.slice(line.quantityQuote.start,line.quantityQuote.end),literal);
  assert.equal(checkOutline(a.outline,t,rateCard,rules).pass,true);
  assert.deepEqual(a.openQuestionIds,[]);
  assert.equal(assembled(t,[]).outline.scopeLines.length,0,'Jev still has to agree');
});

for(const [text,literal,n,id='contact_form'] of [
  ['By 12 March we need a contact form for enquiries.','12',12],
  ['At 2pm please add a contact form for customers.','2',2],
  ['Call 07700 900123 and add a contact form for enquiries.','900123',900123],
  ['Our budget is £350; we need a contact form for enquiries.','350',350],
  ['We expect 25% growth and need a contact form for customers.','25',25],
  ['We run 3 or 4 vans and need a contact form for the fleet.','4',4],
  ['We get 200 visitors and need a contact form for enquiries.','200',200],
  ['We have 12 pages on the old site and need a contact form.','12',12],
  ['Our 6 staff need a contact form to receive requests.','6',6],
  ['We need 3 weeks of setup and a contact form for enquiries.','3',3],
  ['Our top 10 gallery images are curated, so we need a gallery.','10',10,'gallery'],
  ['We need a gallery of 3 pages for our projects.','3',3,'gallery'],
  ['We need a contact form; 2 vans arrive tomorrow.','2',2],
  ['We expect 2 contact form submissions daily, and add a contact form.','2',2],
  ['We track 4 booking link clicks daily, and add a booking link.','4',4,'booking_link']
]) test(`round4 unrelated number leaves one item: ${text}`,()=>{
  const t=makeTranscript([text]), a=assembled(t,[id]);
  assert.deepEqual(quantityEvidence(text,id,rules),[]);
  assert.equal(a.outline.priceLines[0]?.quantity,1);
  assert.equal(a.outline.priceLines[0].quantityQuote,null);
  assert.equal(checkOutline(a.outline,t,rateCard,rules).pass,true);
  const result=checkOutline(planted(t,id,literal,n),t,rateCard,rules);
  assert.ok(result.violations.some(v=>v.code==='QUANTITY_UNSUPPORTED'));
});

for(const [id,text] of [
  ['landing_page','We need 4 landing page designs for a selection meeting.'],
  ['gallery','We need the top 8 gallery images edited for print.'],
  ['booking_link','Please add 3 booking link buttons to an existing page.'],
  ['contact_form','We need 2 contact form submissions for our records.'],
  ['booking_link','We need 5 booking link clicks in the report.']
]) test(`round4 compound nouns do not establish service scope: ${text}`,()=>assertBlocked(makeTranscript([text]),id));

for(const phrase of [
  '2 to 4','2-4','2 or 4','two to four','eleven or twelve','roughly 3','about 3',
  'around two','approximately four','up to 4','at least 3','maybe 4','a couple of','a few','a few secure','several'
]) test(`round4 ambiguous attached quantity is not priced: ${phrase}`,()=>{
  assertBlocked(makeTranscript([`Please add ${phrase} contact forms for the branches.`]),'contact_form');
});

test('round4 rate-card units control of-complement quantities',()=>{
  const t=makeTranscript(['We need a gallery of 3 pages for the branch.']);
  const card={...rateCard,items:rateCard.items.map(i=>i.id==='gallery'?{...i,unit:'pages'}:i)};
  const a=assembled(t,['gallery'],card);
  assert.equal(a.outline.priceLines[0].quantity,3);
  assert.equal(a.outline.priceLines[0].quantityQuote.text,'3');
  assert.equal(checkOutline(a.outline,t,card,rules).pass,true);
  const defaultCard=assembled(t,['gallery']);
  assert.equal(defaultCard.outline.priceLines[0].quantity,1);
});

const hedges=['possibly','maybe','perhaps','potentially','TBC','TBD','to be confirmed',
  'subject to cost','subject to budget','subject to approval','subject to sign-off','pending sign-off',
  'only if the workflow maintainer approves','if budget allows','depending on the price',"let’s see", "we’ll think about it",'not sure',
  'phase two','later','next year','park it','not this time','nice to have','down the road','in the spring','in 2028',
  'though we will see how the budget looks'];
for(const hedge of hedges) test(`round4 hedge blocks counted and count-free scope: ${hedge}`,()=>{
  for(const count of ['a','2']) {
    const t=makeTranscript([`We need ${count} contact form${count==='2'?'s':''} for enquiries, ${hedge}.`]);
    assertBlocked(t,'contact_form');
    // Cropping the citation cannot hide the trailing hedge.
    const candidate=makeCandidate(t,'contact_form');
    const quote=candidate.scopeLines[0].quote;
    quote.end=quote.text.indexOf(',');quote.text=quote.text.slice(0,quote.end);
    assert.ok(checkOutline(candidate,t,rateCard,rules).violations.some(v=>v.code==='SCOPE_UNSUPPORTED'));
  }
});
for(const text of [
  'We might need 2 contact forms for enquiries.',
  'We could add 2 contact forms for enquiries.',
  'Possibly we need a contact form for customers.',
  'We need 2 contact forms. Let us park the forms for now.',
  'We need 2 contact forms. Actually, hold that thought.'
]) test(`round4 leading and follow-up hedges: ${text}`,()=>assertBlocked(makeTranscript([text]),'contact_form'));

for(const answer of ['Perhaps, depending on the final cost.','TBC, awaiting approval.','Possibly; please add a gallery.',"We could, but let’s see.",'No thanks, we definitely won’t.']) {
  test(`round4 client answer qualifies studio question: ${answer}`,()=>{
    const t=makeTranscript(['We need 2 contact forms for enquiries.']);
    t.turns.push({turnId:'question',speaker:'Taylor Moss',text:'Should we include the contact forms in this proposal?'});
    t.turns.push({turnId:'answer',speaker:'Robin Vale',text:answer});
    assertBlocked(t,'contact_form');
  });
}

test('round4 explicit declines retain the existing E03 question policy',()=>{
  for(const decline of ['No thanks','We won’t','Definitely not']) {
    const t=makeTranscript([`${decline}: a gallery is unnecessary for this proposal.`]);
    assert.ok(extractEvidence(t,rateCard,rules).rejected.some(i=>i.itemId==='gallery'));
    assertBlocked(t,'gallery');
  }
});

test('round4 clause boundaries isolate other items, numbers and studio speculation',()=>{
  for(const text of [
    'We need 2 contact forms; perhaps add a gallery.',
    'We need 2 contact forms but might add a gallery.',
    'We need 2 contact forms, and perhaps add a gallery.',
    'We need 2 contact forms and then possibly add a gallery.',
    'Maybe add a gallery. We need 2 contact forms.',
    'We need 2 contact forms and a gallery of 6 pages.'
  ]) {
    const t=makeTranscript([text]),a=assembled(t,['contact_form']);
    assert.equal(a.outline.priceLines.find(i=>i.itemId==='contact_form')?.quantity,2,text);
    assert.equal(checkOutline(a.outline,t,rateCard,rules).pass,true,text);
  }
  const t=makeTranscript(['Please add 2 contact forms for enquiries.']);
  t.turns.at(-1).text='Perhaps we could add contact forms, subject to budget.';
  assert.equal(assembled(t,['contact_form']).outline.priceLines[0].quantity,2);
});

test('round4 pipeline remains safe when Jev accepts hedged items and unrelated counts',async()=>{
  const previous=process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED='true';
  try {
    for(const [text,expected] of [
      ['We need 2 contact forms, subject to approval.',null],
      ['We have 7 staff and need a contact form for enquiries.',1],
      ['Please add two simple contact forms for enquiries.',2],
      ['We need 2 to 3 contact forms for the branches.',null]
    ]) {
      const t=makeTranscript([text]);let calls=0;
      const res=await runProposalPipeline(t,{rateCard,requestRules:rules,apiKey:'mock-only',
        manifest:{enforce:true,approvedHashes:{[t.id]:computeTranscriptHash(t)}},
        fetchImpl:async()=>{calls++;return {ok:true,status:200,json:async()=>({model:'jev-1.14.0',answers:Object.fromEntries(rateCard.items.map(i=>[i.id,{type:'noul',noul:i.id==='contact_form'?0.99:0.01}]))})};}});
      assert.equal(calls,1);assert.ok(res.outline);assert.deepEqual(res.violations,[]);
      assert.equal(res.outline.priceLines[0]?.quantity ?? null,expected);
      assert.equal(res.route,expected===null?'human':'review');
    }
  } finally {if(previous===undefined)delete process.env.PROPOSAL_GENERATION_ENABLED;else process.env.PROPOSAL_GENERATION_ENABLED=previous;}
});
