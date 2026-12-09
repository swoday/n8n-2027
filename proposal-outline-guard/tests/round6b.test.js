'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {extractEvidence,quantityEvidence}=require('../lib/evidence');
const {assembleOutline,checkOutline}=require('../lib');
const {rateCard,rules,makeTranscript,makeCandidate}=require('../scripts/probe-round1');
function assembled(texts,ids) {
  const t=makeTranscript(Array.isArray(texts)?texts:[texts]);
  const a=assembleOutline(t,rateCard,{acceptedIds:ids},extractEvidence(t,rateCard,rules),rules);
  const v=checkOutline(a.outline,t,rateCard,rules);
  assert.equal(v.pass,true,JSON.stringify(v));
  return {t,a};
}
function planted(t,id,n,literal=null) {
  const c=makeCandidate(t,id),line=c.priceLines[0];
  const turn=t.turns.find(t=>literal!==null && t.text.includes(literal)) || t.turns[1];
  const start=literal===null?-1:turn.text.indexOf(literal);
  Object.assign(line,{quantity:n,quantityQuote:literal===null?null:{turnId:turn.turnId,start,end:start+literal.length,text:literal},lineTotalPence:line.unitPricePence*n});
  c.totalPence=line.lineTotalPence;
  return c;
}
function held(texts,id,quantity=false) {
  const {t,a}=assembled(texts,[id]);
  assert.deepEqual(a.outline.priceLines,[]);assert.deepEqual(a.outline.scopeLines,[]);
  if(quantity) assert.deepEqual(a.openQuestionIds,[`${id}_quantity`]);
  else assert.ok(a.openQuestionIds.includes(id));
  assert.equal(a.route,'human');
  // A fabricated singular default and every source numeral must be rejected.
  const candidates=[planted(t,id,1)];
  for(const turn of t.turns.filter(t=>t.turnId.startsWith('request'))) {
    for(const m of turn.text.matchAll(/\b\d+\b/g)) candidates.push(planted(t,id,Number(m[0]),m[0]));
  }
  for(const c of candidates) {
    if(quantity) {
      const turn=t.turns.filter(t=>t.turnId.startsWith('request')).at(-1);
      c.scopeLines[0].quote={turnId:turn.turnId,start:0,end:turn.text.length,text:turn.text};
    }
    const v=checkOutline(c,t,rateCard,rules);
    assert.equal(v.pass,false,JSON.stringify(c));
    assert.ok(v.violations.some(v=>v.code===(quantity?'QUANTITY_UNSUPPORTED':'SCOPE_UNSUPPORTED')),JSON.stringify(v));
  }
  return {t,a};
}

// HIGH 1: review duplicate, split and aliases, plus ten builder mutations.
const duplicateCases=[
  ['review duplicate contact form','We need 1 contact form.','contact_form',[1,1]],
  ['review duplicate landing pages','We need 3 landing pages.','landing_page',[3,3]],
  ['review split count','We need 3 contact forms.','contact_form',[1,2]],
  ['review alias duplicate','We need a gallery. Please add a photo portfolio gallery.','gallery',[1,1]],
  ['three copies','We need 2 contact forms.','contact_form',[2,2,2]],
  ['split reversed','We need 3 landing pages.','landing_page',[2,1]],
  ['split equal halves','We need 4 booking links.','booking_link',[2,2]],
  ['copy package','We need 1 copy editing.','copy_edit',[1,1]],
  ['survey repeat','We need 1 site survey.','survey',[1,1]],
  ['handover repeat','We need 1 video handover session.','handover',[1,1]],
  ['logo repeat','We need 1 logo refresh.','logo_refresh',[1,1]],
  ['analytics repeat','We need 1 visitor tracking.','analytics_setup',[1,1]],
  ['different contact aliases','We need a contact form. Please add an enquiry form.','contact_form',[1,1]],
  ['different booking aliases','We need a booking link. Please add a booking button.','booking_link',[1,1]]
];
for(const [name,text,id,counts] of duplicateCases) test(`round6b HIGH1 ${name}`,()=>{
  const {t,a}=assembled(text,[id]);assert.equal(a.outline.priceLines.length,1);
  const c=structuredClone(a.outline),base=c.priceLines[0];
  c.priceLines=counts.map(quantity=>({...base,quantity,lineTotalPence:base.unitPricePence*quantity}));
  if(name.includes('alias')) {
    const turn=t.turns[1],start=turn.text.indexOf('Please');
    c.scopeLines[0].quote={turnId:turn.turnId,start,end:turn.text.length,text:turn.text.slice(start)};
  }
  c.totalPence=c.priceLines.reduce((s,l)=>s+l.lineTotalPence,0);
  const v=checkOutline(c,t,rateCard,rules);
  assert.equal(v.pass,false);assert.ok(v.violations.some(v=>v.code==='ITEM_DUPLICATE' && v.path==='priceLines[1].itemId'));
});
test('round6b HIGH1 price and scope lines must correspond both ways',()=>{
  const {t,a}=assembled('We need 1 contact form and a gallery.',['contact_form','gallery']);
  for(const field of ['scopeLines','priceLines']) {
    const c=structuredClone(a.outline);c[field].pop();
    assert.equal(checkOutline(c,t,rateCard,rules).pass,false);
  }
});

