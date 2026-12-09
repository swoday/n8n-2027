'use strict';
const D=require('./decimal'),S=require('./schema'),{allocate,localStart}=require('./periods'),R=require('./rates'),G=require('./guards'),documents=require('./documents'),{resolveIdentity}=require('./approval');
const HOLDS=Object.freeze(['CONTRACT_RATE_MISMATCH','FX_OUTSIDE_BAND','MARGIN_BELOW_FLOOR','CAP_EXCEEDED','RATE_STALE','RATE_NONBUSINESS_DAY','RATE_MISSING','RATE_SOURCE_DOWN','DUPLICATE_TIMESHEET','BANK_CHANGED','SANCTIONS_COUNTRY','SNAPSHOT_CHANGED','FORMULA_INJECTION','CROSS_DOCUMENT_LEAK']);
function requiredLegs(sheets,contracts){const out=[];for(const t of sheets){const c=contracts[t.placementRef];for(const [a,b]of [[c.pay.rateCurrency,c.pay.payoutCurrency],[c.pay.rateCurrency,c.bill.currency],...(t.adjustments||[]).map(x=>[x.currency,c.pay.payoutCurrency])])if(a!==b)out.push(a,b);}return [...new Set(out)].filter(c=>c!=='EUR');}
function assess({run,policy,now,adapters,tx}){
 const reasons=[],flags=[],docs=[],documentLinks={},bound=[],sheets=Object.values(run.sheets),contracts={},starts=new Set(),instants=new Set(),creditTotals=new Map();
 if(run.contractRateMismatch)reasons.push('CONTRACT_RATE_MISMATCH');
 if(!sheets.length)throw Error('SCHEMA_INVALID');
 for(const t of sheets){const p=adapters.placement(t.placementRef);if(!p||p.contractorRef!==t.contractorRef)throw Error('SCHEMA_INVALID');const c=adapters.contract(t.placementRef,t.contractVersion);if(!c||c.contractVersion!==t.contractVersion)throw Error('SCHEMA_INVALID');S.contract(c,policy);contracts[t.placementRef]=c;}
 const needed=requiredLegs(sheets,contracts),rates=R.lock(run.quotes,adapters.secondSource(),policy,now,needed,needed.length?run.rateStatus:'ok');reasons.push(...rates.reasons);
 for(const t of sheets){const p=adapters.placement(t.placementRef),c=contracts[t.placementRef];const lines=allocate(t,c,t.periodRef),quantity=D.sum(lines.map(l=>l.quantityValue));
  for(const row of lines){const start=t.contractorRef+':'+localStart(row.start,c.periodTimezone),instant=t.contractorRef+':'+Date.parse(row.start);if(starts.has(start)||instants.has(instant))reasons.push('DUPLICATE_TIMESHEET');starts.add(start);instants.add(instant);}
  if(sheets.filter(s=>s.contractorRef===t.contractorRef&&s.attachment.sha256===t.attachment.sha256).length>1)reasons.push('DUPLICATE_TIMESHEET');
  const current=adapters.currentSheet?.(t.placementRef);if(current&&require('./snapshot').hash(current)!==require('./snapshot').hash(t)||adapters.sourceRevision&&adapters.sourceRevision(t.placementRef)!==t.revision)reasons.push('SNAPSHOT_CHANGED');
  const currentContract=adapters.currentContract?.(t.placementRef);if(currentContract&&require('./snapshot').hash(currentContract)!==require('./snapshot').hash(c))reasons.push('SNAPSHOT_CHANGED');
  for(const a of t.adjustments||[]){S.currency(a.currency,policy);D.parse(a.amount);const authority=resolveIdentity(a.authorisedBy,policy);if(!S.ref(a.reasonCode)||!S.ref(a.authorityRef)||!S.ref(a.reference)||!policy.approvers.allowListedApprovers.includes(authority)||authority===resolveIdentity(t.attestation.attachedBy,policy)||authority===run.preparerRef)throw Error('ADJUSTMENT_AUTHORITY_MISSING');run.participants=[...new Set([...(run.participants||[]),authority])];}
  for(const credit of t.creditNotes||[]){
   const original=tx.priorDocument(credit.originalDocumentRef,credit.originalVersion);
   if(!S.ref(credit.originalDocumentRef)||!Number.isSafeInteger(credit.originalVersion)||!S.ref(credit.authorityRef)||!original||original.type!=='client_invoice'||original.placementRef!==p.placementRef||original.clientRef!==p.clientRef||original.currency!==c.bill.currency||!/^\d{4}-\d{2}$/.test(original.periodRef||'')||!Number.isSafeInteger(original.contractVersion)||!/^\d+$/.test(original.totalMinorString||'')||BigInt(original.totalMinorString)<=0n)throw Error('CREDIT_LINK_MISSING');
   const historical=adapters.contract(p.placementRef,original.contractVersion);if(!historical||historical.contractVersion!==original.contractVersion||historical.bill.currency!==original.currency||historical.startDate.slice(0,7)>original.periodRef||historical.endDate&&historical.endDate.slice(0,7)<original.periodRef)throw Error('CREDIT_LINK_MISSING');
   if(!Array.isArray(credit.lines)||!credit.lines.length)throw Error('CREDIT_LINK_MISSING');
   let amount=0n;for(const l of credit.lines){const rate=D.parse(l.rate),line=D.mul(D.parse(l.quantity),rate),minor=D.quantize(line,policy.iso4217.minorUnits[original.currency]);if(D.cmp(line,D.rational(0))>=0||minor>=0n||D.cmp(rate,D.parse(historical.bill.rate))!==0)throw Error('CREDIT_LINK_MISSING');amount-=minor;}
   const key=original.ref+':'+original.version,total=(creditTotals.get(key)||0n)+amount;creditTotals.set(key,total);if(total+tx.creditsIssued(original.ref,original.version)>BigInt(original.totalMinorString))throw Error('CREDIT_LINK_MISSING');
  }
  if(t.statedRates&&(D.cmp(D.parse(t.statedRates.payRate),D.parse(c.pay.rate))!==0||D.cmp(D.parse(t.statedRates.billRate),D.parse(c.bill.rate))!==0||t.statedRates.currency!==c.pay.rateCurrency))reasons.push('CONTRACT_RATE_MISMATCH');
  if(D.cmp(quantity,D.parse(c.capUnitsPerPeriod))>0)reasons.push('CAP_EXCEEDED');
  const vault=adapters.vault(p.contractorRef);if(!vault||vault.changed)reasons.push('BANK_CHANGED');if(!vault||!/^\d{4}$/.test(vault.last4))throw Error('BANK_DETAIL_REJECTED');
  for(const party of [adapters.contractor(p.contractorRef),adapters.client(p.clientRef)]){if(!party)throw Error('SCHEMA_INVALID');if(policy.sanctions.closedCountryList.includes(party.countryCode)||policy.sanctions.closedRegionList.includes(party.regionCode))reasons.push('SANCTIONS_COUNTRY');if(G.bankInput(party,policy))throw Error('BANK_DETAIL_REJECTED');if(G.formula(party.displayName))reasons.push('FORMULA_INJECTION');}
  if(tx.duplicate(t.attachment.sha256,p.contractorRef,t.periodRef,run.runRef))reasons.push('DUPLICATE_TIMESHEET');
  if(t.sheet.rows.some(r=>G.formula(r.description))||(t.creditNotes||[]).some(x=>x.lines.some(l=>G.formula(l.description))))reasons.push('FORMULA_INJECTION');
  for(const [type,override]of Object.entries(t.templateOverrides||{})){const fields=require('../config/document-fields.json')[type];if(!fields||!Array.isArray(override.extraFields)||override.extraFields.some(f=>!fields.fields.includes(typeof f==='string'?f:f.name)))reasons.push('CROSS_DOCUMENT_LEAK');}
  bound.push({placementRef:p.placementRef,contract:c,timesheet:t,vaultVersion:vault.version,sourceRevision:adapters.sourceRevision?.(t.placementRef)??t.revision});
  if(rates.reasons.length)continue;
  const gross=D.mul(quantity,D.parse(c.pay.rate)),adjusted=D.add(D.mul(gross,R.cross(c.pay.rateCurrency,c.pay.payoutCurrency,rates.quotes)),D.sum((t.adjustments||[]).map(a=>D.mul(D.parse(a.amount),R.cross(a.currency,c.pay.payoutCurrency,rates.quotes)))));
  if(D.cmp(adjusted,D.rational(0))<0)throw Error('DEDUCTIONS_EXCEED_GROSS');
  const bill=D.mul(quantity,D.parse(c.bill.rate)),payInBill=D.mul(gross,R.cross(c.pay.rateCurrency,c.bill.currency,rates.quotes));
  if(D.cmp(D.sub(bill,payInBill),D.mul(D.parse(c.marginFloor||policy.margin.defaultFloor),bill))<0)reasons.push('MARGIN_BELOW_FLOOR');
  if(!reasons.includes('FORMULA_INJECTION')&&!reasons.includes('CROSS_DOCUMENT_LEAK')){
   const version=run.amendments[t.placementRef]||1;const projected=documents.project({timesheet:t,contract:c,placement:p,lines,quotes:rates.quotes,policy,last4:vault.last4,version});docs.push(...projected);
   // Linkage and contract provenance stay in internal ledger records, never in
   // customer projections or a broadened document field allow-list.
   for(const doc of projected)if(doc.type==='client_invoice')documentLinks[doc.ref+':'+doc.version]={contractVersion:c.contractVersion};else if(doc.type==='client_credit_note')documentLinks[doc.ref+':'+doc.version]={originalDocumentRef:t.creditNotes[0].originalDocumentRef,originalVersion:t.creditNotes[0].originalVersion};
   const inv=projected.find(d=>d.type==='client_invoice'),prior=adapters.priorPeriods().filter(x=>x.placementRef===p.placementRef&&x.currency===inv.currency).sort((a,b)=>b.periodRef.localeCompare(a.periodRef))[0];
   if(!prior||BigInt(prior.clientInvoiceTotalMinor)===0n)flags.push('VARIANCE_NOT_COMPARABLE');else if(D.cmp(D.div(D.abs(D.rational(BigInt(inv.totalMinorString)-BigInt(prior.clientInvoiceTotalMinor))),D.rational(prior.clientInvoiceTotalMinor)),D.parse(policy.variance.threshold))>0)flags.push('VARIANCE_FLAG');
  }
 }
 return {reasons:[...new Set(reasons)],flags:[...new Set(flags)],documents:docs,documentLinks,bound,rates};
}
module.exports={HOLDS,assess,requiredLegs};
