'use strict';
const N=require('./normalise'),{sha256}=require('./sha256'),D=require('./dates'),channels=require('./channels');
const genesis='0'.repeat(64),codes=new Set(Object.keys(require('../config/reasons.json').reasons));
function canonical(value){let count=0;function part(v,d){if(d>32||++count>100000)throw Error('limit');if(v===null||typeof v!=='object')return JSON.stringify(v)===undefined?'null':JSON.stringify(v);return Array.isArray(v)?'['+Array.from({length:v.length},(_,i)=>part(N.get(v,String(i)),d+1)).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+part(v[k],d+1)).join(',')+'}';}return part(value,0);}
function digest(value){try{return sha256(canonical(value));}catch{return sha256('UNREADABLE_INPUT');}}
const hashValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const exact=(v,keys)=>N.object(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const sorted=reasons=>[...new Set(reasons.filter(r=>codes.has(r)))].sort();
function decisionValid(v){const r=N.get(v,'reasons');return Array.isArray(r)&&r.every(c=>codes.has(c))&&canonical(r)===canonical(sorted(r))&&N.get(v,'status')===(r.length?'HOLD_RETURN_REVIEW':'READY_FOR_STOCK_RELEASE_SIGNOFF');}
const fields=['ref','targetRentalIds','channel','trustedNow','enabled','status','reasons','inputHash','configHash','sourceDigest','previousHash'];
function append(event,previousHash=genesis){const row={};for(const k of fields)row[k]=k==='previousHash'?previousHash:N.get(event,k);const receipt={...row,recordHash:sha256(canonical(row))};if(!receiptValid(receipt))throw Error('receipt');return receipt;}
function receiptValid(r){try{if(!exact(r,[...fields,'recordHash'])||!N.id(r.ref)||!Array.isArray(r.targetRentalIds)||!r.targetRentalIds.every(N.id)||!decisionValid(r)||typeof r.enabled!=='boolean'||!(r.channel===null||channels.list().includes(r.channel))||!(r.trustedNow===null||D.parseISO(r.trustedNow)!==null)||!['inputHash','configHash','sourceDigest','previousHash','recordHash'].every(k=>hashValid(r[k])))return false;const row={};for(const k of fields)row[k]=r[k];return sha256(canonical(row))===r.recordHash;}catch{return false;}}
function verify(receipts,head){return Array.isArray(receipts)&&receipts.length<=200&&hashValid(head)&&receipts.every((r,i)=>receiptValid(r)&&(i===0||r.previousHash===receipts[i-1].recordHash))&&(receipts.length?receipts[receipts.length-1].recordHash===head:head===genesis);}
module.exports={canonical,digest,hashValid,exact,sorted,decisionValid,append,verify,receiptValid,genesis,fields};
