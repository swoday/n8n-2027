'use strict';
const crypto=require('node:crypto'),audit=require('./audit'),policy=require('../config/policy.json'),retention=require('../config/retention.json');
const clone=x=>JSON.parse(JSON.stringify(x));
const pinned=require('../config/source-pack.json');
function validateSnapshot(pack){
 const errors=[];
 if(!pack||pack.packVersion!==policy.packVersion||!Array.isArray(pack.products)||pack.products.length!==12)return ['invalid_snapshot'];
 const refs=new Set(),lines=new Set();
 for(const p of pack.products){
  if(!p||typeof p.ref!=='string'||refs.has(p.ref)||typeof p.name!=='string'||!Array.isArray(p.aliases)||p.aliases.some(a=>typeof a!=='string')||p.packVersion!==pack.packVersion||!Array.isArray(p.linesJson)){errors.push('invalid_product');continue;}
  refs.add(p.ref);
  const identity={ref:p.ref,name:p.name,aliases:p.aliases,packVersion:p.packVersion,pagePath:p.pagePath,sourceHash:p.sourceHash,linesJson:p.linesJson};
  if(crypto.createHash('sha256').update(JSON.stringify(identity)).digest('hex')!==pinned.products[p.ref])errors.push('unpinned_source_snapshot');
  if(crypto.createHash('sha256').update(JSON.stringify(p.linesJson)).digest('hex')!==p.sourceHash)errors.push('source_digest_mismatch');
  for(const l of p.linesJson){
   if(!l||typeof l.ref!=='string'||lines.has(l.ref)||l.productRef!==p.ref||typeof l.attribute!=='string')errors.push('invalid_source_line');
   lines.add(l?.ref);
  }
 }
 return errors;
}
function createMemory({products,links,initialRecords=[],trustedHead=audit.genesis}){
 if(!Array.isArray(initialRecords)||!audit.verify(initialRecords,trustedHead).ok)throw Error('audit_restore_invalid');
 const snapshot=clone(products),linkMap=clone(links);let records=clone(initialRecords),queue=[],runs=records.map(r=>({ref:r.event.ref,at:r.event.at,hash:r.hash})),head=trustedHead,lock=Promise.resolve();
 return {
  async snapshot(){return {products:clone(snapshot),links:clone(linkMap)};},
  async read(){return {records:clone(records),queue:clone(queue),runs:clone(runs),head};},
  async commit(event,items,guard=()=>true){
   const job=lock.then(async()=>{
    if(!audit.verify(records,head).ok)throw Error('audit_storage_corrupt');
    if(runs.some(r=>r.ref===event.ref))throw Error('duplicate_run_ref');
    if(!guard())throw Error('paused_before_commit');
    const record=audit.append(records.at(-1),event),saved=clone(items);
    if(!guard())throw Error('paused_at_commit');
    records.push(record);queue.push(...saved);runs.push({ref:event.ref,at:event.at,hash:record.hash});head=record.hash;
    return {ok:true,head};
   });
   lock=job.catch(()=>{});return job;
  },
  async purge(now){if(!Number.isSafeInteger(now))throw Error('invalid_clock');queue=queue.filter(x=>now-Date.parse(x.at)<retention.queueDays*86400000);return {queue:queue.length,auditRetained:records.length};}
 };
}
module.exports={createMemory,validateSnapshot};

