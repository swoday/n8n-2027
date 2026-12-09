'use strict';
const {words}=require('./normalise');
function positions(tokens,phrase){const needle=words(phrase);const hits=[];if(!needle.length)return hits;for(let i=0;i<=tokens.length-needle.length;i++)if(needle.every((w,j)=>tokens[i+j]===w))hits.push({start:i,end:i+needle.length-1});return hits;}
function check(text,fact,allFacts,amount,window=8){
 const tokens=words(text),at=words(text.slice(0,amount.index)).length;
 const close=p=>positions(tokens,p).some(h=>Math.max(0,at-h.end,h.start-at)<=window);
 const ownLabel=fact.labels.some(close);
 const other=[...(fact.otherFactLabels||[]),...allFacts.filter(f=>f.ref!==fact.ref&&f.clientRef===fact.clientRef).flatMap(f=>f.labels||[])];
 // A substring of the target's own approved label is not a different fact.
 const otherLabel=other.filter(p=>!fact.labels.includes(p)).some(close);
 const unit=!fact.unitRequired||(fact.approvedUnitPhrases||[]).some(close);
 return {ownLabel,otherLabel,unit};
}
module.exports={positions,check};
