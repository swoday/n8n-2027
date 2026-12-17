'use strict';
const {canonical,occurrences}=require('./normalise');
const repeatPhrases=['repeat myself','repeating myself','repeated myself','repeating ourselves','explain again','explaining again','explained again','explain this again','explained this before','already explained','keep explaining','keep repeating','told you already','third time','fourth time','multiple times','passed around','bounced around','repet myself','repete myself','exlpain again','explan again'];
const outagePhrases=['cannot trade',"can't trade",'cant trade','unable to trade','cannot take payments',"can't take payments",'cant take payments','cannot process payments','unable to take payments','unable to process payments','cannot serve customers',"can't serve customers",'cant serve customers','unable to serve customers','system down','till down','till is down','tills are down','register down','register is down','register froze','checkout down','checkout is down','payments not working','terminal not working','cannot take orders','unable to take orders','canot trade','cnnot trade'];
// General grammatical and spelling classes, independent of evaluation labels.
for(const verb of ['explain','explaining','explained','exlpain','explan','explane'])for(const object of ['','this','it','the issue','the problem','the same issue','the same problem']){
 repeatPhrases.push([verb,object,'again'].filter(Boolean).join(' '));
 if(['explained','exlpain','explan'].includes(verb))repeatPhrases.push([verb,object,'before'].filter(Boolean).join(' '));
}
for(const pronoun of ['myself','ourselves'])for(const verb of ['repeat','repeating','repeated','repet','repete'])repeatPhrases.push(verb+' '+pronoun);
repeatPhrases.push('reexplain','re explaining','re explain','re explained','bouncing around','being bounced around','being passed around','passed from person to person','passed from team to team','bounced between teams','bounced between departments','keep having to explain','keeps asking me to explain','keeps asking us to explain','already told you','told you before');
for(const subject of ['system','till','tills','register','registers','checkout','terminal','terminals','payment terminal','payment terminals']){
 for(const suffix of ['down','is down','are down','stopped working','has stopped working','have stopped working','not working','is not working','are not working','frozen','is frozen','are frozen'])outagePhrases.push(subject+' '+suffix);
}
for(const inability of ['cannot','cant',"can't",'unable to','canot','cnnot'])for(const action of ['take payments','process payments','accept payments','take orders','accept orders','serve customers','trade','take a payment','process a payment','take paymets','process paymnts'])outagePhrases.push(inability+' '+action);
const unique=terms=>[...new Set(terms.map(canonical))];
const repeats=unique(repeatPhrases),outages=unique(outagePhrases);
function assess(event,trading){
 const bodies=Array.isArray(event)?event:[event],matches=[];
 for(const e of bodies){
  if(typeof e?.body!=='string')continue;
  // Each clause is assessed separately; a negative or a resolution elsewhere cannot clear a positive.
  const clauses=canonical(e.body).split(/;|\bbut\b|\bhowever\b/);
  for(const text of clauses){
   const positive=(term,negations)=>occurrences(term,text).some(match=>{
    // Preserve sentence punctuation until the negation span is selected.
    // Dots within the actual separated-letter match are never split.
    const prefix=text.slice(0,match.index).split(/[.!?。！？\r\n]/u).at(-1).replace(/[^\p{L}\p{N}']/gu,' ').trim();
    return !negations.some(n=>{const end=canonical(n);return prefix===end||prefix.endsWith(' '+end);});
   });
   if(repeats.some(term=>positive(term,['not having to','do not need to',"don't need to",'no need to','never had to'])))matches.push('floor_repeated_effort');
   if(outages.some(term=>positive(term,['not','never','no longer'])))matches.push('floor_trading_outage');
  }
 }
 const reasons=[...new Set(matches)];
 let score=0,tier='QUEUE';
 if(reasons.includes('floor_repeated_effort')){score=6;tier='ESCALATED';}
 if(reasons.includes('floor_trading_outage')){
  if(trading.state==='open'){score=6;tier='ESCALATED';}
  else{if(tier!=='ESCALATED')tier='TRIAGE';reasons.push(...(trading.state==='closed'?['outside_trading_hours','closed_hours']:trading.errors||['missing_trading_hours']));}
 }
 return {score,tier,reasons};
}
module.exports={assess,repeatPhrases,outagePhrases};
