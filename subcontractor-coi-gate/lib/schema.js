'use strict';
const submission=require('../config/submission-schema.json');
// Small dependency-free validator for the exact JSON Schema subset in local contracts.
function errors(value,schema,root=schema,path='$'){
 if(schema.$ref){const target=schema.$ref.split('/').slice(1).reduce((o,k)=>o?.[k],root);return target?errors(value,target,root,path):[path+':ref'];}
 if(schema.oneOf){return schema.oneOf.filter(s=>errors(value,s,root,path).length===0).length===1?[]:[path+':oneOf'];}
 const out=[],type=Array.isArray(value)?'array':value===null?'null':typeof value;
 if(schema.type){const types=Array.isArray(schema.type)?schema.type:[schema.type];if(!types.some(t=>t===type||(t==='integer'&&Number.isSafeInteger(value))))return [path+':type'];}
 if(Object.hasOwn(schema,'const')&&value!==schema.const)out.push(path+':const');
 if(schema.enum&&!schema.enum.includes(value))out.push(path+':enum');
 if(type==='number'&&(!Number.isFinite(value)||(schema.minimum!==undefined&&value<schema.minimum)))out.push(path+':number');
 if(type==='string'&&((schema.minLength&&value.length<schema.minLength)||(schema.pattern&&!new RegExp(schema.pattern).test(value))))out.push(path+':string');
 if(type==='array'){
  if(schema.minItems&&value.length<schema.minItems)out.push(path+':minItems');
  if(schema.uniqueItems&&new Set(value.map(v=>JSON.stringify(v))).size!==value.length)out.push(path+':unique');
  if(schema.items)value.forEach((v,i)=>out.push(...errors(v,schema.items,root,path+'['+i+']')));
 }
 if(type==='object'){
  for(const k of schema.required||[])if(!Object.hasOwn(value,k))out.push(path+'.'+k+':required');
  for(const k of Object.keys(value)){if(schema.properties?.[k])out.push(...errors(value[k],schema.properties[k],root,path+'.'+k));else if(schema.additionalProperties===false)out.push(path+'.'+k+':extra');}
 }
 return out;
}
function validateSubmission(raw){
 try{const value=JSON.parse(JSON.stringify(raw));return {value,issues:errors(value,submission)};}catch{return {value:{},issues:['$:unserializable']};}
}
function read(e,type='string'){return e&&e.state==='readable'&&typeof e.value===type&&(type!=='number'||Number.isFinite(e.value))&&typeof e.source_ref==='string'&&e.source_ref.trim()?e.value:undefined;}
module.exports={errors,validateSubmission,read};
