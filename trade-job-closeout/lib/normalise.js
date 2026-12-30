'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&/^[A-Z][A-Z0-9_-]{0,31}$/.test(v);
const scope=v=>Number.isSafeInteger(v)&&v>=1;
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u180e\u200b-\u200d\u2060\ufeff]/g,'').trim()==='';
function utf8Length(v){let n=0;for(const c of v){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;}
function timestamp(v){
 if(typeof v!=='string')return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(v);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number),days=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
 if(mo<1||mo>12||d<1||d>days[mo-1]||h>23||mi>59||s>59)return null;
 const oh=Number(m[10]||0),om=Number(m[11]||0);if(om>59||oh*60+om>840)return null;
 const t=Date.parse(v);return Number.isFinite(t)?t:null;
}
// Compare decimal spellings without rounding the source coefficient.
function decimal(token){
 let [mantissa,exponent='0']=token.toLowerCase().split('e');const negative=mantissa[0]==='-';if(negative)mantissa=mantissa.slice(1);
 const [whole,fraction='']=mantissa.split('.'),digits=whole+fraction;let first=0,last=digits.length;
 while(first<last&&digits[first]==='0')first++;if(first===last)return '0';
 while(digits[last-1]==='0')last--;
 return (negative?'-':'')+digits.slice(first,last)+'e'+(Number(exponent)-fraction.length+digits.length-last);
}
// Reject duplicate names; mark lossy numeric leaves invalid before field checks.
function parse(text){
 const limit=()=>{const e=Error('limit');e.code='LIMIT_EXCEEDED';throw e;};
 if(typeof text!=='string')throw Error('input');if(text.length>16777216)limit();let i=0;const lossy=[];
 const space=()=>{while(i<text.length&&/\s/.test(text[i]))i++;};
 function string(){const start=i++;for(;i<text.length;i++){if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){i++;return JSON.parse(text.slice(start,i));}}throw Error('string');}
 function value(depth,path=[]){if(depth>64)limit();space();const start=i;
  if(text[i]==='{'){i++;space();const keys=new Set();if(text[i]==='}'){i++;return;}while(i<text.length){space();if(text[i]!=='"')throw Error('key');const k=string();if(keys.has(k))throw Error('duplicate');keys.add(k);space();if(text[i++]!==':')throw Error('colon');value(depth+1,[...path,k]);space();if(text[i]==='}'){i++;return;}if(text[i++]!==',')throw Error('comma');}throw Error('object');}
  if(text[i]==='['){i++;space();let index=0;if(text[i]===']'){i++;return;}while(i<text.length){value(depth+1,[...path,String(index++)]);space();if(text[i]===']'){i++;return;}if(text[i++]!==',')throw Error('comma');}throw Error('array');}
  if(text[i]==='"'){string();return;}while(i<text.length&&!/[\s,}\]]/.test(text[i]))i++;if(start===i)throw Error('value');const token=text.slice(start,i),parsed=JSON.parse(token);if(typeof parsed==='number'&&(!Number.isFinite(parsed)||decimal(token)!==decimal(String(parsed))))lossy.push(path);
 }
 value(0);space();if(i!==text.length)throw Error('suffix');const parsed=JSON.parse(text);
 for(const path of lossy){if(!path.length)return NaN;let parent=parsed;for(const key of path.slice(0,-1))parent=get(parent,key);parent[path[path.length-1]]=NaN;}
 return parsed;
}
module.exports={own,get,object,id,scope,blank,utf8Length,timestamp,parse};
