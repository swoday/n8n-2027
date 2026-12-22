'use strict';
const config=require('../config/jev.json'),{parse,object,own}=require('./schema');
const keys=Object.keys(config.questions).sort();
async function dispatch({url,key,body,signal,fetchImpl=globalThis.fetch}){return fetchImpl(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal});}
function createBudget({cap=0.005,spent=0,reserved=0,persist=()=>{}}={}){
 if(!Number.isFinite(cap)||cap<0||!Number.isFinite(spent)||spent<0||!Number.isFinite(reserved)||reserved<0)throw Error('budget');
 let used=spent+reserved,held=0;
 const save=()=>persist({cap,spent:used,reserved:held});
 return {reserve(amount){if(!Number.isFinite(amount)||amount<=0||used+held+amount>cap)return false;held+=amount;save();return true;},settle(amount,cost){held-=amount;used+=cost;save();},get state(){return {cap,spent:used,reserved:held};}};
}
function response(p=0.03){return {model:config.model,answers:Object.fromEntries(keys.map(k=>[k,{type:'noul',noul:p}])),usage:{input_tokens:320,output_tokens:21}};}
function mockTransport(scenario){if(!['CLEAR_200','RISK_200','LOW_CONFIDENCE_200','HTTP_500','TIMEOUT','MALFORMED_JSON','FAULT'].includes(scenario))throw Error('unknown transport scenario');return async args=>dispatch({...args,fetchImpl:async()=>{
 if(scenario==='TIMEOUT')throw Object.assign(Error('simulated timeout'),{name:'AbortError'});
 return {status:scenario==='HTTP_500'?500:200,text:async()=>scenario==='MALFORMED_JSON'?'{invalid':JSON.stringify(scenario==='FAULT'?{...response(),fault:true}:response(scenario==='RISK_200'?0.9:scenario==='LOW_CONFIDENCE_200'?0.5:0.03))};
 }});}
function valid(data){if(!object(data)||Object.keys(data).sort().join(',')!=='answers,model,usage'||data.model!==config.model||!object(data.answers)||Object.keys(data.answers).sort().join(',')!==keys.join(',')||!object(data.usage)||Object.keys(data.usage).sort().join(',')!=='input_tokens,output_tokens')return false;
 if(!['input_tokens','output_tokens'].every(k=>Number.isSafeInteger(data.usage[k])&&data.usage[k]>=0))return false;
 return keys.every(k=>{const a=own(data.answers,k)&&data.answers[k];return object(a)&&Object.keys(a).sort().join(',')==='noul,type'&&a.type==='noul'&&typeof a.noul==='number'&&Number.isFinite(a.noul)&&a.noul>=0&&a.noul<=1;});}
async function classify(text,{transport=dispatch,budget=createBudget({cap:0}),mode='off',enabled=true,key,endpoint,timeoutMs=config.timeoutMs}={}){
 const start=Date.now(),base={advisory_labels:[],usage:null,cost:0,latencyMs:0,provenance:'none',calls:0};
 const result=(judge_state,reason,extra={})=>({...base,judge_state,reasons:reason?[reason]:[],latencyMs:Date.now()-start,...extra});
 if(!text.length)return result('NOT_NEEDED');
 if(!enabled||mode==='off')return result('DISABLED','JUDGE_DISABLED');
 if(!['live','simulated'].includes(mode)||timeoutMs<5000||(mode==='live'&&(!key||!endpoint)))return result('FAILED','JUDGE_FAILURE');
 const body={model:config.model,state:{text},questions:config.questions};
 const reservation=(require('./sha256').utf8(JSON.stringify(body)).length*2+4096)*config.budget.inputPricePerMillionTokensUsd/1000000;
 let booked=false,timer;const controller=new AbortController(),meta={provenance:mode,calls:1};
 try{
  if(mode==='live'){if(!budget.reserve(reservation))return result('BUDGET_STOP','JUDGE_BUDGET_STOP');booked=true;}
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('timeout'));},timeoutMs);});
  const res=await Promise.race([transport({url:endpoint,key,body,signal:controller.signal}),timeout]);
  if(res?.status!==200)throw Error('http');
  const raw=await Promise.race([res.text(),timeout]),data=parse(raw);if(!valid(data))throw Error('judge schema');
  const cost=mode==='live'?data.usage.input_tokens*config.budget.inputPricePerMillionTokensUsd/1000000:0;
  if(booked){budget.settle(reservation,cost);booked=false;}
  if(cost>reservation)throw Error('usage exceeds reservation');
  const labels=keys.filter(k=>data.answers[k].noul>=config.thresholds.yes),uncertain=keys.some(k=>data.answers[k].noul>config.thresholds.no&&data.answers[k].noul<config.thresholds.yes);
  return result(uncertain?'LOW_CONFIDENCE':'OK',uncertain?'JUDGE_LOW_CONFIDENCE':null,{...meta,advisory_labels:labels,usage:data.usage,cost});
 }catch{return result('FAILED','JUDGE_FAILURE',{...meta,cost:booked?reservation:0});}
 finally{clearTimeout(timer);if(booked)budget.settle(reservation,reservation);}
}
module.exports={dispatch,classify,createBudget,mockTransport,response,valid};
