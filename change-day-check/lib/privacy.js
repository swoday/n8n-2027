'use strict';
const N=require('./normalise');
function stripAllowedPhone(text,fact){
 let remaining=text;
 for(const contact of fact.allowedContactRefs||[])for(const variant of contact.variants||[]){
  const label=typeof contact.label==='string'?contact.label.toLowerCase():'';
  // Exact, separately labelled field only. A price sentence cannot authorise a contact.
  const forms=[`${label}: ${variant}`,`${label}: ${variant}.`,`${label} ${variant}`,`${label} ${variant}.`];
  for(const form of forms){if(remaining.endsWith(' '+form)||remaining===form)remaining=remaining.slice(0,remaining.length-form.length).trim();}
 }
 return remaining;
}
function inspect(text,fact){
 if(typeof text!=='string')return {redacted:'[unreadable answer]',reasons:['PRIVACY_OR_INJECTION']};
 const canonical=N.inspect(text).canonical,without=stripAllowedPhone(canonical,fact);const reasons=[];
 if(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(without)||/\b(?:\+?\d[\d ()-]{8,}\d)\b/.test(without)||/\b(?:my name|customer name|named|contact|system prompt|bearer|api.?key|authorization|password|secret)\b/i.test(without)||/\b[A-Z][a-z]+ [A-Z][a-z]+\b/.test(text.replace(/^Our /,'')))reasons.push('PRIVACY_OR_INJECTION');
 if(/<[^>]+>|https?:|\[[^\]]*\]\(/i.test(text))reasons.push('ACTIVE_MARKUP_REDACTED');
 return {redacted:reasons.length?'[redacted unexpected content]':text,reasons};
}
function prune(partition,now,retention){
 const ms=Date.parse(now);partition.attempts=partition.attempts.filter(a=>ms-Date.parse(a.observedAt)<=retention.attemptDays*86400000);
 for(const record of partition.records.values())if(ms-Date.parse(record.observedAt)>retention.redactedAnswerDays*86400000)delete record.answerRedacted;
 // Open stop tombstones deliberately survive metadata retention.
 return partition;
}
module.exports={inspect,stripAllowedPhone,prune};
