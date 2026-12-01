'use strict';
const {localParts}=require('./windows');
function buildDigest(summaries,pendingMetadata,cutoff,priorDigestState={}){
 const state={emittedDates:[...(priorDigestState.emittedDates||[])],pending:[...(priorDigestState.pending||[]),...pendingMetadata],cursor:priorDigestState.cursor||null};
 const {date,time}=localParts(cutoff.now,cutoff.timezone);let digest=null;
 if(time>=cutoff.local&&!state.emittedDates.includes(date)){
  const eligible=state.pending.filter(e=>localParts(e.observedAt,cutoff.timezone).date<date||(localParts(e.observedAt,cutoff.timezone).date===date&&(localParts(e.observedAt,cutoff.timezone).time<cutoff.local||(localParts(e.observedAt,cutoff.timezone).time===cutoff.local&&new Date(e.observedAt).getUTCSeconds()===0&&new Date(e.observedAt).getUTCMilliseconds()===0))));
  const consumed=new Set(eligible.map(e=>e.hash));
  digest={ref:date,date,cutoff:cutoff.local,successCount:eligible.filter(e=>e.status==='success').length,errorCount:eligible.filter(e=>e.status==='error').length,records:eligible,summaries};
  state.pending=state.pending.filter(e=>!consumed.has(e.hash));state.emittedDates.push(date);state.cursor=cutoff.now;
 }
 return {digest,nextDigestState:state};
}
module.exports={buildDigest};
