'use strict';
const N=require('./normalise'),{sha256}=require('./sha256'),{route}=require('./router');
const codes=new Set(Object.keys(require('../config/reasons.json')).filter(k=>!k.endsWith('/READY_FOR_STOCK_SIGNOFF')).map(k=>k.slice('STOCKTAKE_V1/'.length))),genesis='0'.repeat(64);
function canonical(v,depth=0){if(depth>32)throw Error('depth');if(v===undefined)return 'null';if(v===null||typeof v!=='object'){const s=JSON.stringify(v);return s===undefined?'null':s;}if(Array.isArray(v))return '['+Array.from({length:v.length},(_,i)=>canonical(N.get(v,String(i)),depth+1)).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],depth+1)).join(',')+'}';}
function digest(v){try{return sha256(canonical(v));}catch{return sha256('UNREADABLE');}}
const hashValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
function decisionValid(v){const reasons=N.get(v,'reasons');return N.object(v)&&Array.isArray(reasons)&&reasons.every(r=>codes.has(r))&&canonical(reasons)===canonical([...new Set(reasons)].sort())&&N.get(v,'status')===route(reasons).status;}
function append(event,previousHash=genesis){const row={inputDigest:event.inputDigest,sourceDigest:event.sourceDigest,configDigest:event.configDigest,ref:event.ref,gateEnabled:event.gateEnabled,status:event.status,reasons:[...event.reasons],previousHash};return {...row,recordHash:sha256(canonical(row))};}
function verify(receipt){try{if(!N.object(receipt)||Object.keys(receipt).sort().join(',')!=='configDigest,gateEnabled,inputDigest,previousHash,reasons,recordHash,ref,sourceDigest,status'||typeof N.get(receipt,'ref')!=='string'||typeof N.get(receipt,'gateEnabled')!=='boolean'||!decisionValid(receipt)||!['inputDigest','sourceDigest','configDigest','previousHash','recordHash'].every(k=>hashValid(N.get(receipt,k))))return false;const {recordHash,...row}=receipt;return recordHash===sha256(canonical(row));}catch{return false;}}
function retain(rows){return rows.slice(-200);}
module.exports={canonical,digest,append,verify,retain,genesis,hashValid,decisionValid};
