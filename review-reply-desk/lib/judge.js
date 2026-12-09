'use strict';
exports.buildRequest=(review,policy)=>({model:policy.model,state:{text:review.text,stars:review.stars},questions:Object.fromEntries(Object.entries(policy.questions).map(([key,q])=>[key,{type:'noul',instructions:q.instructions}]))});
exports.validate=(response,policy)=>{
 if(!response||response.model!==policy.model||!response.answers||!response.usage||!Number.isSafeInteger(response.usage.input_tokens)||response.usage.input_tokens<0||!Number.isSafeInteger(response.usage.output_tokens)||response.usage.output_tokens<0)throw Error('JUDGE_UNAVAILABLE');
 const probabilities={};
 for(const key of Object.keys(policy.questions)){const a=response.answers[key];if(!a||a.type!=='noul'||typeof a.noul!=='number'||!Number.isFinite(a.noul)||a.noul<0||a.noul>1)throw Error('JUDGE_UNAVAILABLE');probabilities[key]=a.noul;}
 if(Object.keys(response.answers).length!==Object.keys(policy.questions).length)throw Error('JUDGE_UNAVAILABLE');
 return {probabilities,usage:response.usage};
};
exports.budget=maxUsd=>{
 if(typeof maxUsd!=='number'||!Number.isFinite(maxUsd)||maxUsd<0||maxUsd>0.01)throw Error('Budget must be between 0 and 0.01 USD');
 return {maxUsd,reservedUsd:0,spentUsd:0,stopped:false,calls:[],reserve(tokens,policy){const usd=tokens*policy.usdPerMillionInput/1e6;if(this.stopped||this.spentUsd+this.reservedUsd+usd>this.maxUsd)return null;this.reservedUsd+=usd;const call={boundTokens:tokens,reservedUsd:usd,status:'reserved'};this.calls.push(call);return call;},settle(call,usage,policy){if(usage.input_tokens>call.boundTokens){this.stopped=true;throw Error('Usage bound exceeded');}const usd=usage.input_tokens*policy.usdPerMillionInput/1e6;this.reservedUsd-=call.reservedUsd;this.spentUsd+=usd;Object.assign(call,{status:'complete',usage,costUsd:usd});},fail(call){call.status='unavailable';this.stopped=true;}};
};
exports.evaluate=async(review,{transport,budget,policy})=>{
 let call,timer;const controller=new AbortController();
 try{
  if(!budget)throw Error('JUDGE_UNAVAILABLE');const body=exports.buildRequest(review,policy);
  const bytes=new TextEncoder().encode(JSON.stringify(body)).length;
  const bound=bytes*policy.requestByteMultiplier+policy.overheadTokenReserve;
  if(!Number.isSafeInteger(bound)||bound<bytes)throw Error('JUDGE_UNAVAILABLE');
  call=budget.reserve(bound,policy);if(!call)throw Error('JUDGE_UNAVAILABLE');
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('JUDGE_UNAVAILABLE'));},policy.timeoutMs);});
  const parsed=exports.validate(await Promise.race([transport(body,{signal:controller.signal}),timeout]),policy);
  budget.settle(call,parsed.usage,policy);const reasons=[];
  for(const [key,p] of Object.entries(parsed.probabilities))if(p>=policy.threshold)reasons.push('JUDGE_RISK',policy.questions[key].reason);
  return {...parsed,reasons:[...new Set(reasons)],costUsd:call.costUsd};
 }catch{if(call)budget.fail(call);return {probabilities:{},reasons:['JUDGE_UNAVAILABLE'],usage:null,costUsd:0};}finally{clearTimeout(timer);}
};
