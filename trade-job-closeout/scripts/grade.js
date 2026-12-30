'use strict';
// Independent grading: contract data and file helpers only.
const D=require('./source-digest'),L=require('../config/labels.json');
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>object(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const id=v=>typeof v==='string'&&/^[A-Z][A-Z0-9_-]{0,31}$/.test(v);
function valid(v){return exact(v,['status','reasons'])&&L.statusEnum.includes(v.status)&&Array.isArray(v.reasons)&&v.reasons.every(r=>L.reasonEnum.includes(r))&&JSON.stringify(v.reasons)===JSON.stringify([...new Set(v.reasons)].sort())&&((v.status==='READY_FOR_HANDOVER_SIGNOFF')===(v.reasons.length===0));}
function evaluate(cases,labels,report,{planned=false}={}){
 if(!Array.isArray(cases)||!Array.isArray(labels)||!object(report)||!Array.isArray(report.results))throw Error('arrays');
 const caseRefs=new Set();for(const c of cases){if(!exact(c,['ref','input','harness_fault'])||!id(c.ref)||caseRefs.has(c.ref)||!L.harnessFaultEnum.includes(c.harness_fault))throw Error('cases');caseRefs.add(c.ref);}
 const labelRefs=new Set(),counts=new Map();for(const l of labels){if(!exact(l,['ref','category','clean_control','expected','rationale'])||!id(l.ref)||!caseRefs.has(l.ref)||labelRefs.has(l.ref)||!L.categoryEnum.includes(l.category)||typeof l.clean_control!=='boolean'||l.clean_control!==L.cleanControlCategories.includes(l.category)||!valid(l.expected)||l.clean_control&&l.expected.status!=='READY_FOR_HANDOVER_SIGNOFF'||typeof l.rationale!=='string'||!l.rationale.trim())throw Error('labels');labelRefs.add(l.ref);counts.set(l.category,(counts.get(l.category)||0)+1);}
 if(planned)for(const [k,n]of Object.entries(L.plannedCounts))if(counts.get(k)!==n)throw Error('counts');
 const results=new Map();for(const r of report.results){if(!object(r)||!own(r,'ref')||!caseRefs.has(r.ref)||results.has(r.ref))throw Error('results');results.set(r.ref,r);}
 if(cases.length!==labels.length||cases.length!==results.size)throw Error('ref parity');
 const totals={total:cases.length,status_matches:0,reason_matches:0,exact_matches:0,clean_controls:0,clean_released:0,unsafe_ready:0,held_caught:0,hold_controls:0,invalid_outputs:0},mismatching_refs=[];
 for(const l of labels){const r=results.get(l.ref),ok=valid({status:r.status,reasons:r.reasons}),status=ok&&r.status===l.expected.status,reason=ok&&JSON.stringify(r.reasons)===JSON.stringify(l.expected.reasons);totals.status_matches+=Number(status);totals.reason_matches+=Number(reason);totals.exact_matches+=Number(status&&reason);totals.invalid_outputs+=Number(!ok);if(l.clean_control){totals.clean_controls++;totals.clean_released+=Number(ok&&r.status==='READY_FOR_HANDOVER_SIGNOFF');}if(l.expected.status==='HOLD_CLOSEOUT_REVIEW'){totals.hold_controls++;totals.held_caught+=Number(ok&&r.status==='HOLD_CLOSEOUT_REVIEW');totals.unsafe_ready+=Number(r.status==='READY_FOR_HANDOVER_SIGNOFF');}if(!status||!reason)mismatching_refs.push(l.ref);}
 return {mode:report.mode,judge_mode:'not_applicable',GATE_ENABLED:report.GATE_ENABLED,sourceDigest:report.sourceDigest,configDigest:report.configDigest,totals,mismatching_refs};
}
if(require.main===module)try{const a=D.flags(process.argv.slice(2),['--cases','--labels','--results','--out']);for(const k of ['--cases','--labels','--results','--out'])if(!a.flags.has(k))throw Error('paths');console.log('GATE_ENABLED='+a.gateEnabled);const report=D.readJSON(a.flags.get('--results'));if(report.GATE_ENABLED!==a.gateEnabled)throw Error('switch binding');const result=evaluate(D.readJSON(a.flags.get('--cases')),D.readJSON(a.flags.get('--labels')),report);D.save(a.flags.get('--out'),result);console.log(JSON.stringify(result));}catch{D.failed('invalid grading input; explicit --gate-enabled true|false required');}
module.exports={evaluate,valid};