const externalCounts=[
  ['Last year we built 3 landing pages. We need a landing page now.','landing_page'],
  ["We've got 3 landing pages and we need a landing page for boilers.",'landing_page'],
  ['We have got 2 galleries already, please add a gallery.','gallery'],
  ['Previously the studio delivered 5 contact forms. Please add a contact form.','contact_form'],
  ['The archive contains 6 galleries; we need a gallery.','gallery'],
  ['Yesterday we published 4 booking links, please add a booking link.','booking_link'],
  ['We used 2 site surveys last month. We need a site survey.','survey'],
  ['Two contact forms exist. Please add a contact form.','contact_form'],
  ['We own 3 galleries and we require a gallery.','gallery'],
  ['The contractor built 7 landing pages but we need a landing page.','landing_page'],
  ['There were four contact forms. Please add a contact form.','contact_form'],
  [['We launched 3 galleries yesterday.','Please add a gallery.'],'gallery'],
  ['The records show 2 booking links. Please add a booking link.','booking_link'],
  ['We built 3 landing pages and need a landing page.','landing_page'],
  ['Last year 3 landing pages went live. We need a landing page.','landing_page'],
  ['We built 3 landing pages and add a landing page please.','landing_page'],
  ['We built 3 landing pages plus we need a landing page.','landing_page']
];
for(const [text,id] of externalCounts) test(`round6b HIGH2 counted nonrequest: ${text}`,()=>held(text,id,true));

const corrections=[
  [['We need 2 contact forms.','Actually make it 4.'],'contact_form'],
  ['We need 2 contact forms, sorry, I mean 4.','contact_form'],
  [['Please add 1 contact form.','Make that two.'],'contact_form'],
  [['Please add a gallery.','Actually, scrap that.'],'gallery'],
  [['Please add a gallery.','Hmm, forget it.'],'gallery'],
  [['Please add a gallery.',"Let's not bother."],'gallery'],
  [['Please add a gallery.','On second thoughts, leave the gallery.'],'gallery'],
  ['We need a gallery and a booking link. Actually just the gallery.','booking_link'],
  ['We need a gallery and a booking link but only the gallery for now.','booking_link'],
  ['We need everything except the gallery.','gallery'],
  [['We need 3 landing pages.','I mean five.'],'landing_page'],
  ['Please add a booking link. Actually make that three.','booking_link'],
  [['Please add a gallery.','Sorry about that, scrap it.'],'gallery'],
  [['Please add a site survey.','On second thought, leave it.'],'survey'],
  [['Please add 2 contact forms.','I changed my mind.'],'contact_form'],
  ['Please add a gallery and a contact form, just the gallery.','contact_form'],
  ['We need a gallery and copy editing but only copy editing.','gallery'],
  ['We need everything apart from a booking link.','booking_link'],
  ['We need everything other than a gallery.','gallery'],
  [['Please add a gallery.','We should forget that.'],'gallery']
];
for(const [text,id] of corrections) test(`round6b HIGH3 correction: ${text}`,()=>held(text,id));
test('round6b HIGH3 later named request after retraction remains priceable',()=>{
  const {a}=assembled('We need a logo refresh. Actually scratch the logo, what we really need is 1 copy editing.',['logo_refresh','copy_edit']);
  assert.deepEqual(a.outline.priceLines.map(l=>[l.itemId,l.quantity]),[['copy_edit',1]]);
  assert.deepEqual(a.openQuestionIds,['logo_refresh']);
});

