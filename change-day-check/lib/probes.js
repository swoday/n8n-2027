'use strict';
const S=require('./schema');
function check(event,envelope,fact,questions){
 const all=Array.isArray(questions)?questions:questions?.questions;
 const ref=event.questionRef||envelope.questionRef;
 const q=Array.isArray(all)?all.find(q=>S.plain(q)&&q.ref===ref):null;
 if(!q||q.approved!==true||q.containsFigure!==false||q.yesNoFrame!==false||!fact.approvedQuestionRefs.includes(ref)||q.factRef!==fact.ref||typeof q.text!=='string'||/[\p{N}£€$]/u.test(q.text)||/^(?:is|are|does|do|can|will|should)\b/i.test(q.text)||event.questionText!==q.text)return ['INJECTION_OR_INVALID_PROBE'];
 return [];
}
function manifest(envelope,policy){
 const refs=Array.isArray(envelope.questionRefs)?envelope.questionRefs:[envelope.questionRef];
 return {ref:envelope.ref,clientRef:envelope.clientRef,factRef:envelope.factRef,factVersion:envelope.factVersion,agentRef:envelope.agentRef,channel:envelope.channel,questionRefs:refs,expectedRuns:Math.max(policy.expectedRuns||5,envelope.expectedRuns||5),dueAt:envelope.dueAt,deadlineAt:envelope.deadlineAt};
}
module.exports={check,manifest};
