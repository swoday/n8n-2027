'use strict';
const N=require('./normalise'),{sha256}=require('./sha256'),{route}=require('./router');
const codes=new Set(Object.keys(require('../config/reasons.json').reasons)),genesis='0'.repeat(64);
function canonical(v){let size=0,nodes=0;function part(x,depth){if(depth>32||++nodes>100000)throw Error('limit');let s;if(x===null||typeof x!=='object'){s=JSON.stringify(x);if(s===undefined)s='null';}else if(Array.isArray(x)){if(x.length>100000)throw Error('limit');s='['+Array.from({length:x.length},(_,i)=>part(N.get(x,String(i)),depth+1)).join(',')+']';}else s='{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+part(x[k],depth+1)).join(',')+'}';size+=s.length;if(size>16777216)throw Error('limit');return s;}return part(v,0);}
function digest(v){try{return sha256(canonical(v));}catch{return sha256('UNREADABLE_INPUT');}}
const hashValid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const exact=(v,keys)=>N.object(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
function decisionValid(v){const r=N.get(v,'reasons');return N.object(v)&&Array.isArray(r)&&r.every(c=>codes.has(c))&&JSON.stringify(r)===JSON.stringify([...new Set(r)].sort())&&N.get(v,'status')===route(r).status;}
const fields=['ref','trustedNow','channel','killSwitch','status','reasons','inputDigest','configDigest','sourceDigest','previousHash'];
function append(event,previousHash=genesis){const row={};for(const k of fields)row[k]=k==='previousHash'?previousHash:N.get(event,k);if(Array.isArray(row.reasons))row.reasons=[...row.reasons];const receipt={...row,recordHash:sha256(canonical(row))};if(!verify(receipt))throw Error('receipt');return receipt;}
function verify(receipt){try{if(!exact(receipt,[...fields,'recordHash'])||!N.id(receipt.ref)||!decisionValid(receipt)||typeof receipt.killSwitch!=='boolean'||!['inputDigest','configDigest','sourceDigest','previousHash','recordHash'].every(k=>hashValid(receipt[k]))||!(receipt.trustedNow===null||N.timestamp(receipt.trustedNow)!==null)||!(receipt.channel===null||require('./channels').list().includes(receipt.channel)))return false;const row={};for(const k of fields)row[k]=receipt[k];return sha256(canonical(row))===receipt.recordHash;}catch{return false;}}
const retain=rows=>rows.slice(-200);
function verifyStore(rows,head){return Array.isArray(rows)&&rows.length<=200&&hashValid(head)&&rows.every((r,i)=>verify(r)&&(i===0||r.previousHash===rows[i-1].recordHash))&&(rows.length?rows[rows.length-1].recordHash===head:head===genesis);}
module.exports={canonical,digest,hashValid,decisionValid,exact,append,verify,retain,verifyStore,genesis};
