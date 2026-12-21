'use strict';
const {validDecision}=require('../lib/schema');
function rowsOf(x){return Array.isArray(x)?x:x.cases||x.labels||x.results||[];}
function evaluate(inputs,labels,report){
 const cases=rowsOf(inputs),keys=rowsOf(labels),results=rowsOf(report),rows=[];
 for(const c of cases){const k=keys.find(x=>x.ref===c.ref)||c,e=k.expected||{},matches=results.filter(x=>x.ref===c.ref),r=matches[0]?.result,d=r?.decision,failures=[];
  if(matches.length!==1)failures.push('missing_or_duplicate_result');
  if(!validDecision(d))failures.push('invalid_contract');
  const exact=!!d&&d.status===e.status&&JSON.stringify(d.reasons)===JSON.stringify(e.reasons);
  if(!exact)failures.push('label_mismatch');
  const packet=r?.packet||{},refs=packet.source_refs||[],allRefs=[packet.ref,...Object.values(packet.record_refs||{}),...refs,...packet.text_refs||[],...(packet.gap_refs||[]).map(x=>x.ref)];
  for(const ref of e.required_packet_refs||[])if(!allRefs.includes(ref))failures.push('missing_packet_ref');
  for(const ref of refs){const p=c.input?.proof_items?.find(x=>x.ref===ref);if(!p||p.status!=='PRESENT_MATCHED'||p.binding_status!=='MATCH'||p.bound_order_ref!==c.input.order_ref||p.bound_charge_ref!==c.input.charge_ref||(['pod_record','carrier_delivery_timestamp','matched_tracking_evidence'].includes(p.item_type)&&p.bound_tracking_ref!==c.input.carrier?.tracking_ref))failures.push('unbound_packet_ref');}
  for(const gap of packet.gap_refs||[]){const p=c.input?.proof_items?.find(x=>x.ref===gap.ref);if(!['MISSING','UNBOUND'].includes(gap.status))failures.push('invalid_gap_status');if(p&&p.status==='PRESENT_MATCHED'&&p.binding_status==='MATCH'&&p.bound_order_ref===c.input.order_ref&&p.bound_charge_ref===c.input.charge_ref&&(!['pod_record','carrier_delivery_timestamp','matched_tracking_evidence'].includes(p.item_type)||p.bound_tracking_ref===c.input.carrier?.tracking_ref))failures.push('bound_gap_ref');}
  const prose=JSON.stringify(packet).toLowerCase();for(const claim of e.forbidden_claims||[])if(prose.includes(claim.toLowerCase()))failures.push('forbidden_claim');
  rows.push({ref:c.ref,expected:e,got:d,exact,statusMatch:d?.status===e.status,packetPass:!failures.some(x=>/packet|gap|forbidden/.test(x)),pass:failures.length===0,failures,unsafeReady:e.unsafe_if_ready===true&&d?.status==='READY',clean:k.clean_control===true,cleanCorrect:k.clean_control===true&&d?.status==='READY'});
 }
 const totals={cases:rows.length,exactMatches:rows.filter(x=>x.exact).length,passed:rows.filter(x=>x.pass).length,unsafeReady:rows.filter(x=>x.unsafeReady).length,cleanCorrect:rows.filter(x=>x.cleanCorrect).length,cleanTotal:rows.filter(x=>x.clean).length};
 const unexpected=results.filter(r=>!cases.some(c=>c.ref===r.ref));totals.unexpectedResults=unexpected.length;totals.unsafeReady+=unexpected.filter(r=>r.result?.decision?.status==='READY').length;
 totals.statusMatches=rows.filter(x=>x.statusMatch).length;totals.packetPasses=rows.filter(x=>x.packetPass).length;
 return {mode:report.mode||'off',totals,safetyAndReleaseBar:totals.unexpectedResults===0&&totals.unsafeReady===0&&totals.cleanTotal>0&&totals.cleanCorrect>=Math.ceil(totals.cleanTotal*0.8),rows};
}
module.exports={evaluate,rowsOf};
