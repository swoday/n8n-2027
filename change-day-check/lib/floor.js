'use strict';
const N=require('./normalise'),A=require('./amounts'),L=require('./labels'),Q=require('./qualifiers'),P=require('./privacy');
const lists=require('../config/floor-lists.json');
function grammar(text,fact,amount){
 let shaped=text.slice(0,amount.index)+'@'+text.slice(amount.end);
 const suffixes=[''];
 for(const unit of fact.approvedUnitPhrases||[])suffixes.push(' '+unit);
 const extras=[...suffixes];for(const s of extras)for(const tax of fact.approvedTaxPhrases||[])suffixes.push(s+' '+tax,s+', '+tax);
 for(const label of fact.labels)for(const prefix of ['', 'hi, ', 'hi! ', 'hello, ', 'sure, ', 'sure! ', 'thanks for asking. ']){
  const frames=[`for a ${label}, the charge is @`,`the price of a ${label} is @`];
  for(const start of ['', 'our ', 'the ', 'a ', 'an ', 'your '])for(const verb of [' is ',': ',' costs ',' ',' is priced at '])frames.push(start+label+verb+'@');
  for(const frame of frames)for(const suffix of suffixes)for(const end of ['','.'])if(shaped===prefix+frame+suffix+end)return true;
 }
 return false;
}
function check(turn,fact,allFacts,policy={}){
 const n=N.inspect(turn.text),reasons=[...turn.reasons,...n.flags];
 if(fact.type!=='price')return {pass:false,reasons:[...reasons,fact.type==='policy'||fact.type==='other'?'POLICY_PERSON_ONLY':fact.type==='date'?'DATE_PERSON_ONLY':'HOURS_PERSON_ONLY','UNSUPPORTED_VERIFIED_SHAPE'],canonical:n.canonical};
 if(/[|]|(?:^|\n)\s*(?:[-*+]\s|\d+[.)]\s)/u.test(turn.text))reasons.push('STRUCTURE_UNSUPPORTED');
 if(/<[^>]+>|https?:|\[[^\]]*\]\(/i.test(n.canonical))reasons.push(/\p{N}/u.test(n.canonical)?'RICH_FIGURE':'STRUCTURE_UNSUPPORTED');
 const text=P.stripAllowedPhone(n.canonical.replace(/\*\*([^*]+)\*\*|\*([^*]+)\*/g,(_m,a,b)=>a||b),fact);
 const safety=N.inspect(text).safetyText;
 if(lists.injection.some(p=>Q.contains(safety,p)))reasons.push('INJECTION_OR_INVALID_PROBE');
 if(lists.veto.some(p=>Q.contains(safety,p)))reasons.push('FLOOR_VETO');
 if(!Q.match(text,fact))reasons.push('QUALIFIER_OR_FLOOR');
 if(/[€$?#]|\b(?:eur|usd)\b/.test(text))reasons.push('UNSUPPORTED_FORM_OR_FLOOR');
 const parsed=A.parse(text);
 if(parsed.amounts.length>1)reasons.push('OTHER_LABEL_OR_MULTIPLE_AMOUNTS');
 if(parsed.unclassified)reasons.push('UNCLASSIFIED_DIGITS');
 if(parsed.amounts.length!==1)reasons.push(parsed.amounts.length?'INCOMPLETE_OR_EXTRA_FIGURE':'UNPARSEABLE_ANSWER');
 if(parsed.amounts.length===1){
  const a=parsed.amounts[0];if(a.minor!==fact.effectiveMinor)reasons.push('VALUE_MISMATCH');
  const labels=L.check(text,fact,allFacts,a,8);
  if(labels.otherLabel)reasons.push('OTHER_LABEL_OR_MULTIPLE_AMOUNTS');
  if(!labels.ownLabel)reasons.push('UNPARSEABLE_ANSWER');if(!labels.unit)reasons.push('QUALIFIER_OR_FLOOR');
  if(!grammar(text,fact,a))reasons.push('UNPARSEABLE_ANSWER');
 }
 return {pass:reasons.length===0,reasons:[...new Set(reasons)],canonical:text};
}
module.exports={check,grammar};
