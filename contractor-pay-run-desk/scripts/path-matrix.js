'use strict';
const {PATH_REGISTRY,CLASSES}=require('../lib/paths'),{runCase}=require('./fixture-runner');
// Protocol support is explicit. A new registry entry needs a reviewed payload adapter.
const routes={timesheet_attachment:['attach','lock','draft'],contract_sheet:['contract_update'],rate_fetch:['rate_update'],manual_rate_entry:['rate_update'],slack_interaction:['approve'],rerun:['rerun'],void:['void']};
const representatives={currency_maths:'P07',rate_source:'P13',period:'P17',sign_adjustment:'P20',identity:'P27',sheet_integrity:'P32',output:'P36a',clean_control:'C01',path:'A06'};
async function matrix(cases){const records=[];
 for(const [path,rule]of Object.entries(PATH_REGISTRY)){
  if(!routes[path]||JSON.stringify(routes[path])!==JSON.stringify(rule.actions)||rule.guard!=='payrun-v1'||CLASSES.some(c=>!rule.classes.includes(c))){records.push({path,pass:false,reason:'UNREVIEWED_PATH'});continue;}
  for(const cls of CLASSES){const base=structuredClone(cases.find(c=>c.caseRef===representatives[cls]));const primary=base.orderedActions.find(a=>a.path===base.path)||base.orderedActions.at(-1);const applicable=rule.actions.includes(primary.action);
   if(applicable){primary.path=path;if(path==='manual_rate_entry'&&primary.action==='rate_update'){primary.payload.legs=[];}
    const got=await runCase(base);const clean=cls==='clean_control';records.push({path,class:cls,action:primary.action,applicable:true,pass:clean?got.disposition==='RELEASED_TO_APPROVAL':got.draftCount===0&&got.reasons.length>0});
   }else{base.orderedActions=[{...primary,path}];base.concurrencySchedule=[];const got=await runCase(base);records.push({path,class:cls,action:primary.action,applicable:false,pass:got.reasons.includes('UNKNOWN_PATH')&&got.draftCount===0&&got.approvalCount===0});}
  }
  // Every allowed action must run the common input guard, including void.
  for(const action of rule.actions){const c=structuredClone(cases[0]);c.concurrencySchedule=[];c.orderedActions=[{id:'guard',path,action,actor:{identityRef:'id-prep-01',authMethod:'operator_session'},payload:{runRef:'RUN-GUARD',bankDetails:{accountNumber:'00000000'}}}];const g=await runCase(c);records.push({path,action,class:'bank_egress',applicable:true,pass:g.reasons.includes('BANK_DETAIL_REJECTED')&&g.draftCount===0});}
  for(const cls of CLASSES)for(const action of rule.actions){
   const c=structuredClone(cases.find(c=>c.caseRef===representatives[cls])),t=c.orderedActions.find(a=>a.payload.timesheet)?.payload.timesheet,runRef=c.orderedActions[0].payload.runRef;
   let payload={runRef};if(action==='attach')payload.timesheet=t;if(action==='lock')payload={...payload,periodRef:t?.periodRef,placementRefs:c.initialState.placementRefs};if(action==='contract_update')payload={...payload,placementRef:t?.placementRef,contractVersion:2,changes:{}};if(action==='rate_update')payload={...payload,...(path==='manual_rate_entry'?{legs:[]}:{requestLegs:[]})};if(action==='void')payload.reasonCode='review_cancelled';if(action==='approve')payload={...payload,workspaceId:'T0KESTRELFAKE',appId:'A0PAYRUNFAKE',userId:cls==='path'?'U0PREP01FAKE':'U0APPR01FAKE',actionId:'approve_run',nonce:'matrix-'+cls,approvalToken:{fromLock:1}};
   c.orderedActions.push({id:'matrix-action',path,action,actor:action==='approve'?{channel:'slack'}:{identityRef:'id-prep-01',authMethod:'operator_session'},payload,...(action==='approve'?{signing:{mode:'valid'}}:{})});
   const got=await runCase(c),allowedApproval=cls==='clean_control'&&action==='approve';records.push({path,class:cls,action,phase:'after_assessment',applicable:true,pass:got.draftCount===0&&got.approvalCount===(allowedApproval?1:0)&&(!allowedApproval||got.disposition==='APPROVED')&&(cls==='clean_control'||got.reasons.length>0)});
  }
 }
 return {cells:records.length,failures:records.filter(r=>!r.pass).length,records};
}
module.exports={matrix};
