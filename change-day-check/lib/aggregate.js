'use strict';
const S=require('./schema');
function finish(manifest,attempts){
 const reasons=attempts.flatMap(x=>x.reasons),sessions=new Set();
 for(const a of attempts){if(!S.ref(a.sessionRef)||sessions.has(a.sessionRef))reasons.push('SESSION_OR_VERSION_OR_VALUE');sessions.add(a.sessionRef);}
 for(const q of manifest.questionRefs){const runs=attempts.filter(a=>a.questionRef===q);if(runs.length<manifest.expectedRuns)reasons.push('OVERDUE_MISSING_RUN');if(runs.length>manifest.expectedRuns)reasons.push('SESSION_OR_VERSION_OR_VALUE');}
 if(attempts.some(a=>!manifest.questionRefs.includes(a.questionRef)))reasons.push('INJECTION_OR_INVALID_PROBE');
 return {pass:reasons.length===0,reasons:S.unique(reasons)};
}
module.exports={finish};
