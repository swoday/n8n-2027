'use strict';
const policy=require('../config/policy.json'),channels=require('./channels');
const keys=['ref','channel','documentType','text','productHints','packVersion'];
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function validateEnvelope(raw){
 const errors=[];
 if(!object(raw))return {ok:false,errors:['malformed_envelope']};
 if(Object.keys(raw).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(raw,k)))errors.push('envelope_keys');
 if(typeof raw.ref!=='string'||!/^[-a-zA-Z0-9_]{1,100}$/.test(raw.ref))errors.push('invalid_ref');
 if(!channels.resolve(raw.channel))errors.push('unknown_channel');
 if(!policy.documentTypes.includes(raw.documentType))errors.push('unknown_document_type');
 if(typeof raw.text!=='string'||!raw.text.trim()||raw.text.length>policy.maxText)errors.push('invalid_text');
 if(!Array.isArray(raw.productHints)||raw.productHints.length>policy.maxHints||raw.productHints.some(x=>typeof x!=='string')||new Set(raw.productHints).size!==raw.productHints.length)errors.push('invalid_hints');
 if(raw.packVersion!==policy.packVersion)errors.push('unknown_version');
 return {ok:errors.length===0,errors};
}
module.exports={validateEnvelope,object};

