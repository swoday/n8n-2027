'use strict';
const contract=require('../config/schema.json');
const defs=contract.$defs;
function inspect(value,schema,path='',errors=[]){
 if(schema.$ref)return inspect(value,defs[schema.$ref.split('/').pop()],path,errors);
 const types=Array.isArray(schema.type)?schema.type:[schema.type];
 const type=value===null?'null':Array.isArray(value)?'array':typeof value;
 if(schema.type&&!types.includes(type)&&!(types.includes('integer')&&Number.isSafeInteger(value))){errors.push(path+':type');return errors;}
 if(schema.enum&&!schema.enum.includes(value))errors.push(path+':enum');
 if(Object.hasOwn(schema,'const')&&value!==schema.const)errors.push(path+':const');
 if(typeof value==='string'&&((schema.minLength&&value.length<schema.minLength)||(schema.maxLength&&value.length>schema.maxLength)||(schema.pattern&&!new RegExp(schema.pattern).test(value))))errors.push(path+':string');
 if(typeof value==='number'&&schema.minimum!==undefined&&value<schema.minimum)errors.push(path+':minimum');
 if(Array.isArray(value)){if(schema.maxItems&&value.length>schema.maxItems)errors.push(path+':length');value.forEach((v,i)=>schema.items&&inspect(v,schema.items,path+'.'+i,errors));}
 if(type==='object'){
  for(const k of schema.required||[])if(!Object.hasOwn(value,k))errors.push(path+'.'+k+':missing');
  for(const [k,v]of Object.entries(value)){const s=schema.properties&&Object.hasOwn(schema.properties,k)?schema.properties[k]:undefined;if(s)inspect(v,s,path+'.'+k,errors);else if(schema.additionalProperties===false)errors.push(path+'.'+k+':unknown');else if(typeof schema.additionalProperties==='object')inspect(v,schema.additionalProperties,path+'.'+k,errors);}
 }
 return errors;
}
function validate(raw){const value=raw&&typeof raw==='object'&&!Array.isArray(raw)?JSON.parse(JSON.stringify(raw)):{};delete value.customer_admitted_receipt;const s={...defs.RawIntakeDisputeInput,additionalProperties:false};return {value,errors:inspect(value,s)};}
function validDecision(d){return !!d&&defs.Status.enum.includes(d.status)&&Array.isArray(d.reasons)&&d.reasons.length>0&&d.reasons.every(x=>defs.ReasonToken.enum.includes(x))&&JSON.stringify(d.reasons)===JSON.stringify([...new Set(d.reasons)].sort())&&(d.status==='READY'?JSON.stringify(d.reasons)==='["READY_CHECKS_MET"]':!d.reasons.includes('READY_CHECKS_MET'));}
module.exports={validate,inspect,defs,validDecision};
