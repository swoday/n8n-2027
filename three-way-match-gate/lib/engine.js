'use strict';
const N=require('./normalise'),S=require('./schema'),C=require('./checks'),R=require('./router'),A=require('./audit'),{sha256}=require('./sha256'),{render}=require('./card');
const valid=A.decisionValid;
function finish(reasons,ref){const d={ref:N.token(ref)||'UNATTRIBUTED',...R.accumulate(reasons)};d.card=render(d);return d;}
function failure(reason,old,ref){return finish([...(valid(old)?old.reasons:[]),reason],N.token(ref)||N.get(old,'ref'));}
function digest(value){try{return sha256(A.canonical(value));}catch{return sha256('UNREADABLE');}}
function sourceValid(value){return typeof value==='string'&&value.length===64&&/^[a-f0-9]{64}$/.test(value);}
function receipt(d,input,options={}){if(!sourceValid(options.sourceDigest))return null;return A.append({ref:d.ref,inputDigest:digest(input),configDigest:digest(options.config),sourceDigest:options.sourceDigest,switch:options.gateEnabled===true,status:d.status,reasons:d.reasons},options.previousHash);}
function decide(input,options={}){let d;try{const inspection=S.inspect(input),checks=C.evaluate(input,options.config,inspection.validity),reasons=[...inspection.reasons,...checks.reasons];if(inspection.validity.object&&options.gateEnabled!==true)reasons.push('KILL_SWITCH');if(inspection.validity.object&&!sourceValid(options.sourceDigest))reasons.push('AUDIT_FAILED');d=finish(reasons,options.ref);if(options.harnessFault==='ENGINE_THROW')throw Error('synthetic engine failure');if(typeof options.engineHook==='function')options.engineHook();}catch{d=failure('ENGINE_ERROR',d,options.ref);}return d;}
function run(input,options={}){let d=decide(input,options);try{d.audit=receipt(d,input,options);if(!d.audit)throw Error('source digest required');const persist=options.harnessFault==='AUDIT_FAIL'?()=>{throw Error('synthetic audit failure');}:options.persist;if(persist&&persist(d.audit)!==true)throw Error('audit');}catch{d=failure('AUDIT_FAILED',d,options.ref);try{d.audit=receipt(d,input,options);}catch{d.audit=null;}}return d;}
function output(candidate,trustedInput,options={}){const expected=decide(trustedInput,options);let d=expected;
 const shape=N.object(candidate)&&Object.keys(candidate).sort().join(',')==='audit,card,reasons,ref,status'&&valid(candidate)&&N.token(candidate.ref)&&typeof candidate.card==='string';
 const allowed=new Set(expected.reasons);for(const reason of ['AUDIT_FAILED','OUTPUT_INVALID','ENGINE_ERROR'])if(valid(candidate)&&candidate.reasons.includes(reason))allowed.add(reason);
 const normal=finish([...allowed],options.ref);
 const consistent=shape&&candidate.ref===normal.ref&&candidate.status===normal.status&&JSON.stringify(candidate.reasons)===JSON.stringify(normal.reasons)&&candidate.card===render(candidate);
 if(!consistent)d=failure('OUTPUT_INVALID',normal,options.ref);else d=normal;
 if(!sourceValid(options.sourceDigest)){d=failure('AUDIT_FAILED',d,options.ref);d.audit=null;return d;}
 const a=N.get(candidate,'audit'),expectedReceipt=receipt(d,trustedInput,options);
 // A raw request has no result to authenticate. A result without its receipt fails audit.
 if(shape){if(!A.verify(a)||['ref','inputDigest','configDigest','sourceDigest','switch','status'].some(k=>a[k]!==expectedReceipt[k])||JSON.stringify(a.reasons)!==JSON.stringify(d.reasons))d=failure('AUDIT_FAILED',d,options.ref);}
 else if(valid(candidate)||N.own(candidate,'audit'))d=failure('AUDIT_FAILED',d,options.ref);
 const finalReceipt=receipt(d,trustedInput,options);d.audit=A.verify(a)&&['ref','inputDigest','configDigest','sourceDigest','switch','status'].every(k=>a[k]===finalReceipt[k])&&JSON.stringify(a.reasons)===JSON.stringify(d.reasons)?a:finalReceipt;return d;
}
module.exports={run,output,decide,finish,failure,valid,receipt,digest};
