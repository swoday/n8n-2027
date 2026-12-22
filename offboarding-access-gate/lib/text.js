'use strict';
const {resolve,defs,own}=require('./schema');
const isBlank=v=>v===null||(typeof v==='string'&&v.normalize('NFKC').replace(/[\u180e\u200b-\u200d\u2060\ufeff]/gu,'').trim()==='');
function collectText(raw){const out=[],seen=new WeakSet();function walk(v,s,path){s=resolve(s);if(s?.oneOf)s=resolve(s.oneOf.find(b=>resolve(b)?.type!=='null'));
 if(typeof v==='string'){const typed=s&&(s.enum||s.pattern);if(!typed&&!isBlank(v))out.push({path:path.join('.'),text:v});return;}
 if(v===null||typeof v!=='object'||seen.has(v))return;seen.add(v);
 if(Array.isArray(v))v.forEach((x,i)=>walk(x,s?.items,[...path,i]));else for(const k of Object.keys(v))walk(v[k],own(s?.properties,k)?s.properties[k]:null,[...path,k]);
 }walk(raw,defs.input,[]);return out;}
module.exports={collectText,isBlank};
