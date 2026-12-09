'use strict';
const S=require('./schema');const spec=require('../config/judge-schema.json');
function validate(receipt){
 if(!S.plain(receipt)||receipt.status!=='ok'||receipt.called!==true)return {valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 const r=receipt.response;
 if(!S.plain(r)||r.model!==spec.model||!S.plain(r.answers)||!S.own(r.answers,'needs_hold')||!S.plain(r.answers.needs_hold)||!S.plain(r.usage))return {valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 const a=r.answers.needs_hold,u=r.usage;
 if(a.type!=='noul'||typeof a.noul!=='number'||!Number.isFinite(a.noul)||a.noul<0||a.noul>1||!['input_tokens','output_tokens'].every(k=>S.own(u,k)&&Number.isSafeInteger(u[k])&&u[k]>=0))return {valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 return {valid:true,reason:a.noul>0.05?'JUDGE_VETO':null,noul:a.noul,usage:{input_tokens:u.input_tokens,output_tokens:u.output_tokens}};
}
async function call(request,adapter,event,enabled){
 if(!enabled()||typeof adapter!=='function')return {called:false,valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 // This adapter is server-owned. Neither rawAnswer nor an answer JSON field is a receipt.
 if(S.plain(event.mockJudgeReceipt)&&(['disabled','skipped'].includes(event.mockJudgeReceipt.status)||event.mockJudgeReceipt.called===false))return {called:false,valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 let receipt;
 try{receipt=await adapter({model:spec.model,state:request,questions:{needs_hold:{type:'noul',instructions:spec.instructions}}},event);}catch{return {called:true,valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};}
 if(!enabled())return {called:true,valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 if(S.plain(receipt)&&['disabled','skipped'].includes(receipt.status))return {called:false,valid:false,reason:'JUDGE_UNAVAILABLE_OR_INVALID'};
 return {called:true,...validate(receipt)};
}
module.exports={call,validate};
