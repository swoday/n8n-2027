'use strict';
const {sha256}=require('./sha256'),N=require('./normalise');
const genesis='0'.repeat(64),fields='configDigest,decision_at,gateEnabled,hash,previousHash,reasons,ref,sourceDigest,status';
function canonical(v,d=0){if(d>32)throw Error('depth');if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(x=>canonical(x,d+1)).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],d+1)).join(',')+'}';}
function append(event,previousHash=genesis){const row={ref:event.ref,decision_at:event.decision_at,status:event.status,reasons:[...event.reasons],gateEnabled:event.gateEnabled,sourceDigest:event.sourceDigest,configDigest:event.configDigest,previousHash};return {...row,hash:sha256(canonical(row))};}
function verify(row){try{if(!N.object(row)||Object.keys(row).sort().join(',')!==fields||!N.token(row.ref)||row.decision_at!==null&&!N.timestamp(row.decision_at)||typeof row.gateEnabled!=='boolean'||!['hash','previousHash','sourceDigest','configDigest'].every(k=>typeof row[k]==='string'&&/^[a-f0-9]{64}$/.test(row[k])))return false;const {hash,...body}=row;return hash===sha256(canonical(body));}catch{return false;}}
module.exports={canonical,append,verify,genesis};
