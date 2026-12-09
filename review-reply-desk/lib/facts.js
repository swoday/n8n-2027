'use strict';
const draft=require('./draft');const {fold}=require('./normalise');const {numberRuns}=require('./floor');
exports.extract=text=>({numbers:[...text.matchAll(/\d[\d:.,-]*/g)].map(m=>({span:[m.index,m.index+m[0].length]})),numberRuns:numberRuns(text),names:[...text.matchAll(/\b[A-Z][a-z]+\b/g)].map(m=>({span:[m.index,m.index+m[0].length]})),factVerbs:[...text.matchAll(/\b(?:refund\w*|confirm\w*|booked|visit\w*|appointment|compensat\w*|pass|fail)\b/gi)].map(m=>({span:[m.index,m.index+m[0].length]}))});
exports.guard=(candidate,context)=>{
 const {review,facts,route,templates,staff}=context;const blockedReasons=[];
 if(typeof candidate!=='string'||!facts||facts.profileId!==review.profileId||!templates)return {ok:false,blockedReasons:['DRAFT_NEW_FACT']};
 const permitted=[draft.fill(templates.reply.holding,facts),draft.fill(templates.reply.holdingPrivate,facts)];
 if(route==='approve_queue'){
  permitted.length=0;permitted.push(draft.fill(templates.reply.routineGeneric,facts));
  for(const quote of draft.quotes(review.text,context.factsConfig?.approvedVocabulary?.safePhrases||context.approvedVocabulary?.safePhrases||requireSafe(context)))permitted.push(draft.fill(templates.reply.routineQuoted,facts,quote));
 }
 if(!permitted.includes(candidate))blockedReasons.push('DRAFT_NEW_FACT');
 if(/\b(?:thanks? (?:you )?for (?:visiting|using|being)|your (?:visit|appointment)|we (?:confirm|served|repaired)|you (?:visited|were our customer))\b/i.test(candidate))blockedReasons.push('CUSTOMER_CONFIRMATION');
 for(const s of staff.staff||[])for(const name of [s.name,...s.aliases])if(new RegExp('\\b'+fold(name)+'\\b').test(fold(candidate)))blockedReasons.push('STAFF_DISCLOSURE');
 if(route!=='approve_queue'&&!permitted.includes(candidate))blockedReasons.push('DRAFT_UNSAFE_DETAIL');
 return {ok:blockedReasons.length===0,blockedReasons:[...new Set(blockedReasons)],extracted:exports.extract(candidate)};
};
function requireSafe(c){return c.safePhrases||[];}
