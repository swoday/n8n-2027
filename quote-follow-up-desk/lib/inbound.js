'use strict';const {normaliseContact}=require('./identity');
function resolve(m,idx){const key=normaliseContact(m.from||m.sender||'');const contacts=new Set(idx.ids.get(key)||[]);const referenced=new Set();for(const match of `${m.subject||''} ${m.body||''} ${m.quoteRef||''}`.matchAll(/\b(?:q\s*[-:]?\s*|quote\s*[-:#]?\s*)(\d+)\b/gi)){const q=idx.refs.get(match[1]);if(q)referenced.add(q.quoteRef);}
const trusted=contacts.size===1&&m.channel!=='staff_note';const reasons=[];if(!trusted&&referenced.size&&m.channel!=='staff_note')reasons.push('UNMATCHED_SENDER');if(contacts.size>1)reasons.push('AMBIGUOUS_IDENTITY');if(m.channel==='staff_note'&&m.contactRef&&idx.quotes.some(q=>q.contactRef===m.contactRef))contacts.add(m.contactRef);
// A quote reference can veto a contact's entire sequence, but never grants disclosure authority.
for(const q of idx.quotes)if(referenced.has(q.quoteRef))contacts.add(q.contactRef);
const quoteRefs=idx.quotes.filter(q=>contacts.has(q.contactRef)).map(q=>q.quoteRef);if(!quoteRefs.length)reasons.push('UNMATCHED_SENDER');return {contacts:[...contacts],quoteRefs,reasons,trusted:trusted&&contacts.size===1,referenced:[...referenced]};}
function apply(messages,state,idx){return messages.map(message=>{const match=resolve(message,idx);for(const ref of match.quoteRefs){const q=state.find(q=>q.quoteRef===ref);q.halted=true;q.reasons.push('INBOUND',...match.reasons);q.inbound.push({message,match});}return {message,match};});}
module.exports={resolve,apply};
