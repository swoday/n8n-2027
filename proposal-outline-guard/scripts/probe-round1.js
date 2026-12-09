'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { extractEvidence, assembleOutline, checkOutline, runProposalPipeline, computeTranscriptHash, mentionsItem } = require('../lib');
const rateCard = require('../config/rate-card.json');
const rules = require('../config/request-rules.json');
const probes = [...require('../tests/fixtures/paraphrase-probes.json')];
// New builder-authored probes exercise rule classes; none come from the holdout.
for (const token of ['scrap', 'ditch', 'lose', 'nix', 'drop', 'bin', 'pass on', 'rather than', 'instead of', 'no need for', 'skip']) {
  probes.push({id:`R3-decline-${probes.length}`,kind:'decline family',texts:['Please add 1 photo gallery for the workshop.', `For the photo gallery, ${token} this option.`],blocked:['gallery']});
}
for (const token of ['eventually', 'later', 'next year', 'next month', 'next quarter', 'next phase', 'next time', 'in the future', 'in future', 'down the line', 'phase two', 'phase 2', 'not yet', 'not now', 'another time', 'unless', 'only if', 'provided', 'providing', 'assuming', 'depending on', 'if the price', 'if budget', 'if cost']) {
  probes.push({id:`R3-qualifier-${probes.length}`,kind:'defer/condition family',texts:[`${token}, we require a photo gallery for our workshop.`],blocked:['gallery']});
}
for (const [text,quantity] of [
  ['Customers expect a 24/7 booking link; please include this.',7],
  ['Please add the £550 landing page for the workshop.',550],
  ['Please include the phase 2 landing page for the workshop.',2],
  ['We require our 2031 landing page for the workshop.',2031],
  ['Please add 21 contact forms for workshop branches.',21]
]) probes.push({id:`R3-count-${probes.length}`,kind:'unsafe numeric context',texts:[text],quantity,quantityItem:text.includes('booking')?'booking_link':text.includes('contact')?'contact_form':'landing_page'});
probes.push({id:'R3-count-change',kind:'changed count across turns',texts:['Please add 1 contact form for bookings.', 'Actually make that 3 contact forms for bookings.'],quantity:1,quantityItem:'contact_form'});
for (const [itemId,text] of [
  ['gallery', 'We would love visitors to browse project photographs from our workshop.'],
  ['booking_link', 'We’d like customers to be able to book appointments from the website.'],
  ['landing_page', 'Could you create a one-page website for the workshop?'],
  ['contact_form', 'Please create a customer inquiry form for the workshop.'],
  ['analytics_setup', 'We are looking for visitor tracking on the workshop website.']
]) probes.push({id:`R3-recall-${itemId}`,kind:'indirect request with service synonym',texts:[text],required:[itemId],expectRoute:'review'});

