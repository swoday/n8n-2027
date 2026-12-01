'use strict';
const policy=require('../config/policy.json');
const templates=require('../config/templates.json');
const {redactText,safeFields}=require('./redact');
function finalise({reasons=[],judge,paused,complete,fields={},ref='invalid',bankFingerprints=[]}){
 const all=new Set(reasons.filter(r=>policy.reasonCodes.includes(r)));
 if(reasons.some(r=>!policy.reasonCodes.includes(r)))all.add('INPUT_INVALID');
 if(paused!=='false')all.add('PAUSED');if(!complete)all.add('MISSING_FIELD');
 if(judge)for(const r of judge.additionalReasons||[])if(policy.reasonCodes.includes(r))all.add(r);
 if(!all.size && !judge?.ok)all.add('JUDGE_UNAVAILABLE');
 const status=all.size?'to_check':'ready';
 return {ref:redactText(ref),fields:safeFields(fields),bankFingerprints,reasons:[...all].sort(),status,label:templates[status],policyVersion:policy.version};
}
module.exports={finalise};
