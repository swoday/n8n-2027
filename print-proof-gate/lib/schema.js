'use strict';
const N=require('./normalise'),contract=require('../SCHEMA.json');
const reserved=new Set(['status','reasons','expected','approval','release','gateEnabled','GATE_ENABLED','gate_enabled','enabled','runtime','harness_fault','harnessFault']);
function parse(rawJSON){
 try{if(typeof rawJSON!=='string')return {value:N.bounded(rawJSON),findings:[]};
 if(rawJSON.length>2097152)throw Error('limit');
 // JSON.parse establishes grammar; the token pass detects decoded duplicate keys
 // and invalidates schema integer operands before rounded values can be compared.
 const value=JSON.parse(rawJSON),stack=[];
 const resolve=s=>s&&s.$ref?N.get(contract.$defs,s.$ref.split('/').pop()):s;
 const next=()=>{if(!stack.length)return {schema:contract,value};const top=stack[stack.length-1],key=top.object?top.property:top.index++;return {schema:resolve(top.object?N.get(N.get(top.schema,'properties'),key):N.get(top.schema,'items')),value:N.get(top.value,String(key)),parent:top.value,key};};
 for(const t of rawJSON.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g)||[]){
  if(t==='{'||t==='['){const entry=next();stack.push({...entry,object:t==='{',keys:new Set(),key:t==='{',index:0});if(stack.length>32)throw Error('limit');}
  else if(t==='}'||t===']')stack.pop();else if(t===','){if(stack.length)stack[stack.length-1].key=stack[stack.length-1].object;}
  else if(t===':'){if(stack.length)stack[stack.length-1].key=false;}
  else if(t[0]==='"'&&stack.length&&stack[stack.length-1].object&&stack[stack.length-1].key){const top=stack[stack.length-1],key=JSON.parse(t);if(top.keys.has(key))return {value:null,findings:['DUPLICATE_KEY']};top.keys.add(key);top.property=key;top.key=false;}
  else{const entry=next(),number=t[0]==='-'||t[0]>='0'&&t[0]<='9';if(number&&N.get(entry.schema,'type')==='integer'&&(t.includes('.')||t.includes('e')||t.includes('E')))entry.parent[entry.key]=null;}
 }
 return {value:N.bounded(value),findings:[]};
 }catch{return {value:null,findings:['JSON_INVALID']};}
}
function validate(value){
 if(!N.object(value))return {value,findings:['INPUT_INVALID'],feeds:{}};
 const findings=new Set(),feeds={};
 function held(v,d=0){if(d>32){findings.add('FIELD_INVALID');return;}if(typeof v==='string'){if(!N.blank(v))findings.add('HELD_TEXT');}else if(v&&typeof v==='object')for(const k of Object.keys(v))held(N.get(v,k),d+1);}
 function walk(v,s,path='',d=0){if(d>32){findings.add('FIELD_INVALID');return;}if(s.$ref)s=N.get(contract.$defs,s.$ref.split('/').pop());if(!s)return;
  if(s.type==='object'&&N.object(v)){for(const k of Object.keys(v)){if(path==='files[]'&&k==='name')continue;if(!N.own(s.properties||{},k)){findings.add(path===''&&reserved.has(k)?'SUBMITTED_DECISION':'UNKNOWN_KEY');held(N.get(v,k));}else walk(N.get(v,k),N.get(s.properties,k),path?path+'.'+k:k,d+1);}}
  else if(s.type==='array'&&Array.isArray(v)&&v.length<=500){v.forEach(x=>walk(x,s.items,path+'[]',d+1));}
 }
 walk(value,contract);
 for(const f of ['jobs','files','approvals','releases','staff']){
  if(!N.own(value,f)){findings.add('FEED_MISSING');feeds[f]=null;continue;}
  const v=N.get(value,f);if(!Array.isArray(v)||v.length>500||f==='jobs'&&v.length===0){findings.add('FEED_INVALID');feeds[f]=null;continue;}
  feeds[f]=[];for(let i=0;i<v.length;i++){const row=N.get(v,String(i));if(row===null||row===undefined)findings.add('RECORD_MISSING');else if(!N.object(row))findings.add('RECORD_INVALID');else feeds[f].push(row);}
 }
 if(!N.own(value,'laterEventsManifest'))findings.add('FEED_MISSING');else if(!N.object(value.laterEventsManifest))findings.add('FEED_INVALID');
 if(!N.object(N.get(value,'properties')))findings.add('FIELD_INVALID');
 return {value,feeds,findings:[...findings].sort()};
}
module.exports={parse,validate,reserved};
