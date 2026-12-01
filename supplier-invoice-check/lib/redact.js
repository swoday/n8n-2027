'use strict';
const {bankText}=require('./bank-text');
function redactText(text){
 // Mask contacts first so a numeric email local part cannot be split by a
 // bank marker and prevent the existing contact redaction from matching.
 const source=String(text??'').normalize('NFKC').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[CONTACT]');const {offsets,digits,ibans,labels}=bankText(source);
 const ranges=[...digits.filter(m=>m[0].length>=6),...ibans]
  .map(m=>({start:offsets[m.index],end:offsets[m.index+m[0].length-1]+1,label:/^\d{6}$/.test(m[0])?'[SORT]':'[BANK]'}));
 ranges.push(...labels.flatMap(l=>l.fragments.map(f=>({...f,label:'[BANK]'}))));
 ranges.sort((a,b)=>a.start-b.start);
 const merged=[];
 for(const range of ranges){const last=merged.at(-1);if(last&&range.start<last.end){last.end=Math.max(last.end,range.end);last.label='[BANK]';}else merged.push({...range});}
 let out='',end=0;
 for(const range of merged){out+=source.slice(end,range.start)+range.label;end=range.end;}
 return (out+source.slice(end)).replace(/(?:\+?\d[ ()-]*){10,}/g,'[CONTACT]');
}
function safeFields(fields={}){const out={};for(const k of ['supplier','client','ref','date','currency','netPence','vatPence','totalPence','vatRate']){const v=fields[k];out[k]=typeof v==='string'?(k==='date'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:redactText(v).slice(0,180)):Number.isSafeInteger(v)?v:null;}return out;}
function redactTrace(run){return {ref:run.ref,policyVersion:run.policyVersion,fields:safeFields(run.fields),bankFingerprints:run.bankFingerprints||[],reasons:run.reasons||[],status:run.status,model:run.model||null,durationMs:run.durationMs,costUsd:run.costUsd||0};}
module.exports={redactText,safeFields,redactTrace};
