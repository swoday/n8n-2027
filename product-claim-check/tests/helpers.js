'use strict';
const {createMemory}=require('../lib/adapters');
const {createJudge}=require('../lib/jev');
const cfg=require('../config/jev.json');
const products=require('../fixtures/products.json'),links=require('../fixtures/links.json');
function input(p={}){return {ref:'test-run',channel:'draft_upload',documentType:'product_page',text:'It has a unit weight of 31.4 kg.',productHints:['rgs-trolley-jack-25t'],packVersion:products.packVersion,...p};}
function response(p={}){return {model:cfg.model,answers:Object.fromEntries(cfg.questions.map(k=>[k,{type:'noul',noul:0.01}])),usage:{input_tokens:320,output_tokens:21},...p};}
function setup(p={}){const env={SOURCECHECK_PAUSED:'false',SOURCECHECK_JUDGE_ENABLED:'true'};return {store:createMemory({products,links}),server:{env,judge:createJudge({transport:async()=>response(),simulated:true}),...p}};}
module.exports={input,response,setup,products,links};

