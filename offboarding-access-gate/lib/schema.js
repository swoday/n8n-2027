'use strict';
const contract=require('../config/schema.json'),defs=contract.$defs;
const own=(o,k)=>o!==null&&typeof o==='object'&&Object.hasOwn(o,k);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const trim=v=>typeof v==='string'?v.trim():v;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(v);
function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v))return NaN;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v?n:NaN;}
function resolve(s){return s?.$ref?defs[s.$ref.split('/').pop()]:s;}
function inspect(v,s,path=[],errors=[]){
 s=resolve(s);if(!s)return errors;
 if(s.oneOf){const type=v===null?'null':Array.isArray(v)?'array':typeof v,branches=s.oneOf.map(b=>({errors:inspect(v,b,path,[]),matches:[resolve(b)?.type].flat().includes(type)}));if(!branches.some(b=>!b.errors.length))errors.push(...branches.sort((a,b)=>Number(b.matches)-Number(a.matches)||a.errors.length-b.errors.length)[0].errors);return errors;}
 const type=v===null?'null':Array.isArray(v)?'array':typeof v,types=Array.isArray(s.type)?s.type:[s.type];
 if(s.type&&!types.includes(type)){errors.push({path,kind:'type'});return errors;}
 if(s.enum&&!s.enum.includes(trim(v)))errors.push({path,kind:'enum'});
 if(type==='string'&&((s.pattern&&!new RegExp(s.pattern).test(v))||(s.minLength&&v.length<s.minLength)))errors.push({path,kind:'string'});
 if(type==='string'&&s.pattern===defs.rfc3339UtcMs.pattern&&!Number.isFinite(date(v)))errors.push({path,kind:'date'});
 if(type==='array'){v.forEach((x,i)=>inspect(x,s.items,[...path,i],errors));if(s.uniqueItems&&new Set(v.map(x=>JSON.stringify(x))).size!==v.length)errors.push({path,kind:'duplicate'});}
 if(type==='object'){
  for(const k of s.required||[])if(!own(v,k))errors.push({path:[...path,k],kind:'missing'});
  for(const k of Object.keys(v)){if(own(s.properties,k))inspect(v[k],s.properties[k],[...path,k],errors);else if(s.additionalProperties===false)errors.push({path:[...path,k],kind:'unknown'});}
 }
 return errors;
}
function parse(raw){
 if(typeof raw!=='string')return raw;
 let i=0;const ws=()=>{while(/[\x20\t\r\n]/.test(raw[i]||'!'))i++;};
 function str(){const start=i++;while(i<raw.length){const c=raw[i++];if(c==='"')return JSON.parse(raw.slice(start,i));if(c==='\\')i++;}throw Error('json');}
 function value(){ws();const c=raw[i];if(c==='"')return str();if(c==='{'){i++;const o=Object.create(null);ws();if(raw[i]==='}'){i++;return o;}while(true){ws();if(raw[i]!=='"')throw Error('json');const k=str();if(own(o,k))throw Error('duplicate JSON key');ws();if(raw[i++]!==':')throw Error('json');o[k]=value();ws();const sep=raw[i++];if(sep==='}')return o;if(sep!==',')throw Error('json');}}if(c==='['){i++;const a=[];ws();if(raw[i]===']'){i++;return a;}while(true){a.push(value());ws();const sep=raw[i++];if(sep===']')return a;if(sep!==',')throw Error('json');}}const match=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(raw.slice(i));if(!match)throw Error('json');i+=match[0].length;return JSON.parse(match[0]);}
 const v=value();ws();if(i!==raw.length)throw Error('json');return v;
}
function validate(input){return {value:input,errors:inspect(input,defs.input)};}
function validateLabels(labels){return inspect(labels,defs.labelsFile);}
module.exports={validate,validateLabels,inspect,parse,resolve,defs,own,object,trim,id,date};
