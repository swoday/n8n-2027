'use strict';
function accumulate(findings){const reasons=[...new Set(findings)].sort();return {status:reasons.length?'HOLD_AP_REVIEW':'READY_FOR_AP_APPROVAL',reasons};}
module.exports={accumulate};