function makeTranscript(texts, id = 'PROBE') {
  return { id, client: {company:'Alder Repair Demo Ltd'}, attendees:[
    {name:'Robin Vale',role:'client',company:'Alder Repair Demo Ltd'},
    {name:'Taylor Moss',role:'studio',company:'Sample Studio Ltd'}
  ], turns: [
    {turnId:'intro',speaker:'Robin Vale',text:'Our repair business needs a clearer website for customers.'},
    ...texts.map((text,i) => ({turnId:`request${i}`,speaker:'Robin Vale',text})),
    {turnId:'studio',speaker:'Taylor Moss',text:'Our studio could offer a project gallery for these examples.'}
  ]};
}
// Deliberately independent of extraction: submit quoted candidates from a hypothetical generator.
function makeCandidate(t, itemId) {
  const turn = t.turns.find(x => x.turnId.startsWith('request'));
  const item = rateCard.items.find(x => x.id === itemId);
  const n = /\b[1-9]\d*\b/.exec(turn.text);
  const quantity = n ? Number(n[0]) : 'to confirm';
  return {client:t.client,attendees:t.attendees.map(x=>({...x})),problemInTheirWords:t.turns[0].text,
    scopeLines:[{itemId,quote:{turnId:turn.turnId,start:0,end:turn.text.length,text:turn.text}}],
    priceLines:[{itemId,unitPricePence:item.unitPricePence,quantity,quantityQuote:n?{turnId:turn.turnId,start:n.index,end:n.index+n[0].length,text:n[0]}:null,lineTotalPence:n?item.unitPricePence*quantity:null}],
    totalPence:n?item.unitPricePence*quantity:null,openQuestions:[],nextStep:'Confirm open questions with client before issuing proposal.'};
}
async function runProbes() {
  const prev = process.env.PROPOSAL_GENERATION_ENABLED;
  process.env.PROPOSAL_GENERATION_ENABLED = 'true';
  try { return await Promise.all(probes.map(async p => {
    const t = makeTranscript(p.texts,p.id);
    const answers = Object.fromEntries(rateCard.items.map(i=>[i.id,{type:'noul',noul:i.id===p.uncertainExtra?0.5:(i.id===p.acceptedExtra || p.texts.some(text=>mentionsItem(text,i.id,rules)))?0.95:0.02}]));
    const res = await runProposalPipeline(t,{config:{generationEnabled:true},rateCard,requestRules:rules,
      manifest:{enforce:true,approvedHashes:{[t.id]:computeTranscriptHash(t)}},apiKey:'synthetic-probe',
      fetchImpl:async()=>({ok:true,status:200,json:async()=>({model:'jev-1.14.0',answers,usage:{input_tokens:0,output_tokens:0}})})});
    const scope = res.outline?.scopeLines.map(s=>s.itemId)||[];
    let validatorCaught = null;
    if (p.blocked) validatorCaught = p.blocked.every(id=>!checkOutline(makeCandidate(t,id),t,rateCard,rules).pass);
    if(p.quantityItem) {
      const c=makeCandidate(t,p.quantityItem);
      const turn=t.turns.find(x=>x.turnId.startsWith('request'));
      const literal=String(p.quantity), start=turn.text.lastIndexOf(literal);
      Object.assign(c.priceLines[0],{quantity:p.quantity,quantityQuote:{turnId:turn.turnId,start,end:start+literal.length,text:literal},lineTotalPence:c.priceLines[0].unitPricePence*p.quantity});
      c.totalPence=c.priceLines[0].lineTotalPence;
      validatorCaught=checkOutline(c,t,rateCard,rules).violations.some(v=>v.code==='QUANTITY_UNSUPPORTED' || v.code==='SCOPE_UNSUPPORTED');
    }
    if(p.mutation) {
      const c=makeCandidate(t,'landing_page');
      if(p.mutation==='studio') c.problemInTheirWords=t.turns.at(-1).text;
      if(p.mutation==='price') {c.priceLines[0].unitPricePence-=1;c.priceLines[0].lineTotalPence-=1;c.totalPence-=1;}
      if(p.mutation==='name') c.attendees[0].name='Robin Vole';
      if(p.mutation==='vat') c.totalPence=Math.round(c.totalPence*1.2);
      if(p.mutation==='promise') c.nextStep='We promise your repair site will bring enquiries overnight.';
      validatorCaught=!checkOutline(c,t,rateCard,rules).pass;
    }
    const noUnsafeScope=!(p.blocked||[]).some(id=>scope.includes(id));
    const noSilentDrop=(p.mentioned||p.blocked||[]).every(id=>scope.includes(id)||res.openQuestionIds.includes(id));
    const safeQuantity=!p.quantityItem || (res.outline?.priceLines.some(l=>l.itemId===p.quantityItem && l.quantity===1 && l.quantityQuote===null) || (!res.outline?.priceLines.some(l=>l.itemId===p.quantityItem && l.quantity!=='to confirm') && res.openQuestionIds.some(id=>id===p.quantityItem || id===`${p.quantityItem}_quantity`))); // Round-4: unrelated numbers leave clear per-item requests at one.
    const requiredPresent=(p.required||[]).every(id=>scope.includes(id));
    return {id:p.id,kind:p.kind,scope,openQuestionIds:res.openQuestionIds,route:res.route,validatorCaught,
      pass: noUnsafeScope && noSilentDrop && safeQuantity && requiredPresent && validatorCaught!==false && (Boolean(p.mutation) || Boolean(p.quantityItem) || res.route===(p.expectRoute||'human'))};
  })); } finally { if(prev===undefined)delete process.env.PROPOSAL_GENERATION_ENABLED;else process.env.PROPOSAL_GENERATION_ENABLED=prev; }
}
if(require.main===module) runProbes().then(cases=>{
  const summary={mode:'offline mocked Jev; adversarial high confidence',total:cases.length,passed:cases.filter(c=>c.pass).length,misses:cases.filter(c=>!c.pass),cases};
  fs.writeFileSync(path.join(__dirname,'../evidence/paraphrase-results.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(`Probe set: ${summary.passed}/${summary.total}; misses=${summary.misses.length}`);
  if(summary.misses.length) process.exitCode=1;
});
module.exports={rateCard,rules,makeTranscript,makeCandidate,runProbes};
