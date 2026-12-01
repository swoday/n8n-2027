'use strict';
function normaliseText(value) {
 return String(value ?? '').normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').replace(/&#(x[0-9a-f]+|\d+);?/gi,(_,n)=>{const c=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return c<=0x10ffff?String.fromCodePoint(c):' ';}).replace(/&(?:nbsp|amp|lt|gt|quot|apos);/gi,m=>({'&nbsp;':' ','&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"}[m.toLowerCase()])).replace(/<[^>]*>/g,' ').toLowerCase();
}
function money(s) {
 const v=String(s).trim().replace(/^(£|GBP|EUR|USD|€|\$)\s*/i,'');
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{2}$/.test(v))return null;
 const [a,b]=v.replace(/,/g,'').split('.'); const n=Number(a)*100+Number(b);return Number.isSafeInteger(n)?n:null;
}
function extractFields(bill) {
 const text=String(bill.pdfText||'').normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'');const reasons=[];const provenance={};
 function one(name,re,convert=x=>x.trim()) {const matches=[...text.matchAll(re)]; if(matches.length!==1){reasons.push('MISSING_FIELD');return null;}provenance[name]='pdfText:label'; const v=convert(matches[0][1]);if(v===null)reasons.push('MISSING_FIELD');return v;}
 const fields={supplier:one('supplier',/^From:\s*(.+)$/gmi),client:bill.clientId,ref:one('ref',/^Invoice (?:No|Number|Ref):\s*(.+)$/gmi),date:one('date',/^Date:\s*(\d{4}-\d{2}-\d{2})\s*$/gmi),currency:null,netPence:one('netPence',/^Net Amount:\s*(.+)$/gmi,money),vatPence:one('vatPence',/^VAT(?:\s*\([^\n]*\))?:\s*(.+)$/gmi,money),totalPence:one('totalPence',/^Total Due:\s*(.+)$/gmi,money),vatRate:null};
 const currencies=[...new Set((text.match(/£|\bGBP\b|\bEUR\b|€|\bUSD\b|\$/g)||[]).map(c=>c==='£'?'GBP':c==='€'?'EUR':c==='$'?'USD':c))];
 if(currencies.length===1)fields.currency=currencies[0];else reasons.push('UNSUPPORTED');
 const rates=[...text.matchAll(/^VAT\s*\((\d+)%\):/gmi)]; if(rates.length===1)fields.vatRate=Number(rates[0][1]);else if(fields.vatPence!==null)reasons.push('UNSUPPORTED');
 if(fields.date && (Number.isNaN(Date.parse(fields.date)) || new Date(fields.date).toISOString().slice(0,10)!==fields.date))reasons.push('MISSING_FIELD');
 const accountNames=[...text.matchAll(/^Account Name:\s*(.+)$/gmi)].map(m=>m[1].trim());
 const clientNames=[...text.matchAll(/^Bill To:\s*(.+)$/gmi)].map(m=>m[1].trim());
 return {fields,provenance,reasons:[...new Set(reasons)],accountNames,clientNames};
}
module.exports={normaliseText,money,extractFields};
