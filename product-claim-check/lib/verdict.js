'use strict';
const {protectedClasses,mergeAddOnly}=require('./floor');
function decide(facts){
 const flags=mergeAddOnly(facts.floor||[],facts.judgeFlags||[]);
 const reasons=[...flags,...(facts.errors||[]),...(facts.checks?.unknowns||[])];
 if(facts.checks?.contradictions.length)reasons.push('source_contradiction');
 if(!facts.trustedJudge)reasons.push('judge_not_trusted');
 if(!facts.complete)reasons.push('incomplete_claim_coverage');
 let verdict='NOT_SURE';
 if(flags.some(f=>protectedClasses.includes(f)))verdict='PERSON';
 else if(facts.checks?.contradictions.length)verdict='WRONG';
 else if(!reasons.length&&facts.checks?.matches.length&&facts.trustedJudge&&facts.complete)verdict='CORRECT';
 return {verdict,flags,reasons:[...new Set(reasons)].sort(),hold:verdict!=='CORRECT'};
}
module.exports={decide};

