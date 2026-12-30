'use strict';
const config=require('../lib/schema').defaultConfig;
const clone=v=>JSON.parse(JSON.stringify(v));
function clean(index=0){
 const kind=['kitchen','bathroom','heating'][index%3],suffix=String(index+1),j='J'+suffix,c='C'+suffix,p='P'+suffix;
 const required={kitchen:['completion_record','electrical_certificate'],bathroom:['completion_record','water_test'],heating:['completion_record','commissioning_record']};
 const v={channel:'APP_EXPORT',jobs:[{jobId:j,customerId:c,scopeVersion:1,type:kind,status:'field_complete'}],tasks:[{taskId:'T'+suffix,jobId:j,scopeVersion:1,type:'installation',status:'complete',partyId:p,completedAt:'2026-12-29T08:00:00Z',note:null}],documents:required[kind].map((type,i)=>({documentId:'D'+suffix+'_'+i,jobId:j,scopeVersion:1,type,status:'present',partyId:p,fileRef:'F'+suffix+'_'+i,completedAt:'2026-12-29T09:00:00Z'})),snags:[],signoffs:[{signoffId:'S'+suffix,jobId:j,scopeVersion:1,partyId:c,decision:'accepted',signedAt:'2026-12-29T11:00:00Z',comment:''}],parties:[{partyId:c,role:'customer'},{partyId:p,role:index%2?'subcontractor':'crew'}],previousClosures:[]};
 if(kind==='heating')v.tasks.push({...v.tasks[0],taskId:'U'+suffix,type:'testing',completedAt:'2026-12-29T09:30:00Z'});
 if(index%4===1)v.snags.push(snag(v));
 if(index%4===2)v.documents.push({...v.documents[0],documentId:'OLD'+suffix,fileRef:'OLD_FILE'+suffix,status:'superseded',completedAt:'2026-12-28T09:00:00Z'});
 if(index%4===3){v.parties.push({partyId:'Q'+suffix,role:'subcontractor'});v.documents[1].partyId='Q'+suffix;v.tasks[0].note=' \u200b\u180e\u2060\ufeff\t';v.signoffs[0].signedAt='2026-12-29T12:00:00+01:00';}
 return v;
}
function snag(v){return {snagId:'SN1',jobId:v.jobs[0].jobId,scopeVersion:1,status:'closed',reopened:false,closedBy:v.parties[1].partyId,closedAt:'2026-12-29T10:00:00Z',description:null};}
const options=extra=>({config,trustedNow:'2026-12-30T12:00:00Z',killSwitch:false,ref:'TEST',sourceDigest:'a'.repeat(64),...extra});
const decide=(v,extra)=>require('../lib/engine').run(v,options(extra));
module.exports={clone,clean,snag,options,decide};
