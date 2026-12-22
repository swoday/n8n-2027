'use strict';
const {parse}=require('./schema');
// Native detection rejects even transparent Proxies before any reflection traps.
const {types:{isProxy}}=require('node:util');
const native=(p,name)=>{const d=Object.getOwnPropertyDescriptor(p,'constructor');return d&&typeof d.value==='function'&&!isProxy(d.value)&&Object.getOwnPropertyDescriptor(d.value,'prototype')?.value===p&&Function.prototype.toString.call(d.value)==='function '+name+'() { [native code] }';};
function loadSnapshot(raw){
 const seen=new WeakSet();
 function copy(v){
  if(v===null||['undefined','string','boolean'].includes(typeof v))return v;
  if(typeof v==='number'&&Number.isFinite(v))return v;
  if(typeof v!=='object'||isProxy(v)||seen.has(v))throw Error('invalid object input');
  seen.add(v);
  const array=Array.isArray(v),p=Object.getPrototypeOf(v);if(p!==null&&isProxy(p))throw Error('proxy prototype');
  for(let proto=v;proto!==null;proto=Object.getPrototypeOf(proto)){
   if(isProxy(proto))throw Error('proxy prototype');
   const d=Object.getOwnPropertyDescriptor(proto,'toJSON');if(d&&(!('value'in d)||typeof d.value==='function'))throw Error('toJSON');
  }
  if(p!==null&&!(array?native(p,'Array')&&Object.getPrototypeOf(Object.getPrototypeOf(p))===null:native(p,'Object')&&Object.getPrototypeOf(p)===null))throw Error('non-plain prototype');
  const descriptors=Object.getOwnPropertyDescriptors(v),out=array?[]:Object.create(null);
  for(const key of Reflect.ownKeys(descriptors)){
   if(typeof key==='symbol')throw Error('symbol');
   const d=descriptors[key];if(!('value'in d))throw Error('accessor');
   if(array&&key==='length')continue;
   if(array&&(!/^(0|[1-9][0-9]*)$/.test(key)||Number(key)>=v.length))throw Error('array property');
   Object.defineProperty(out,key,{value:copy(d.value),enumerable:true,writable:true,configurable:true});
  }
  if(array&&out.length!==v.length)throw Error('array hole');
  if(array)for(let i=0;i<v.length;i++)if(!Object.hasOwn(out,i))throw Error('array hole');
  seen.delete(v);return Object.freeze(out);
 }
 return copy(raw);
}
function enter(raw){const input=loadSnapshot(parse(raw));return {raw:input,input};}
module.exports={loadSnapshot,enter};
