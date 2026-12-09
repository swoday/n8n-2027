'use strict';
const S=require('./schema'),D=require('./dates'),A=require('./amounts');
function identity(value,identities){
 if(typeof value!=='string'||!S.plain(identities))return null;
 for(const [key,person] of Object.entries(identities))if(S.ref(key)&&S.plain(person)&&(value===key||Array.isArray(person.aliases)&&person.aliases.includes(value)))return key;
 return null;
}
function validate(fact,rows,identities){
 if(!S.plain(fact)||!S.safeTree(fact)||!S.ref(fact.ref)||!S.ref(fact.clientRef)||!S.strings(fact.agentRefs)||!S.strings(fact.labels)||!fact.labels.length||!S.strings(fact.otherFactLabels)||!S.strings(fact.approvedQuestionRefs)||!S.strings(fact.approvedUnitPhrases)||!S.strings(fact.approvedTaxPhrases)||!S.strings(fact.forbiddenTaxPhrases)||!Array.isArray(fact.allowedContactRefs)||typeof fact.unit!=='string'||!fact.unit||typeof fact.taxClass!=='string'||typeof fact.unitRequired!=='boolean'||typeof fact.taxQualifierRequired!=='boolean'||!['price','hours','date','policy','other'].includes(fact.type)||!['fixed','from','range','per_unit'].includes(fact.kind)||!S.instant(fact.confirmedAt)||!D.validCutover(fact)||!Number.isSafeInteger(fact.version))return ['REGISTER_REVIEW'];
 const author=identity(fact.authorRef,identities),confirmer=identity(fact.confirmerRef,identities);
 if(!author||!confirmer||author===confirmer||(!((typeof fact.oldValue==='string'&&fact.oldValue.trim())||fact.newFact===true))||typeof fact.newValue!=='string')return ['REGISTER_REVIEW'];
 if(fact.type==='price'&&(fact.currency!=='GBP'||!Number.isSafeInteger(fact.newMinorUnits)||fact.newMinorUnits<0||A.value(fact.newValue)!==fact.newMinorUnits||fact.newFact!==true&&(!Number.isSafeInteger(fact.oldMinorUnits)||A.value(fact.oldValue)!==fact.oldMinorUnits)))return ['REGISTER_REVIEW'];
 for(const c of fact.allowedContactRefs){if(!S.plain(c)||typeof c.label!=='string'||!S.strings(c.variants)||c.variants.some(v=>! /^(?:01632[ -]\d{6}|07700[ -]900\d{3})$/.test(v)))return ['REGISTER_REVIEW'];}
 for(const other of rows){if(other===fact||other.ref===fact.ref||other.clientRef!==fact.clientRef||other.retiredAt)continue;
  if(Array.isArray(other.agentRefs)&&fact.agentRefs.some(a=>other.agentRefs.includes(a))&&fact.type==='price'&&other.type==='price'&&other.newMinorUnits===fact.newMinorUnits)return ['REGISTER_REVIEW'];
  if(other.factId===fact.factId&&Array.isArray(other.agentRefs)&&fact.agentRefs.some(a=>other.agentRefs.includes(a)))return ['REGISTER_REVIEW'];
 }
 return [];
}
function effective(fact,now){const before=Date.parse(now)<Date.parse(fact.startInstant);return {...fact,effectiveMinor:before?fact.oldMinorUnits:fact.newMinorUnits,beforeCutover:before};}
module.exports={validate,identity,effective};
