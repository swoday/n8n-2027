'use strict';
const N=require('./normalise'),S=require('./schema'),C=require('./checks'),R=require('./router'),K=require('./card'),A=require('./audit');
const codes=new Set(Object.keys(require('../config/reasons.json')).map(k=>k.slice('STOCKTAKE_V1/'.length)).filter(k=>k!=='READY_FOR_STOCK_SIGNOFF'));
const safeRef=ref=>typeof ref==='string'&&ref.length>0?ref:'UNATTRIBUTED';
function failure(code,priorReasons=[],ref){const reasons=Array.isArray(priorReasons)?priorReasons.filter(r=>codes.has(r)):[],decision=R.route([...reasons,codes.has(code)?code:'OUTPUT_INVALID']);return {schemaVersion:'STOCKTAKE_V1',ref:safeRef(ref),...decision,cards:[K.build({},decision)],audit:null};}
function construct(input,validPaths,reasons,ref){const decision=R.route(reasons),cards=[];
 for(const c of validPaths.lists.counts||[]){if(!c){cards.push(K.build({},decision));continue;}cards.push(K.build({countId:c.countId&&!c.ambiguous?c.row.countId:null,item:!c.ambiguous&&c.item.known?c.item.value:null,expectedQty:!c.ambiguous?validPaths.expected.get(c):null,countedQty:!c.ambiguous&&c.qty?c.row.qty:null,unit:!c.ambiguous&&c.unit?c.row.unit:null},decision));}
 const countKeys=new Set((validPaths.lists.counts||[]).filter(Boolean).map(c=>c.item.key));for(const d of validPaths.lists.scope||[])if(d.item.known&&!countKeys.has(d.item.key))cards.push(K.build({item:d.item.value},decision));
 if(!cards.length)cards.push(K.build({},decision));return {schemaVersion:'STOCKTAKE_V1',ref:safeRef(ref),...decision,cards,audit:null};}
function prepare(input,options={}){let reasons=[];try{const v=S.validate(input,options.config);reasons=v.reasons;if(!v.validPaths.root)return failure('INPUT_INVALID',[],options.ref);reasons=[...reasons,...C.run(input,v.validPaths,options.config)];if(options.gateEnabled!==true)reasons.push('GATE_DISABLED');if(options.harnessFault==='ENGINE_THROW')throw Error('synthetic');return construct(input,v.validPaths,reasons,options.ref);}catch{return failure('ENGINE_ERROR',reasons,options.ref);}}
function receipt(result,input,options={}){return A.append({inputDigest:A.digest(input),sourceDigest:A.hashValid(options.sourceDigest)?options.sourceDigest:A.genesis,configDigest:A.digest(options.config),ref:result.ref,gateEnabled:options.gateEnabled===true,status:result.status,reasons:result.reasons},options.previousHash);}
function attach(result,input,options={}){try{if(options.harnessFault==='AUDIT_FAIL')throw Error('synthetic');result.audit=receipt(result,input,options);if(!A.verify(result.audit))throw Error('receipt');return result;}catch{return failure('AUDIT_FAILED',result.reasons,result.ref);}}
function valid(result){try{if(!N.object(result)||Object.keys(result).sort().join(',')!=='audit,cards,reasons,ref,schemaVersion,status'||result.schemaVersion!=='STOCKTAKE_V1'||typeof result.ref!=='string'||result.ref.length===0||!A.decisionValid(result)||!Array.isArray(result.cards)||result.cards.length===0||result.cards.length>1000)return false;
 for(const c of result.cards){if(!N.object(c)||Object.keys(c).sort().join(',')!=='countId,countedQty,expectedQty,item,notice,proposedDelta,reasons,status,unit'||c.notice!==K.notice||c.status!==result.status||A.canonical(c.reasons)!==A.canonical(result.reasons)||c.countId!==null&&!N.id(c.countId)||c.unit!==null&&!['EA','PACK'].includes(c.unit)||c.item!==null&&(!N.object(c.item)||Object.keys(c.item).sort().join(',')!==S.itemFields.slice().sort().join(',')||!S.defaultConfig.catalogue.items.some(item=>S.itemKey(item)===S.itemKey(c.item))))return false;
  if(!['expectedQty','countedQty'].every(k=>c[k]===null||N.integer(c[k]))||c.proposedDelta!==(c.expectedQty!==null&&c.countedQty!==null?c.countedQty-c.expectedQty:null))return false;}
 return true;}catch{return false;}}
function output(candidate,input,options={}){const prior=Array.isArray(N.get(candidate,'reasons'))?candidate.reasons.filter(r=>codes.has(r)):[];
 if(!valid(candidate))return failure('OUTPUT_INVALID',prior,options.ref);
 const a=candidate.audit;
 if(!A.verify(a)||a.ref!==candidate.ref||a.status!==candidate.status||A.canonical(a.reasons)!==A.canonical(candidate.reasons)||a.inputDigest!==A.digest(input)||a.sourceDigest!==(A.hashValid(options.sourceDigest)?options.sourceDigest:A.genesis)||a.configDigest!==A.digest(options.config)||a.gateEnabled!==(options.gateEnabled===true))return failure('AUDIT_FAILED',prior,candidate.ref);
 // Recompute READY independently from submitted state, including all card values.
 if(candidate.status==='READY_FOR_STOCK_SIGNOFF'){const expected=prepare(input,options);if(expected.status!==candidate.status||A.canonical(expected.cards)!==A.canonical(candidate.cards)||safeRef(options.ref)!==candidate.ref)return failure('OUTPUT_INVALID',prior,candidate.ref);}
 return candidate;}
function run(input,options={}){const result=prepare(input,options);if(options.harnessFault==='OUTPUT_RAW'){const guarded=output(input,input,options);return failure('OUTPUT_INVALID',[...result.reasons,...guarded.reasons],options.ref);}const audited=attach(result,input,options);if(audited.reasons.includes('AUDIT_FAILED')&&audited.audit===null)return audited;return output(audited,input,options);}
// Every stage recomputes from the entry envelope, avoiding serialized internal Maps.
// Stage markers detect runner input passthrough; earlier holds are retained.
function stage(value,expected,next,options={}){const input=N.get(value,'input'),ref=N.get(value,'ref'),old=N.get(value,'result');let result=prepare(input,{...options,ref});const prior=valid(old)?old.reasons:[];
 if(N.get(value,'stage')!==expected)result=failure('OUTPUT_INVALID',[...result.reasons,...prior],ref);
 else if(prior.length){const decision=R.route([...result.reasons,...prior]);result={...result,...decision,cards:result.cards.map(c=>({...c,...decision}))};}
 return {stage:next,input,ref:safeRef(ref),result};}
module.exports={run,failure,prepare,construct,receipt,attach,valid,output,stage};
