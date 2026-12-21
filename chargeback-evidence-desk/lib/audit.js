'use strict';
const crypto=require('node:crypto');
function canonical(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
const hash=v=>crypto.createHash('sha256').update(canonical(v)).digest('hex');
const genesis='0'.repeat(64);
function append(record,previousHash=genesis){const body={record,previousHash};return {...body,hash:hash(body)};}
function verify(rows,head){let previous=genesis;for(const r of rows){if(r.previousHash!==previous||hash({record:r.record,previousHash:r.previousHash})!==r.hash)return false;previous=r.hash;}return head===undefined||head===previous;}
module.exports={hash,canonical,genesis,append,verify};
