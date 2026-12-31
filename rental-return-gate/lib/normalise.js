'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const trim=v=>v.replace(/^[\t\n\v\f\r ]+|[\t\n\v\f\r ]+$/g,'');
const id=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(trim(v));
const staffKey=v=>id(v)?trim(v).toLowerCase():null;
const integer=(v,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=9007199254740991;
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g,'').trim()==='';
function utf8Length(value){let n=0;for(const ch of value){const c=ch.codePointAt(0);n+=c<128?1:c<2048?2:c<65536?3:4;}return n;}
function bounded(v){let nodes=0;const seen=new Set();function visit(x,d){if(d>32||++nodes>100000)throw Error('limit');if(x&&typeof x==='object'){if(seen.has(x))throw Error('cycle');seen.add(x);for(const k of Object.keys(x))visit(x[k],d+1);seen.delete(x);}}visit(v,0);return v;}
function decimal(token){let [mantissa,exponent='0']=token.toLowerCase().split('e');const negative=mantissa[0]==='-';if(negative)mantissa=mantissa.slice(1);const [whole,fraction='']=mantissa.split('.'),digits=whole+fraction;let first=0,last=digits.length;while(first<last&&digits[first]==='0')first++;if(first===last)return '0';while(digits[last-1]==='0')last--;return (negative?'-':'')+digits.slice(first,last)+'e'+(Number(exponent)-fraction.length+digits.length-last);}
function parse(text){
 if(typeof text!=='string')return bounded(text);
 if(text.length>262144||utf8Length(text)>262144)throw Error('size');let i=0;const lossy=[];
 const space=()=>{while(i<text.length&&/[\t\n\r ]/.test(text[i]))i++;};
 function string(){const start=i++;for(;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){i++;return JSON.parse(text.slice(start,i));}}throw Error('string');}
 function value(depth,path=[]){if(depth>32)throw Error('depth');space();
  if(text[i]==='{'){i++;space();const keys=new Set();if(text[i]==='}'){i++;return;}while(i<text.length){space();if(text[i]!=='"')throw Error('key');const k=string();if(keys.has(k))throw Error('duplicate');keys.add(k);space();if(text[i++]!==':')throw Error('colon');value(depth+1,[...path,k]);space();if(text[i]==='}'){i++;return;}if(text[i++]!==',')throw Error('comma');}throw Error('object');}
  if(text[i]==='['){i++;space();let index=0;if(text[i]===']'){i++;return;}while(i<text.length){value(depth+1,[...path,String(index++)]);space();if(text[i]===']'){i++;return;}if(text[i++]!==',')throw Error('comma');}throw Error('array');}
  if(text[i]==='"'){string();return;}const start=i;while(i<text.length&&!/[\s,}\]]/.test(text[i]))i++;if(i===start)throw Error('value');const token=text.slice(start,i);if(/^-?\d/.test(token)){const n=Number(token);if(!Number.isFinite(n)||decimal(token)!==decimal(String(n)))lossy.push(path);}
 }
 value(0);space();if(i!==text.length)throw Error('suffix');const parsed=JSON.parse(text);for(const path of lossy){if(!path.length)return NaN;let parent=parsed;for(const k of path.slice(0,-1))parent=get(parent,k);parent[path[path.length-1]]=NaN;}return bounded(parsed);
}
module.exports={own,get,object,id,trim,staffKey,integer,blank,utf8Length,bounded,parse};
