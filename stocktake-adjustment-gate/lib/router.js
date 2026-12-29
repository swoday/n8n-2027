'use strict';
function route(findings){const reasons=[...new Set(findings)].sort();return {status:reasons.length?'HOLD_STOCK_REVIEW':'READY_FOR_STOCK_SIGNOFF',reasons};}
module.exports={route};
