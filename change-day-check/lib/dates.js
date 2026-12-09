'use strict';
const {instant}=require('./schema');
function parse(text,zone){return {type:'date',zone:typeof zone==='string'?zone:null,candidates:typeof text==='string'?text.match(/\b\d{4}-\d{2}-\d{2}\b/g)||[]:[],personOnly:true};}
function localAt(ms,zone){const p=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms));const d=Object.fromEntries(p.map(x=>[x.type,x.value]));return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}:${d.second}`;}
function validCutover(fact){
 try{if(!instant(fact.startInstant)||typeof fact.startLocal!=='string'||typeof fact.timeZone!=='string'||!fact.timeZone.includes('/'))return false;
 const at=Date.parse(fact.startInstant);if(localAt(at,fact.timeZone)!==fact.startLocal)return false;
 // Detect duplicate local clock instants on offset transitions; UTC instant is mandatory.
 for(const shift of [-7200000,-3600000,3600000,7200000])if(localAt(at+shift,fact.timeZone)===fact.startLocal)return false;
 return true;}catch{return false;}
}
module.exports={parse,validCutover,localAt};
