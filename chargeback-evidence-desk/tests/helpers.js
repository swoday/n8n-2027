'use strict';
const {createJudge,createBudget}=require('../lib/jev'),{run}=require('../lib/engine');
const env=()=>({CHARGEBACK_INTAKE_ENABLED:'true',CHARGEBACK_JUDGE_ENABLED:'true',CHARGEBACK_PACKET_PERSISTENCE_ENABLED:'true',CHARGEBACK_SEND_ENABLED:'false'});
const clean=()=>structuredClone(require('../demo/input.json'));
function register(){return structuredClone(require('../demo/register.json'));}
const response=(p=0.02)=>({status:200,json:async()=>({model:'jev-1.14.0',answers:{customer_risk:{type:'noul',noul:p}},usage:{input_tokens:100,output_tokens:5}})});
function judge(transport=async()=>response(),opts={}){return createJudge({transport,key:'synthetic-key',mode:'simulated',enabled:()=>true,budget:createBudget(),...opts});}
async function execute(v=clean(),extra={}){return run(v,{now:'2026-12-21T12:00:00Z',register:register(v),env:env(),judge:judge(),allowSimulated:true,persist:async()=>true,...extra});}
module.exports={env,clean,register,response,judge,execute};
