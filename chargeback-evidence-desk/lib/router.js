'use strict';
const accept=new Set(['REFUND_FULL','REFUND_PARTIAL','BELOW_FEE_THRESHOLD']);
function resolve(findings){const reasons=[...new Set(findings)].sort();const status=reasons.includes('DEADLINE_EXPIRED')?'DEADLINE_MISSED':reasons.some(x=>!accept.has(x))?'HUMAN_REVIEW_HOLD':reasons.length?'ACCEPT_RECOMMENDED':'READY';return {status,reasons:reasons.length?reasons:['READY_CHECKS_MET']};}
module.exports={resolve};
