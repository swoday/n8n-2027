'use strict';
function accumulate(findings){const reasons=[...new Set(findings)].sort();return {status:reasons.length?'HOLD_CLOSE_REVIEW':'READY_FOR_CONTROLLER_POST',reasons};}
module.exports={accumulate};
