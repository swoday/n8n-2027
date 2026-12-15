'use strict';
const {createHash}=require('node:crypto');
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
function auditHash(value){try{return hash(value);}catch{return hash('unserializable');}}
function event(input,result,now,stateHash) {return {ref:auditHash(result.ref||'invalid'),inputHash:auditHash(input||null),stateHash,configHash:hash(require('../config/policy.json')),at:new Date(now).toISOString(),tier:result.tier,lane:result.lane,reasons:result.flags.filter(x=>/^[a-z_]+$/.test(x)),effects:{...result.effects},mode:'mock-only'};}
module.exports={hash,event};
