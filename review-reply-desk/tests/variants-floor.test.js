'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect}=require('../lib/floor'),config=require('../lib/config').load();
const variants=[];
for(const [word,code] of Object.entries({refund:'REFUND_MONEY',hospital:'INJURY_HEALTH',solicitor:'LEGAL',police:'POLICE',racist:'DISCRIMINATION',smash:'THREAT',asthma:'INJURY_HEALTH',deposit:'REFUND_MONEY'})){
 for(const separator of ['.','-',' ','_'])variants.push({text:[...word].join(separator),code});
 for(const text of [word.toUpperCase(),word.replace(/e/g,'é').replace(/a/g,'á'),[...word].map(c=>c.repeat(3)).join('')])variants.push({text,code});
}
for(const text of ['oh one six three two nine six oh double one four','zero one six three two nine six zero triple two','one-two-three-four-five-six','0 1 6 3 2 9 6 0 1 0 1'])variants.push({text,code:'CONTACT_DATA'});
for(const [i,{text,code}] of variants.entries())test(`variant ${i+1} detects ${code}`,()=>assert.ok(inspect({text,stars:5},config).reasons.includes(code),text));
for(const text of ['helpful communication','friendly and polite','clear information','easy to understand','skillful service','burnished polish','legalistic commentary','courtship'])test(`clean family boundary: ${text}`,()=>{
 const reasons=inspect({text,stars:5},config).reasons;
 // Unknown clean words still hold. They are never added to the praise permission for this test.
 const expected=text==='legalistic commentary'?['LEGAL']:[];
 assert.deepEqual(reasons.filter(x=>['LEGAL','THREAT','REFUND_MONEY','POLICE','INJURY_HEALTH'].includes(x)),expected);
});
