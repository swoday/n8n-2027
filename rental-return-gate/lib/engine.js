'use strict';
const N=require('./normalise'),S=require('./schema'),C=require('./checks'),D=require('./dates'),K=require('./card'),A=require('./audit'),channels=require('./channels'),messages=require('../config/reasons.json');
const resultFields=['status','reasons','batchId','channel','targetRentalIds','evaluatedAt','gateEnabled','summary','missingChecks','proposal','audit','metadata'];
const auditFields=['ref','recordHash','previousHash','inputHash','configHash','sourceDigest'];
function construct(input,context,reasons){const rs=A.sorted(reasons),batchId=N.id(N.get(input,'batchId'))?N.trim(input.batchId):null,channel=channels.list().includes(N.get(input,'channel'))?input.channel:null;
 const targetRentalIds=Array.isArray(N.get(input,'targetRentalIds'))?[...new Set(input.targetRentalIds.filter(N.id).map(N.trim))]:[],evaluatedAt=D.parseISO(N.get(context,'now'))!==null?context.now:null,sourceDigest=A.hashValid(N.get(context,'sourceDigest'))?context.sourceDigest:A.genesis;
 const result={status:rs.length?'HOLD_RETURN_REVIEW':'READY_FOR_STOCK_RELEASE_SIGNOFF',reasons:rs,batchId,channel,targetRentalIds,evaluatedAt,gateEnabled:N.get(context,'enabled')===true,summary:'',missingChecks:rs.map(code=>({code,message:messages.reasons[code].message})),proposal:null,audit:{ref:batchId||'UNATTRIBUTED',recordHash:A.genesis,previousHash:A.genesis,inputHash:A.digest(input),configHash:A.digest(N.get(context,'config')),sourceDigest},metadata:{gate:'Rental Return Gate',judge_mode:'not_applicable',sourceDigest}};
 if(!rs.length){const wanted=new Set(targetRentalIds.map(N.staffKey)),assetIds=[...new Set(input.rentals.filter(r=>wanted.has(N.staffKey(r.rentalId))).map(r=>N.trim(r.assetId)))];result.proposal=K.render({...result,assetIds,releaserStaffId:N.trim(input.releaserStaffId)});}
 result.summary=K.summary(result);return result;
}
function failure(code,input,context={},prior=[]){return construct(input,context,[...(Array.isArray(prior)?prior:[]),code]);}
function prepare(raw,context={}){let input,reasons=[];try{input=N.parse(raw);}catch{return failure('INPUT_INVALID',null,context);}
 if(!N.object(input))return failure('INPUT_INVALID',input,context);
 try{const v=S.validate(input,N.get(context,'config'));reasons=v.reasons;reasons=[...reasons,...C.run(input,context,v.validity)];if(N.get(context,'harnessFault')==='ENGINE_THROW')throw Error('synthetic');return construct(input,context,reasons);}catch{return failure('ENGINE_ERROR',input,context,reasons);}}
