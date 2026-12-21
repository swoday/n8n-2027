'use strict';
const config=require('../config/jev.json'),{hash}=require('./audit');
const trusted=new WeakMap();
function createBudget({cap=0.005,spent=0,persist=()=>{}}={}){let reserved=0;return {reserve(amount){if(!Number.isFinite(amount)||amount<=0||spent+reserved+amount>cap)return false;reserved+=amount;persist({spent,reserved,cap});return true;},settle(reservation,cost){reserved-=reservation;spent+=cost;persist({spent,reserved,cap});},get state(){return {spent,reserved,cap};}};}
async function dispatch({url,key,body,signal}){return fetch(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal});}
function createJudge({transport=dispatch,budget=createBudget({cap:0}),clock=()=>Date.now(),mode='off',timeoutMs=config.timeout_ms,key,endpoint,enabled=()=>false}={}){
 const consumed=new WeakSet();
 return {
  async run(textSnapshot){
   const snapshot=JSON.parse(JSON.stringify(textSnapshot)),digest=hash(snapshot),invocation=require('node:crypto').randomUUID();
   const result=(reason,extra={})=>{const r=Object.freeze({reason,provenance:mode,model:config.model,invocation,digest,at:clock(),...extra});trusted.set(r,{digest,invocation});return r;};
   if(!['live','simulated'].includes(mode)||!enabled()||!key||timeoutMs<5000)return result('JUDGE_UNAVAILABLE');
   const reservation=Math.max(1000,Math.ceil(JSON.stringify(snapshot).length*2+4096))*config.pricing.input_usd_per_million_tokens/1000000;
   let booked=false,timer;
   try{
    if(!budget.reserve(reservation))return result('JUDGE_UNAVAILABLE');booked=true;
    const controller=new AbortController();
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('timeout'));},timeoutMs);});
    const body={model:config.model,state:{sources:snapshot},questions:{[config.question_key]:{type:config.question_type,instructions:config.question_instructions}}};
    const response=await Promise.race([transport({url:endpoint||config.default_endpoint,key,body,signal:controller.signal}),timeout]);
    if(!response||response.status!==200)throw Error('http');
    let data;try{data=await Promise.race([response.json(),timeout]);}catch(error){return result(error?.name==='AbortError'||controller.signal.aborted?'JUDGE_UNAVAILABLE':'JUDGE_INVALID');}
    const a=data?.answers?.[config.question_key],u=data?.usage;
    if(!data||Object.keys(data).some(k=>!['model','answers','usage'].includes(k))||data.model!==config.model||!a||Object.keys(a).some(k=>!['type','noul'].includes(k))||a.type!=='noul'||typeof a.noul!=='number'||!Number.isFinite(a.noul)||a.noul<0||a.noul>1||Object.keys(data.answers).length!==1||!u||Object.keys(u).some(k=>!['input_tokens','output_tokens'].includes(k))||!Number.isSafeInteger(u.input_tokens)||u.input_tokens<0||!Number.isSafeInteger(u.output_tokens)||u.output_tokens<0)return result('JUDGE_INVALID');
    const cost=u.input_tokens*config.pricing.input_usd_per_million_tokens/1000000;
    if(cost>reservation){budget.settle(reservation,cost);booked=false;return result('JUDGE_INVALID',{usage:u,cost});}
    budget.settle(reservation,cost);booked=false;
    return result(a.noul<=config.thresholds.no_max_inclusive?null:a.noul>=config.thresholds.yes_min_inclusive?'JUDGE_RISK':'JUDGE_LOW_CONFIDENCE',{usage:u,cost});
   }catch{return result('JUDGE_UNAVAILABLE');}
   finally{clearTimeout(timer);if(booked)budget.settle(reservation,reservation);}
  },
  consume(receipt,snapshot){const t=trusted.get(receipt);if(!t||consumed.has(receipt)||t.digest!==hash(snapshot)||receipt.digest!==t.digest||receipt.invocation!==t.invocation||clock()-receipt.at>60000||clock()<receipt.at)return false;consumed.add(receipt);return true;}
 };
}
module.exports={createJudge,createBudget,dispatch};