const approximations=[
  'Please add 3 contact forms more or less.',
  'Please add 3 contact forms, more or less.',
  'Please add 3 contact forms at a guess.',
  'Please add 3 contact forms, at a guess.',
  'Please add 3 contact forms ballpark.',
  'Please add 3 contact forms, ballpark.',
  'We need a contact form or two.',
  'We need a contact form for each branch.',
  'We need 3 x 2 contact forms.',
  'Please add two contact forms, ballpark.',
  'Please add one contact form or two.',
  'We need a contact form per depot.',
  'Please add a contact form for each homeowner.',
  'We need 2 × 4 contact forms.',
  'We need two x three contact forms.',
  'Please add 4 secure contact forms, at a guess.',
  'Please add contact forms x 3, more or less.',
  'Please add 2 contact forms per office.',
  'Please add a contact form, or two.'
];
for(const text of approximations) test(`round6b HIGH4 quantity approximation: ${text}`,()=>{
  held(text,'contact_form',true);assert.deepEqual(quantityEvidence(text,'contact_form',rules),[]);
});
const hedges=[
  'finances allowing','cash flow permitting',"we'll sleep on it","I'll get back to you", "I'll get back to you on that",
  "I'm on the fence",'on the wishlist','worth considering','open to persuasion','my wife has the final say',
  'funds permitting','finances permitting','cash flow allowing','funds allowing','our partner has the final say',
  'the boss has the final say','the board has the final say',"we’ll sleep on it","I’ll get back to you on that"
];
for(const hedge of hedges) test(`round6b HIGH4 item hedge: ${hedge}`,()=>{
  for(const separator of [', ',' but ',' ']) held(`Please add a gallery${separator}${hedge}.`,'gallery');
  const {a}=assembled(`Please add a gallery, ${hedge}; we need 1 copy editing.`,['gallery','copy_edit']);
  assert.deepEqual(a.outline.priceLines.map(l=>l.itemId),['copy_edit']);
});
test('round6b HIGH4 last thing we need',()=>held('A gallery is the last thing we need.','gallery'));

const controls=[
  ['We really need 2 contact forms for enquiries.','contact_form',2],
  ['We need 1 photo portfolio gallery for recent jobs.','gallery',1],
  ['Please add 3 simple secure contact forms.','contact_form',3],
  ['We need a gallery because funds permitting we might expand.','gallery',1],
  ['Please add a gallery so that my wife has the final say on photos.','gallery',1],
  ['Please add a gallery because we will sleep on it afterwards.','gallery',1],
  ['We need a contact form for three homeowners.','contact_form',1],
  ['With two grand available we need 2 contact forms.','contact_form',2],
  ['After ten years we need a landing page.','landing_page',1],
  ['Please add 2 contact forms, with spam protection.','contact_form',2],
  ['Please add a gallery, to display our completed projects.','gallery',1],
  ['We need 2 contact forms because customers might ask questions.','contact_form',2],
  ['Please add 3 separate booking links to the header.','booking_link',3],
  ['We need a gallery for the three branches with finished work.','gallery',1],
  ['We need 1 copy editing, on the about page.','copy_edit',1]
];
for(const [text,id,n] of controls) test(`round6b plain control: ${text}`,()=>{
  const {a}=assembled(text,[id]);assert.deepEqual(a.openQuestionIds,[]);
  assert.deepEqual(a.outline.priceLines.map(l=>[l.itemId,l.quantity]),[[id,n]]);assert.equal(a.route,'review');
});
test('round6b workflow parity covers corrections and counted context',()=>{
  const wf=JSON.parse(fs.readFileSync(path.join(__dirname,'../workflow.json'),'utf8'));
  const run=(name,input)=>new Function('require','$input',wf.nodes.find(n=>n.name===name).parameters.jsCode)(require,{item:{json:input}})[0].json;
  for(const texts of [externalCounts[0][0],corrections[0][0],approximations[0],`Please add a gallery, funds permitting; we need 1 copy editing.`]) {
    const ids=['landing_page','contact_form','gallery','copy_edit'];
    const {t,a}=assembled(texts,ids), output=run('Assemble outline',{transcript:t,decisions:{acceptedIds:ids}});
    assert.deepEqual(output.outline,a.outline);
    assert.equal(run('Validate outline',output).validatorPass,true);
  }
});
