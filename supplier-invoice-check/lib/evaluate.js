'use strict';
const {validateInput}=require('./input');
const {extractFields}=require('./extract');
const {extractBankCandidates,bankFingerprint}=require('./bank');
const {resolveSupplier,runClosedChecks,invoiceRefKey}=require('./checks');
const {runFloors}=require('./floors');
const {buildJudgeRequest,validateJudgeResponse}=require('./judge');
const {finalise}=require('./status');
const {safeFields,redactText,redactTrace}=require('./redact');
const policy=require('../config/policy.json');
function prepare(raw,{suppliers,history,hashKey,paused,trustedClientId}){
 const valid=validateInput(raw,trustedClientId);if(!valid.ok)return {ref:'invalid',fields:{},bankFingerprints:[],reasons:valid.reasons,complete:false};
 const bill=valid.bill;const ext=extractFields(bill,policy);const found=resolveSupplier(bill.clientId,bill.supplierName,bill.email.headers,{suppliers});
 // Preserve the original combined scan, including numeric runs spanning the
 // body/subject boundary; also require each field's labels to resolve alone.
 const pdfCandidates=extractBankCandidates(bill.pdfText);const emailCandidates=[...extractBankCandidates(bill.email.body+'\n'+bill.email.headers.subject),...extractBankCandidates(bill.email.body,{requireLabelledPair:true}),...extractBankCandidates(bill.email.headers.subject,{requireLabelledPair:true})];const candidates=[...pdfCandidates,...emailCandidates];
 const fingerprints=candidates.map(c=>bankFingerprint(c,hashKey,policy.keyVersion));const banks=fingerprints.filter(Boolean).filter((b,i,a)=>a.findIndex(x=>x.hash===b.hash)===i);
 const dedupeKey=invoiceRefKey(ext.fields.ref,hashKey);
 let reasons=[...ext.reasons,...found.reasons,...runFloors(bill,found.supplier,policy),...runClosedChecks(ext.fields,banks,found.supplier,history,policy,{invoiceRefKey:dedupeKey,hashKey,unpaired:fingerprints.includes(null),pdfBankCount:pdfCandidates.length,accountNames:ext.accountNames,clientNames:ext.clientNames})];
 if(!hashKey||!banks.length||fingerprints.includes(null))reasons.push('BANK_UNVERIFIED');
 const pdfBank=pdfCandidates.length===1?bankFingerprint(pdfCandidates[0],hashKey,policy.keyVersion):null;
 if(emailCandidates.some(c=>{const fp=bankFingerprint(c,hashKey,policy.keyVersion);return !fp||!pdfBank||fp.hash!==pdfBank.hash||fp.scheme!==pdfBank.scheme;}))reasons.push('BANK_UNVERIFIED');
 if(bill.modelBankClaim){const claim=bankFingerprint(bill.modelBankClaim,hashKey,policy.keyVersion);if(!claim||!pdfCandidates.some(c=>bankFingerprint(c,hashKey,policy.keyVersion)?.hash===claim.hash))reasons.push('BANK_DISAGREEMENT');}
 if(paused!=='false')reasons.push('PAUSED');
 const fields={...ext.fields,supplier:found.supplier?.supplierName||ext.fields.supplier||bill.supplierName};
 return {ref:redactText(bill.billId),fields:safeFields(fields),dedupeKey,supplierId:found.supplier?.supplierId||null,bankFingerprints:banks,reasons:[...new Set(reasons)].sort(),complete:ext.reasons.length===0&&bill.hasTextLayer,provenance:ext.provenance};
}
async function evaluate(input,options={}){
 const started=Date.now();const paused=()=>options.getPaused?options.getPaused():process.env.BILLCHECK_PAUSED;let prep={ref:'invalid',fields:{},bankFingerprints:[],reasons:[],complete:false};let judge=null,costUsd=0;
 function result(){const queueRow=finalise({...prep,judge,paused:paused()});return {queueRow,trace:redactTrace({...queueRow,model:judge?policy.model:null,durationMs:Date.now()-started,costUsd})};}
 try{
  if(!options.store?.transaction)throw Error('storage');
  return await options.store.transaction(async()=>{
   const valid=validateInput(input,options.trustedClientId);if(!valid.ok){prep.reasons=valid.reasons;return result();}
   const context=await options.store.read(input.clientId);
   prep=prepare(input,{...context,hashKey:options.hashKey,paused:paused(),trustedClientId:options.trustedClientId});
   if(!prep.reasons.length && prep.complete){
    if(!options.judge)prep.reasons.push('JUDGE_UNAVAILABLE');else try{const raw=await options.judge(buildJudgeRequest(input,policy));judge=validateJudgeResponse(raw,policy);}catch{prep.reasons.push('JUDGE_UNAVAILABLE');}
   }
   let out=result();
   try{await options.store.commit(out.queueRow,prep.supplierId,prep.dedupeKey);}catch{prep.reasons.push('STORAGE_ERROR');out=result();}
   return out;
  });
 }catch{prep.reasons.push('STORAGE_ERROR');return result();}
}
module.exports={evaluate,prepare};
