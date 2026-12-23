'use strict';
function accumulate(findings){const reasons=[...new Set(findings)].sort();return {status:reasons.length?'HOLD_HUMAN_REVIEW':'READY_FOR_CONTROLLER_UPDATE',reasons};}
module.exports={accumulate};
