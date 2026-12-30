'use strict';
function route(findings){const reasons=[...new Set(findings)].sort();return {status:reasons.length?'HOLD_CLOSEOUT_REVIEW':'READY_FOR_HANDOVER_SIGNOFF',reasons};}
module.exports={route};
