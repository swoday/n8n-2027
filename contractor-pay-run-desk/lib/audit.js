'use strict';
const {hash}=require('./snapshot');
// Never copy a caller's error, reason, reference or payload into a log record.
const CODES=new Set(['ENTRY','REFUSED','LOCKED','APPROVED','RESERVED','VOIDED','CHANGED','PAUSED','FAILURE']);
function event(code,opaqueRefs=[],hashes=[]){if(!CODES.has(code))code='FAILURE';return {code,refs:opaqueRefs.map(x=>hash(String(x))),hashes:hashes.filter(h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h))};}
module.exports={event};
