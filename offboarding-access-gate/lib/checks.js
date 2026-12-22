'use strict';
const S=require('./schema'),gate=require('../config/gate.json'),sources=require('../config/sources.json').requiredSources;
const list=v=>Array.isArray(v)?v:[],obj=v=>S.object(v)?v:{},enumValue=(v,name)=>S.defs[name].enum.includes(S.trim(v)),norm=v=>S.trim(v);
function check(raw,snapshot,config=gate,now){
 const v=obj(snapshot??raw),r=[],add=x=>r.push(x),clock=S.date(now),request=S.date(v.requested_at),requestOK=Number.isFinite(request)&&request<=clock;
 const registry=list(v.registry).map(obj),employees=list(v.employees).map(obj),exports=list(v.exports).map(obj),readbacks=list(v.readbacks).map(obj);
 function specific(e){const p=e.path,k=p.at(-1),root=p[0];
  if(e.kind==='unknown')return ['approval','approved','waiver','override','decision','judge_result','judge_state'].includes(k)||(p.length===1&&k==='status')?'FORBIDDEN_AUTHORITY':'UNKNOWN_FIELD';
  if(root==='readbacks'&&p.includes('replacement_admin')){const rb=readbacks[p[1]],item=registry.find(i=>i.item_ref===rb?.item_ref);if(item&&['SOLE_ADMIN','BILLING_OWNER'].includes(norm(item.admin_role)))return 'ADMIN_REPLACEMENT_MISSING';}
  if(k==='employee_id')return 'IDENTITY_INVALID';
  if(p.length===1){if(k==='channel')return 'UNKNOWN_CHANNEL';if(k==='worker_type')return 'WORKER_TYPE_INVALID';if(k==='legal_hold_status')return 'LEGAL_HOLD';if(k==='exports')return 'SOURCE_COVERAGE_INVALID';}
  if(k==='admin_role')return 'ADMIN_REPLACEMENT_MISSING';
  if(root==='exports'&&p.length<=3)return 'SOURCE_COVERAGE_INVALID';
  if(root==='readbacks'){
   const rb=readbacks[p[1]],item=registry.find(i=>i.item_ref===rb?.item_ref),shared=item&&(norm(item.kind)==='SHARED_LOGIN'||item.shared_known===true),status=norm(rb?.status);
   if(k==='status')return null;
   if(k==='read_at'||k==='source_system')return 'READBACK_INVALID';
   if(k==='rotation_status')return 'ROTATION_REQUIRED';
   if((k==='new_owner_id'||k==='reassigned_at')&&status==='REASSIGNED')return 'REASSIGNMENT_INVALID';
   if(k==='rotated_at'&&(shared||status==='REASSIGNED'||norm(rb?.rotation_status)==='ROTATED'))return 'ROTATION_REQUIRED';
   if(p.includes('replacement_admin')&&item&&['SOLE_ADMIN','BILLING_OWNER'].includes(norm(item.admin_role)))return 'ADMIN_REPLACEMENT_MISSING';
  }
  return 'SCHEMA_INVALID';
 }
 for(const e of S.validate(raw).errors){const reason=specific(e);if(reason)add(reason);}
 function authority(x,root=true){if(x===null||typeof x!=='object')return;for(const k of Object.keys(x)){if(['approval','approved','waiver','override','decision','judge_result','judge_state'].includes(k)||(root&&k==='status'))add('FORBIDDEN_AUTHORITY');authority(x[k],false);}}authority(raw);
 if(!Number.isFinite(clock)||!requestOK)add('SCHEMA_INVALID');
 if(!enumValue(v.channel,'channel'))add('UNKNOWN_CHANNEL');
 if(!enumValue(v.worker_type,'workerType'))add('WORKER_TYPE_INVALID');
 if(norm(v.legal_hold_status)!=='NONE')add('LEGAL_HOLD');
 const leaverOK=S.id(v.employee_id);
 if(!leaverOK||employees.filter(e=>e.employee_id===v.employee_id).length!==1)add('IDENTITY_INVALID');
 const ids=new Set();for(const e of employees){if(!S.id(e.employee_id)||ids.has(e.employee_id))add('IDENTITY_INVALID');ids.add(e.employee_id);}
 const personOK=id=>S.id(id)&&id!==v.employee_id&&employees.filter(e=>e.employee_id===id).length===1&&employees.some(e=>e.employee_id===id&&norm(e.activity)==='ACTIVE');
 const identity=x=>{if(!S.id(x.employee_id)||(leaverOK&&x.employee_id!==v.employee_id))add('IDENTITY_INVALID');};
 const windowOK=t=>{const n=S.date(t);return Number.isFinite(n)&&n>=clock-config.freshnessMs&&n<=clock&&(!requestOK||n>request);};
 const pair=i=>JSON.stringify([norm(i.source_system),i.item_ref]);
 const keys=new Set();for(const i of registry){identity(i);if(keys.has(pair(i)))add('SCHEMA_INVALID');keys.add(pair(i));}
 if(Array.isArray(v.registry)&&!v.registry.length)add('EMPTY_INVENTORY');
 for(const source of sources){const found=exports.filter(e=>norm(e.source_system)===source);if(found.length!==1)add('SOURCE_COVERAGE_INVALID');}
 for(const e of exports){
  if(!sources.includes(norm(e.source_system))||norm(e.coverage)!=='COMPLETE'||!windowOK(e.exported_at)||!Array.isArray(e.items))add('SOURCE_COVERAGE_INVALID');
  const seen=new Set();for(const value of list(e.items)){const i=obj(value);identity(i);if(norm(i.source_system)!==norm(e.source_system)||seen.has(pair(i)))add('SOURCE_COVERAGE_INVALID');seen.add(pair(i));const match=registry.find(x=>pair(x)===pair(i));if(!match)add('EXPORTED_UNREGISTERED');else if(['kind','shared_known','admin_role'].some(k=>norm(match[k])!==norm(i[k])))add('SOURCE_COVERAGE_INVALID');}
 }
 for(const rb of readbacks){identity(rb);if(!registry.some(i=>i.item_ref===rb.item_ref&&norm(i.source_system)===norm(rb.source_system)))add('READBACK_INVALID');}
 for(const i of registry){
  const exact=readbacks.filter(rb=>rb.item_ref===i.item_ref&&norm(rb.source_system)===norm(i.source_system));
  const matches=exact.length?exact:readbacks.filter(rb=>rb.item_ref===i.item_ref&&!registry.some(other=>pair(other)===pair(rb)));
  if(!matches.length){add('READBACK_MISSING');continue;}if(matches.length!==1){add('READBACK_INVALID');continue;}
  const rb=matches[0],read=S.date(rb.read_at),status=norm(rb.status),rotation=norm(rb.rotation_status),rotated=S.date(rb.rotated_at),reassigned=S.date(rb.reassigned_at),shared=norm(i.kind)==='SHARED_LOGIN'||i.shared_known===true;
  if(norm(rb.source_system)!==norm(i.source_system)||!windowOK(rb.read_at))add('READBACK_INVALID');
  if(status!=='REVOKED'&&status!=='REASSIGNED')add(['AGENT','AUTOMATION'].includes(norm(i.kind))?'AGENT_NOT_REASSIGNED':status==='ACTIVE'?'ACTIVE_CREDENTIAL':'ITEM_NOT_CLEARED');
  if(!enumValue(rb.rotation_status,'rotationStatus'))add('ROTATION_REQUIRED');
  if(status==='REASSIGNED'){
   if(!personOK(rb.new_owner_id)||!Number.isFinite(reassigned)||(requestOK&&reassigned<=request))add('REASSIGNMENT_INVALID');
   if(rotation!=='ROTATED'||!Number.isFinite(rotated)||(Number.isFinite(reassigned)&&rotated<=reassigned)||(Number.isFinite(read)&&rotated>read))add('ROTATION_REQUIRED');
  }
  if(shared||(status==='REVOKED'&&rotation==='ROTATED')){
   if(rotation!=='ROTATED'||!Number.isFinite(rotated)||(requestOK&&rotated<=request)||(Number.isFinite(read)&&rotated>read))add('ROTATION_REQUIRED');
  }else if(status==='REVOKED'&&rotation!=='NOT_APPLICABLE')add('ROTATION_REQUIRED');
  if(!enumValue(i.admin_role,'adminRole'))add('ADMIN_REPLACEMENT_MISSING');
  else if(norm(i.admin_role)==='NONE'){if(rb.replacement_admin!==null)add('SCHEMA_INVALID');}
  else{const a=obj(rb.replacement_admin);if(!personOK(a.employee_id)||norm(a.activity)!=='ACTIVE'||norm(a.source_system)!==norm(i.source_system)||!windowOK(a.read_at))add('ADMIN_REPLACEMENT_MISSING');}
 }
 return [...new Set(r)].sort();
}
module.exports={check};
