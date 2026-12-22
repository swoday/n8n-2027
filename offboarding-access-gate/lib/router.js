'use strict';
const rules=require('../config/rules.json');
const tiers=['READY_CLOSE_TICKET','HOLD_REASSIGN_AGENT','HOLD_ACTIVE_TOKEN_OR_ADMIN','HOLD_PERSON_REVIEW'];
function accumulate(findings){const reasons=[...new Set(findings)].sort();let rank=0;for(const reason of reasons){const key='OAG-v1/'+reason;rank=Math.max(rank,Object.hasOwn(rules,key)?tiers.indexOf(rules[key].tier):3);}return {status:tiers[rank],reasons};}
const statusFor=reasons=>accumulate(reasons).status;
module.exports={accumulate,statusFor};