function event(result){return {ref:result.audit.ref,targetRentalIds:result.targetRentalIds,channel:result.channel,trustedNow:result.evaluatedAt,enabled:result.gateEnabled,status:result.status,reasons:result.reasons,inputHash:result.audit.inputHash,configHash:result.audit.configHash,sourceDigest:result.audit.sourceDigest};}
function receipt(result,previousHash=A.genesis){return A.append(event(result),previousHash);}
function attach(result,input,context={}){try{if(N.get(context,'harnessFault')==='AUDIT_FAIL')throw Error('synthetic');const proof=receipt(result,N.get(context,'previousHash')||A.genesis);const audit={};for(const k of auditFields)audit[k]=proof[k];return {...result,audit};}catch{return failure('AUDIT_FAILED',input,context,result.reasons);}}
function valid(r){try{
 if(!A.exact(r,resultFields)||!A.decisionValid(r)||!(r.batchId===null||N.id(r.batchId))||!(r.channel===null||channels.list().includes(r.channel))||!Array.isArray(r.targetRentalIds)||!r.targetRentalIds.every(N.id)||new Set(r.targetRentalIds).size!==r.targetRentalIds.length||!(r.evaluatedAt===null||D.parseISO(r.evaluatedAt)!==null)||typeof r.gateEnabled!=='boolean'||!A.exact(r.metadata,['gate','judge_mode','sourceDigest'])||r.metadata.gate!=='Rental Return Gate'||r.metadata.judge_mode!=='not_applicable'||!A.hashValid(r.metadata.sourceDigest)||!A.exact(r.audit,auditFields)||!N.id(r.audit.ref)||!['recordHash','previousHash','inputHash','configHash','sourceDigest'].every(k=>A.hashValid(r.audit[k]))||r.audit.sourceDigest!==r.metadata.sourceDigest)return false;
 if(A.canonical(r.missingChecks)!==A.canonical(r.reasons.map(code=>({code,message:messages.reasons[code].message})))||r.summary!==K.summary(r))return false;
 if(r.reasons.length)return r.proposal===null;
 const p=r.proposal;return r.gateEnabled===true&&r.batchId!==null&&r.channel!==null&&r.evaluatedAt!==null&&r.targetRentalIds.length>0&&A.exact(p,['batchId','targetRentalIds','assetIds','releaserStaffId','humanSignoffRequired','statement'])&&p.batchId===r.batchId&&A.canonical(p.targetRentalIds)===A.canonical(r.targetRentalIds)&&Array.isArray(p.assetIds)&&p.assetIds.length>0&&p.assetIds.every(N.id)&&new Set(p.assetIds).size===p.assetIds.length&&N.id(p.releaserStaffId)&&p.humanSignoffRequired===true&&p.statement===K.notice;
 }catch{return false;}}
function output(candidate,input,context={}){const prior=Array.isArray(N.get(candidate,'reasons'))?candidate.reasons:[];
 if(!valid(candidate)){const sourceDigest=N.get(N.get(candidate,'metadata'),'sourceDigest'),placeholder={ref:N.id(N.get(candidate,'batchId'))?candidate.batchId:'UNATTRIBUTED',recordHash:A.genesis,previousHash:A.genesis,inputHash:A.genesis,configHash:A.genesis,sourceDigest};if(N.object(candidate)&&valid({...candidate,audit:placeholder}))return failure('AUDIT_FAILED',input,context,prior);const computed=prepare(input,context);return failure('OUTPUT_INVALID',input,context,[...prior,...computed.reasons]);}
 const a=candidate.audit;let proof;try{proof=receipt(candidate,a.previousHash);}catch{return failure('AUDIT_FAILED',input,context,prior);}
 if(a.recordHash!==proof.recordHash||a.ref!==(candidate.batchId||'UNATTRIBUTED')||a.inputHash!==A.digest(input)||a.configHash!==A.digest(N.get(context,'config'))||a.sourceDigest!==(A.hashValid(N.get(context,'sourceDigest'))?context.sourceDigest:A.genesis)||candidate.gateEnabled!==(N.get(context,'enabled')===true)||candidate.evaluatedAt!==(D.parseISO(N.get(context,'now'))===null?null:context.now))return failure('AUDIT_FAILED',input,context,prior);
 if(candidate.status==='READY_FOR_STOCK_RELEASE_SIGNOFF'){const expected=prepare(input,context);if(expected.status!==candidate.status||A.canonical(expected.proposal)!==A.canonical(candidate.proposal))return failure('OUTPUT_INVALID',input,context,[...prior,...expected.reasons]);}
 return candidate;
}
function run(raw,context={}){let input;try{input=N.parse(raw);}catch{input=null;}let result=prepare(input,context);result=attach(result,input,context);if(result.reasons.includes('AUDIT_FAILED'))return result;
 if(N.get(context,'harnessFault')==='OUTPUT_TAMPER')result={...result,proposal:{}};return output(result,input,context);
}
module.exports={run,prepare,construct,failure,attach,receipt,event,valid,output,resultFields,auditFields};
