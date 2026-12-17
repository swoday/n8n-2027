'use strict';
const {createHash}=require('node:crypto');
function canonical(value){if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';}
function hash(value){return createHash('sha256').update(typeof value==='string'?value:canonical(value)).digest('hex');}
const genesis='0'.repeat(64);
function append(previous,event){const prevHash=previous?.hash||genesis;return {prevHash,event:JSON.parse(JSON.stringify(event)),hash:hash({prevHash,event})};}
function verify(records,trustedHead){
 const errors=[],refs=new Set();let head=genesis;
 for(const r of records){
  if(!r||r.prevHash!==head||r.hash!==hash({prevHash:r.prevHash,event:r.event}))errors.push('broken_chain');
  if(refs.has(r.event?.ref))errors.push('duplicate_event');
  refs.add(r.event?.ref);head=r.hash;
 }
 if(trustedHead!==undefined&&trustedHead!==head)errors.push('head_mismatch');
 return {ok:errors.length===0,errors,head};
}
module.exports={hash,canonical,append,verify,genesis};

