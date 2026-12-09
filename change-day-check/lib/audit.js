'use strict';
const crypto=require('node:crypto');
function canonical(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';}
function hash(v){return crypto.createHash('sha256').update(canonical(v)).digest('hex');}
function append(events,event){const previousHash=events.at(-1)?.hash||'0'.repeat(64),record={sequence:events.length+1,previousHash,...event};const entry={...record,hash:hash(record)};events.push(entry);return entry.hash;}
function verify(events,anchor){let previous='0'.repeat(64);for(const [i,event] of events.entries()){const {hash:digest,...body}=event;if(body.sequence!==i+1||body.previousHash!==previous||hash(body)!==digest)return false;previous=digest;}return anchor===undefined||previous===anchor;}
module.exports={canonical,hash,append,verify};
