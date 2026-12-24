'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const trim=v=>typeof v==='string'?v.trim():null;
const token=v=>typeof v==='string'&&!/[^\x00-\x7f]/.test(v)&&/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(v.trim())?v.trim():null;
const positive=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
const staff=v=>typeof v==='string'&&!/[^\x00-\x7f]/.test(v)&&/^[a-z][a-z0-9_]{2,31}$/.test(v.normalize('NFKC').trim().toLowerCase())?v.trim().toLowerCase():null;
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g,'').trim()==='';
function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v.slice(0,4)==='0000')return null;const d=new Date(v+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v?v:null;}
function timestamp(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||!date(v.slice(0,10)))return null;const n=Date.parse(v);return Number.isFinite(n)&&new Date(n).toISOString()===v?v:null;}
function london(v){if(!timestamp(v))return null;const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(v));return ['year','month','day'].map(k=>p.find(x=>x.type===k).value.padStart(k==='year'?4:2,'0')).join('-');}
module.exports={own,get,object,trim,token,positive,staff,blank,date,timestamp,london};
