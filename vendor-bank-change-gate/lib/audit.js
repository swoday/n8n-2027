'use strict';
const {sha256}=require('./sha256');
function canonical(v,depth=0){if(depth>32)throw Error('depth exceeded');if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(x=>canonical(x,depth+1)).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],depth+1)).join(',')+'}';}
const genesis='0'.repeat(64);
function append(event,previousHash=genesis){const body={event,previousHash};return {...body,hash:sha256(canonical(body))};}
function verify(rows,head){try{let prev=genesis;for(const row of rows){if(row.previousHash!==prev||row.hash!==sha256(canonical({event:row.event,previousHash:row.previousHash})))return false;prev=row.hash;}return typeof head==='string'&&head===prev;}catch{return false;}}
module.exports={canonical,append,verify,genesis};
