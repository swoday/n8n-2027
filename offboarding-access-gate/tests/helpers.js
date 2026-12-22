'use strict';
const now='2026-12-20T12:00:00.000Z';
const iso=n=>new Date(Date.parse(now)+n).toISOString();
function clean(kind='SEAT',channel='HR_FORM'){
 const item={item_ref:'item-a',employee_id:'person-a',source_system:'APPS',kind,shared_known:false,admin_role:'NONE'};
 return {ref:'ticket-a',channel,requested_at:iso(-3600000),employee_id:'person-a',worker_type:'EMPLOYEE',legal_hold_status:'NONE',registry:[{...item}],employees:[{employee_id:'person-a',activity:'INACTIVE'},{employee_id:'person-b',activity:'ACTIVE'}],exports:['DIRECTORY','APPS','CREDENTIALS','AUTOMATIONS'].map(source_system=>({source_system,exported_at:iso(-120000),coverage:'COMPLETE',items:source_system==='APPS'?[{...item}]:[]})),readbacks:[{item_ref:'item-a',employee_id:'person-a',source_system:'APPS',read_at:iso(-60000),status:'REVOKED',new_owner_id:null,reassigned_at:null,rotation_status:'NOT_APPLICABLE',rotated_at:null,replacement_admin:null}],text:{hr_remarks:null,exit_note:null,handover_comment:null,item_comments:[],subject:null,quoted_text:null,attached_text:null}};
}
function reassign(v){Object.assign(v.readbacks[0],{status:'REASSIGNED',new_owner_id:'person-b',reassigned_at:iso(-240000),rotation_status:'ROTATED',rotated_at:iso(-180000)});return v;}
function sync(v){v.exports.forEach(e=>{e.items=v.registry.filter(i=>i.source_system===e.source_system).map(i=>({...i}));});return v;}
const deps=extra=>({now,env:{GATE_ENABLED:'true',JUDGE_ENABLED:'true'},persist:async()=>true,...extra});
module.exports={now,iso,clean,reassign,sync,deps};
