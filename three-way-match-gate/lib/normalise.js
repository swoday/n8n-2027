'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const ascii=v=>typeof v==='string'&&!/[^\x00-\x7f]/.test(v);
const token=v=>typeof v==='string'&&!/[^A-Z0-9_-]/.test(v)&&/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(v)?v:null;
const integer=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const supplier=v=>typeof v==='string'&&v.length>=1&&v.length<=128&&!/[^ -~]/.test(v)&&/^[a-z0-9][a-z0-9 .&_-]{0,63}$/.test(v.trim().toLowerCase())?v.trim().toLowerCase():null;
const role=v=>ascii(v)&&/^[a-z][a-z0-9_-]{0,31}$/.test(v.trim().toLowerCase())?v.trim().toLowerCase():null;
const number=v=>typeof v==='string'&&!/[^ -~]/.test(v)&&/^[ -~]{1,64}$/.test(v)&&/[a-z0-9]/i.test(v)?v.replace(/[^a-z0-9]/gi,'').toLowerCase():null;
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').trim()==='';
function date(v){if(typeof v!=='string'||v.length!==10||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const y=Number(v.slice(0,4)),m=Number(v.slice(5,7)),d=Number(v.slice(8));const leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];return y>=1&&m>=1&&m<=12&&d>=1&&d<=days[m-1]?v:null;}
module.exports={own,get,object,ascii,token,integer,supplier,role,number,blank,date};
