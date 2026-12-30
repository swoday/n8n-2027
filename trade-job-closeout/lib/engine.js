'use strict';
const N=require('./normalise'),S=require('./schema'),C=require('./checks'),R=require('./router'),A=require('./audit'),card=require('./card'),channels=require('./channels');
const resultFields=['status','reasons','channel','trustedNow','killSwitch','inputDigest','configDigest','sourceDigest','proposal','receipt'];
const codes=new Set(Object.keys(S.defaultConfig.reasons.reasons));
const inaccessible=Symbol('inaccessible');
function decoded(input){if(typeof input==='string'){try{return N.parse(input);}catch(e){return N.get(e,'code')==='LIMIT_EXCEEDED'?inaccessible:null;}}return input;}
function bindings(input,options){const parsed=decoded(input),clock=N.get(options,'trustedNow'),source=N.get(options,'sourceDigest');return {channel:channels.list().includes(N.get(parsed,'channel'))?parsed.channel:null,trustedNow:N.timestamp(clock)!==null?clock:null,killSwitch:N.get(options,'killSwitch')!==false,inputDigest:A.digest(input),configDigest:A.digest(N.get(options,'config')),sourceDigest:A.hashValid(source)?source:A.digest({version:'CLOSEOUT_V1',config:S.pinnedConfigDigest})};}
function create(reasons,input,options={}){const result={...R.route(reasons),...bindings(input,options),proposal:null,receipt:null};result.proposal=card.render(result);return result;}
const safeReasons=v=>Array.isArray(v)?v.filter(x=>codes.has(x)):[];
function evaluate(input,options={}){
 const parsed=decoded(input);if(parsed===inaccessible){const reasons=['LIMIT_EXCEEDED'];if(!S.configValid(N.get(options,'config'))||N.timestamp(N.get(options,'trustedNow'))===null)reasons.push('CONFIG_INVALID');if(N.get(options,'killSwitch')!==false)reasons.push('KILL_SWITCH');return create(reasons,input,options);}if(!N.object(parsed))return create(['INPUT_INVALID'],input,options);
 let reasons=typeof input==='string'&&N.utf8Length(input)>1048576?['LIMIT_EXCEEDED']:[];
 try{const checked=S.validate(parsed,N.get(options,'config'));reasons.push(...checked.reasons);if(N.timestamp(N.get(options,'trustedNow'))===null)reasons.push('CONFIG_INVALID');if(N.get(options,'killSwitch')!==false)reasons.push('KILL_SWITCH');reasons.push(...C.run(checked.facts,options));if(N.get(options,'harnessFault')==='ENGINE_THROW')throw Error('engine');}
 catch{reasons.push('ENGINE_ERROR');}
 return create(reasons,input,options);
}
function ref(options){return N.id(N.get(options,'ref'))?options.ref:'BATCH';}
function receipt(result,options={}){const event={ref:ref(options)};for(const k of ['trustedNow','channel','killSwitch','status','reasons','inputDigest','configDigest','sourceDigest'])event[k]=result[k];return A.append(event,N.get(options,'previousHash')||A.genesis);}
function attach(candidate,input,options={}){
 let result=valid(candidate)?candidate:create([...safeReasons(N.get(candidate,'reasons')),'OUTPUT_INVALID'],input,options);
 try{if(N.get(options,'harnessFault')==='AUDIT_FAIL')throw Error('audit');result={...result,receipt:receipt(result,options)};}
 catch{result=create([...result.reasons,'AUDIT_FAILED'],input,options);}
 return result;
}
function valid(v){try{return A.exact(v,resultFields)&&A.decisionValid(v)&&channels.list().concat([null]).includes(v.channel)&&(v.trustedNow===null||N.timestamp(v.trustedNow)!==null)&&typeof v.killSwitch==='boolean'&&['inputDigest','configDigest','sourceDigest'].every(k=>A.hashValid(v[k]))&&A.canonical(v.proposal)===A.canonical(card.render(v))&&(v.receipt===null||N.object(v.receipt));}catch{return false;}}
function output(candidate,input,options={}){
 const expected=evaluate(input,options),reasons=[...expected.reasons,...safeReasons(N.get(candidate,'reasons'))];let invalid=!valid(candidate);
 if(!invalid){for(const k of ['channel','trustedNow','killSwitch','inputDigest','configDigest','sourceDigest'])if(candidate[k]!==expected[k])invalid=true;const allowed=new Set([...expected.reasons,'AUDIT_FAILED','OUTPUT_INVALID','ENGINE_ERROR']);if(expected.reasons.some(r=>!candidate.reasons.includes(r))||candidate.reasons.some(r=>!allowed.has(r)))invalid=true;}
 if(invalid)reasons.push('OUTPUT_INVALID');
 const proof=N.get(candidate,'receipt');
 if(!A.verify(proof))reasons.push('AUDIT_FAILED');
 else {if(proof.ref!==ref(options))reasons.push('AUDIT_FAILED');for(const k of ['status','reasons','trustedNow','channel','killSwitch','inputDigest','configDigest','sourceDigest'])if(A.canonical(N.get(candidate,k))!==A.canonical(proof[k]))reasons.push('AUDIT_FAILED');}
 // A malformed or unreceipted decision is rebuilt as a redacted visible hold.
 const result=create(reasons,input,options);
 if(valid(candidate)&&A.verify(proof)&&!invalid&&result.status===candidate.status&&A.canonical(result.reasons)===A.canonical(candidate.reasons))return candidate;
 return result;
}
function failure(code,input,options={},existing=[]){return create([...safeReasons(existing),...evaluate(input,options).reasons,code],input,options);}
function run(input,options={}){let d=evaluate(input,options);d=attach(d,input,options);if(N.get(options,'harnessFault')==='OUTPUT_TAMPER'){d={...d,proposal:{}};}return output(d,input,options);}
module.exports={run,output,evaluate,valid,attach,receipt,failure,bindings};
