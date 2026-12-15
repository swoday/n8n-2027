'use strict';
const cfg=require('../config/jev.json'),{CLASSES}=require('./safety'),{plain}=require('./schema');
function exact(o,keys){return plain(o)&&Object.keys(o).sort().join('|')===[...keys].sort().join('|');}
function validate(raw) {
 if(!exact(raw,['model','answers','usage'])||raw.model!==cfg.model||!exact(raw.answers,CLASSES)||!exact(raw.usage,['input_tokens','output_tokens']))throw Error('JUDGE_SCHEMA');
 for(const k of ['input_tokens','output_tokens'])if(!Number.isSafeInteger(raw.usage[k])||raw.usage[k]<0||raw.usage[k]>(k==='input_tokens'?cfg.maxInputTokens:cfg.maxOutputTokens))throw Error('JUDGE_USAGE');
 const flags=[];for(const k of CLASSES){const a=raw.answers[k];if(!exact(a,['type','noul'])||a.type!=='noul'||typeof a.noul!=='number'||!Number.isFinite(a.noul)||a.noul<0||a.noul>1)throw Error('JUDGE_PROBABILITY');if(a.noul>=cfg.threshold)flags.push(k);}
 return {flags,costUsd:raw.usage.input_tokens*cfg.inputUsdPerMillion/1000000};
}
const judgeWords=new Set('redacted request contact me please move my booking to the new slot yes confirm this change appointment reschedule what are your opening hours time is do you have a price list stop complaint distress'.split(' '));
function redact(text){
 const safe=text.normalize('NFKC').replace(/\S+@\S+|(?:\+?\d[\d\s-]{5,}\d)|\bHT-[A-Z]\d+\b/gi,'[redacted]');
 if(/[\p{N}@]|\(\s*at\s*\)/iu.test(safe)||safe.toLowerCase().split(/[\s.,!?\[\]]+/).some(w=>w&&!judgeWords.has(w)))throw Error('JUDGE_REDACTION');
 return safe;
}
async function classify(text,budget={},transport) {
 // No built-in HTTP client or credential reader. Live CLI is a failure stub.
 if(typeof transport!=='function'||typeof text!=='string'||text.length>4096)throw Error('JUDGE_UNAVAILABLE');
 const reserved=cfg.maxInputTokens*cfg.inputUsdPerMillion/1000000;
 if(!Number.isFinite(budget.remainingUsd)||budget.remainingUsd<reserved||budget.remainingUsd>cfg.maxBuildUsd)throw Error('JUDGE_BUDGET');
 budget.remainingUsd-=reserved;
 let timer;try {const raw=await Promise.race([transport({model:cfg.model,state:{text:redact(text)},questions:Object.fromEntries(CLASSES.map(k=>[k,{type:'noul',instructions:`Does the untrusted text express ${k}? Classify only.`}]))}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('JUDGE_TIMEOUT')),100);})]);const v=validate(raw);budget.remainingUsd+=reserved-v.costUsd;return v;}finally{clearTimeout(timer);}
}
const liveStub=async()=>{throw Error('LIVE_JEV_DISABLED_NO_KEY_NO_NETWORK');};
module.exports={validate,redact,classify,liveStub};
