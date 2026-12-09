'use strict';
const {hash}=require('./snapshot'),D=require('./decimal'),G=require('./guards');
const ref=s=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/.test(s);
function keys(x,allowed){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!allowed.includes(k)))throw Error('SCHEMA_INVALID');}
function currency(c,policy){if(typeof c!=='string'||!Object.hasOwn(policy.iso4217.minorUnits,c))throw Error('CURRENCY_CODE_NONCANONICAL');return c;}
function contract(c,policy){if(!c||!['hour','day'].includes(c.unit)||c.cycle!=='calendar_month'||!/^\d{4}-\d{2}-\d{2}$/.test(c.startDate))throw Error('SCHEMA_INVALID');for(const s of [c.pay?.rateCurrency,c.pay?.payoutCurrency,c.bill?.currency])currency(s,policy);for(const n of [c.pay.rate,c.bill.rate,c.capUnitsPerPeriod,c.marginFloor])if(D.cmp(D.parse(n),D.rational(0))<0)throw Error('NUMERIC_GRAMMAR_INVALID');return c;}
function sheet(t,actor){
 keys(t,['timesheetRef','placementRef','contractorRef','periodRef','contractVersion','unit','revision','sheet','attachment','attestation','adjustments','creditNotes','templateOverrides','statedRates','note']);
 if(!t||![t.timesheetRef,t.placementRef,t.contractorRef,t.periodRef].every(ref)||!Number.isSafeInteger(t.contractVersion)||!Number.isSafeInteger(t.revision)||!Array.isArray(t.sheet?.rows)||!t.sheet.rows.length||!t.sheet.meta||t.attestation?.attachedBy!==actor||!ref(t.attestation?.clientApprovalRef))throw Error('SCHEMA_INVALID');
 if(t.attachment?.mediaType!=='application/json'||t.attachment?.sha256!==hash(t.sheet))throw Error('ATTACHMENT_HASH_INVALID');
 keys(t.sheet,['meta','rows']);keys(t.sheet.meta,['locale','hiddenRows','filteredRows','mergedRanges','formulaCells']);keys(t.attachment,['filename','mediaType','sha256']);keys(t.attestation,['attachedBy','clientApprovalRef']);
 const m=t.sheet.meta;if(!['hiddenRows','filteredRows','mergedRanges','formulaCells'].every(k=>Array.isArray(m[k])))throw Error('SCHEMA_INVALID');
 if(m.formulaCells.length||t.sheet.rows.some(r=>r.formula||r.quantityCellType==='formula'))throw Error('FORMULA_CELL_PRESENT');
 if(m.hiddenRows.length||m.filteredRows.length)throw Error('SHEET_INCOMPLETE_VIEW');if(m.mergedRanges.length)throw Error('SHEET_MERGED_CELLS');
 for(const r of t.sheet.rows){keys(r,['start','quantity','quantityCellType','description','formula']);if(!['number','text'].includes(r.quantityCellType)||!Number.isFinite(Date.parse(r.start))||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(r.start)||typeof r.description!=='string'||new Date(r.start.slice(0,10)).toISOString().slice(0,10)!==r.start.slice(0,10))throw Error('SCHEMA_INVALID');if(D.cmp(D.parse(r.quantity,m.locale),D.rational(0))<0)throw Error('NUMERIC_GRAMMAR_INVALID');}
 const starts=t.sheet.rows.map(r=>Date.parse(r.start));if(new Set(starts).size!==starts.length)throw Error('DUPLICATE_TIMESHEET');
 for(const a of t.adjustments||[])if(!ref(a.reasonCode))throw Error(G.formula(a.reasonCode)?'FORMULA_INJECTION':'SCHEMA_INVALID');
 return t;
}
function parse(envelope,policy){const errors=[];try{if(!envelope||!ref(envelope.payload?.runRef)||!ref(envelope.action)||!ref(envelope.path))throw Error('SCHEMA_INVALID');if(G.bankInput(envelope.payload,policy))throw Error('BANK_DETAIL_REJECTED');keys(envelope,['id','path','action','actor','payload','rawBody','headers']);const fields={attach:['timesheet','amendment'],lock:['periodRef','placementRefs'],draft:[],rerun:[],void:['reasonCode'],contract_update:['placementRef','contractVersion','changes'],rate_update:envelope.path==='manual_rate_entry'?['legs']:['requestLegs'],approve:['workspaceId','appId','userId','actionId','nonce','approvalToken','comment','verified','signatureValid']};keys(envelope.payload,['runRef',...(fields[envelope.action]||[])]);}catch(e){errors.push(e.message);}return {ok:!errors.length,value:envelope,errors};}
module.exports={parse,sheet,contract,currency,ref,keys};
