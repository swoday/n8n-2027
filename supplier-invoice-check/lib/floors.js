'use strict';
const {normaliseText}=require('./extract');
function english(text,kind){
 const t=normaliseText(text);
 if(!t.trim()||/[^\u0000-\u024f\u2000-\u206f£€]/u.test(t))return false;
 if(/\b(bonjour|veuillez|facture|reglement|rechnung|lieferant|kunde|rechnungsnummer|mehrwertsteuer|factura|proveedor|cliente|importe|prosimy|pour|merci|konto|ibanwechsel)\b/.test(t))return false;
 return kind==='pdf'?/\b(invoice|credit|statement|reminder)\b/.test(t)&&/\b(net|vat|total)\b/.test(t):/\b(please|attached|invoice|bill|photo|payment|sending|delivery|find|thanks|remit|scan|forwarded|account|bank|credit|statement|reminder)\b/.test(t);
}
function runFloors(bill,supplier,policy){
 const text=normaliseText([bill.email?.headers?.subject,bill.email?.body,bill.pdfText].join('\n'));const r=[];
 if(/\b(credit|statement|reminder)\b/.test(text))r.push('DOCUMENT_TYPE');
 if((/\b(bank|account|sort|iban|swift|bic|payee|beneficiary|remittance)\b/.test(text)&&/\b(change|changed|new|update|updated|moved|switch|different)\b/.test(text)) || /\b(factor|factored|factoring|assignment|assigned|nominated|receivable)\b/.test(text))r.push('PAYMENT_CHANGE');
 if(!english(bill.email?.body,'body')||!english(bill.pdfText,'pdf'))r.push('LANGUAGE');
 if(!bill.hasTextLayer)r.push('UNSUPPORTED');
 if(!bill.pdfText || text.length>policy.maxTextChars || /\b(reverse charge|exempt)\b/.test(text) || [...text.matchAll(/\b\d+%/g)].map(m=>m[0]).filter((v,i,a)=>a.indexOf(v)===i).length>1)r.push('UNSUPPORTED');
 return [...new Set(r)];
}
module.exports={runFloors,english};
