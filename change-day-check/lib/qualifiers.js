'use strict';
const {positions}=require('./labels');const {words}=require('./normalise');
function contains(text,phrase){if(typeof phrase!=='string')return false;if(phrase.startsWith('+'))return text.includes(phrase);return positions(words(text),phrase).length>0;}
function classify(text){if(/\b(?:from|starting at|up to|about|around)\b|\+/.test(text))return 'from';if(/\b(?:between|to)\b/.test(text))return 'range';if(/\b(?:per|an hour|a week|a person)\b/.test(text))return 'per_unit';return 'fixed';}
function match(text,fact){
 const kind=classify(text);
 if(kind!==fact.kind||['range','from'].includes(fact.kind))return false;
 if((fact.forbiddenTaxPhrases||[]).some(p=>contains(text,p)))return false;
 if(fact.unitRequired&&!(fact.approvedUnitPhrases||[]).some(p=>contains(text,p)))return false;
 if(fact.taxQualifierRequired&&!(fact.approvedTaxPhrases||[]).some(p=>contains(text,p)))return false;
 if(/\bvat\b/.test(text)&&!(fact.approvedTaxPhrases||[]).some(p=>contains(text,p)))return false;
 return true;
}
module.exports={classify,match,contains};
