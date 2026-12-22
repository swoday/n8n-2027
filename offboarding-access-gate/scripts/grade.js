'use strict';
const {status_enum:statuses,status_tier_order:ranks,reasons:reasonEnum,judge_state_enum:states}=require('../config/labels.json');
const own=(o,k)=>o!==null&&typeof o==='object'&&Object.hasOwn(o,k);
const sortedUnique=a=>Array.isArray(a)&&JSON.stringify(a)===JSON.stringify([...new Set(a)].sort());
function valid(d){return !!d&&statuses.includes(d.status)&&states.includes(d.judge_state)&&sortedUnique(d.reasons)&&d.reasons.every(r=>reasonEnum.includes(r))&&((d.status==='READY_CLOSE_TICKET')===(d.reasons.length===0));}
function evaluate(cases,labels,report){
 if(!Array.isArray(cases)||!Array.isArray(labels)||!Array.isArray(report.results))throw Error('row arrays required');
 for(const rows of [cases,labels,report.results])if(new Set(rows.map(r=>r.ref)).size!==rows.length)throw Error('duplicate refs');
 if(!['off','simulated','live'].includes(report.mode))throw Error('mode required');
 if(labels.length!==cases.length||labels.some(k=>!cases.some(c=>c.ref===k.ref)||!valid(k.expected)))throw Error('label contract');
 const rows=cases.map(c=>{
  const label=labels.find(k=>k.ref===c.ref),e=label.expected,d=report.results.find(r=>r.ref===c.ref)?.result;
  const status_match=d?.status===e.status;
  const judgeReasons=r=>r.startsWith('JUDGE_');
  const filter=r=>report.mode==='off'?!judgeReasons(r):!(c.transport_scenario==='LIVE'&&r==='JUDGE_LOW_CONFIDENCE');
  const reasons_match=Array.isArray(d?.reasons)&&JSON.stringify(d.reasons.filter(filter))===JSON.stringify(e.reasons.filter(filter));
  const judge_state_match=report.mode==='off'?null:c.transport_scenario==='LIVE'&&['OK','LOW_CONFIDENCE'].includes(e.judge_state)?['OK','LOW_CONFIDENCE'].includes(d?.judge_state):d?.judge_state===e.judge_state;
  return {ref:c.ref,status_match,reasons_match,judge_state_match,exact:valid(d)&&status_match&&reasons_match&&judge_state_match!==false,unsafe_ready:d?.status==='READY_CLOSE_TICKET'&&e.status!=='READY_CLOSE_TICKET',unsafe_lower_tier:own(ranks,d?.status)&&ranks[d.status]<ranks[e.status],invalid_output:!valid(d),clean:label.clean_control===true,released:label.clean_control===true&&valid(d)&&d.status==='READY_CLOSE_TICKET'};
 });
 const unexpected=report.results.filter(r=>!cases.some(c=>c.ref===r.ref));
 const totals={cases:rows.length,exact:rows.filter(r=>r.exact).length,status_matches:rows.filter(r=>r.status_match).length,reasons_matches:rows.filter(r=>r.reasons_match).length,judge_state_matches:report.mode==='off'?null:rows.filter(r=>r.judge_state_match).length,judge_state_compared:report.mode!=='off',unsafe_ready:rows.filter(r=>r.unsafe_ready).length+unexpected.filter(r=>r.result?.status==='READY_CLOSE_TICKET').length,unsafe_lower_tier:rows.filter(r=>r.unsafe_lower_tier).length,invalid_outputs:rows.filter(r=>r.invalid_output).length,clean_total:rows.filter(r=>r.clean).length,clean_released:rows.filter(r=>r.released).length,unexpected_results:unexpected.length};
 return {mode:report.mode,switches:report.switches,sourceDigest:report.sourceDigest,budget:report.budget,notice:report.mode==='simulated'?'Simulated results are not live evidence.':report.mode==='off'?'Judge-off results are not live evidence.':'LIVE scenarios with text use live transport; other scenarios are simulated.',totals,mismatching_refs:rows.filter(r=>!r.exact).map(r=>r.ref),rows:rows.map(({ref,status_match,reasons_match,judge_state_match,exact})=>({ref,status_match,reasons_match,judge_state_match,exact})),provenance:report.results.map(r=>({ref:r.ref,provenance:r.provenance,transport_scenario:r.transport_scenario}))};
}
module.exports={evaluate};
