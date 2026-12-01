'use strict';
const {normaliseText}=require('./extract');
const crypto=require('node:crypto');
function normaliseInvoiceRef(ref){return normaliseText(ref).toUpperCase().replace(/^(?:INVOICE|INV)[\s:#-]*/,'').replace(/[\s/#:_-]/g,'');}
function invoiceRefKey(ref,hashKey){const value=normaliseInvoiceRef(ref);return value&&typeof hashKey==='string'&&hashKey?'invref-hmac-v1:'+crypto.createHmac('sha256',hashKey).update('invoice-ref:'+value).digest('hex'):null;}
function same(a,b){return normaliseText(a).replace(/\s+/g,' ').trim()===normaliseText(b).replace(/\s+/g,' ').trim();}
function resolveSupplier(clientId,supplierName,headers,store){const list=store.suppliers.filter(s=>s.clientId===clientId && [s.supplierName,...s.aliases].some(a=>same(a,supplierName)));if(list.length!==1)return {reasons:['UNKNOWN_SUPPLIER']};const supplier=list[0];return {supplier,reasons:supplier.approvedSenderEmails.some(e=>same(e,headers.from))?[]:['SENDER_UNVERIFIED']};}
function runClosedChecks(fields,banks,supplier,history,policy,extra={}) {
 const r=[];if(!supplier)return r;
 if(fields.ref && history.some(h=>{
  if(h.clientId!==supplier.clientId||h.supplierId!==supplier.supplierId)return false;
  const stored=h.invoiceRef||h.ref;
  // Existing seeded references are normalised and hashed before comparison.
  const storedKey=/^invref-hmac-v1:[a-f0-9]{64}$/.test(stored||'')?stored:invoiceRefKey(stored,extra.hashKey);
  return extra.invoiceRefKey?storedKey===extra.invoiceRefKey:normaliseInvoiceRef(stored)===normaliseInvoiceRef(fields.ref);
 }))r.push('DUPLICATE');
 if([fields.netPence,fields.vatPence,fields.totalPence].every(Number.isSafeInteger)&&fields.netPence+fields.vatPence!==fields.totalPence)r.push('TOTAL_MISMATCH');
 if(fields.vatRate!==null && !policy.vatRates.includes(fields.vatRate))r.push('VAT_RATE');
 if(fields.vatRate!==null && Number.isSafeInteger(fields.netPence)&&Number.isSafeInteger(fields.vatPence)&&Math.round(fields.netPence*fields.vatRate/100)!==fields.vatPence)r.push('TOTAL_MISMATCH');
 if(!policy.currencies.includes(fields.currency))r.push('UNSUPPORTED');
 if(!Number.isSafeInteger(supplier.usualAmountPence)||supplier.usualAmountPence<=0)r.push('MISSING_FIELD');else if(fields.totalPence>supplier.usualAmountPence*2)r.push('AMOUNT_DRIFT');
 if(!banks.length||extra.unpaired||!extra.pdfBankCount||extra.pdfBankCount>1)r.push('BANK_UNVERIFIED');
 if(banks.some(b=>!supplier.bankFingerprints.some(s=>s.scheme===b.scheme&&s.hash===b.hash&&s.keyVersion===b.keyVersion)))r.push('BANK_CHANGED');
 if(extra.accountNames?.some(n=>!same(n,supplier.accountName||supplier.supplierName)))r.push('ACCOUNT_NAME_CHANGED');
 if(!extra.accountNames?.length)r.push('BANK_UNVERIFIED');
 if(extra.clientNames?.length!==1||!same(extra.clientNames[0],supplier.clientName))r.push('MISSING_FIELD');
 if(fields.supplier && ![supplier.supplierName,...supplier.aliases].some(a=>same(a,fields.supplier)))r.push('UNKNOWN_SUPPLIER');
 return [...new Set(r)];
}
module.exports={normaliseInvoiceRef,invoiceRefKey,resolveSupplier,runClosedChecks,same};
