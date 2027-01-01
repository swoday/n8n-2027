'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const id=v=>typeof v==='string'&&/^[ \t]*[A-Za-z][A-Za-z0-9_-]{0,63}[ \t]*$/.test(v)?v.replace(/^[ \t]+|[ \t]+$/g,'').toLowerCase():null;
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g,'').trim()==='';
const integer=(v,min=1,max=9007199254740991)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function time(v){
 if(typeof v!=='string')return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(v);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number),oh=Number(m[10]||0),om=Number(m[11]||0);
 const leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(mo<1||mo>12||d<1||d>days[mo-1]||h>23||mi>59||s>59||oh>23||om>59)return null;
 const n=Date.parse(v);return Number.isFinite(n)?n:null;
}
function bounded(v){let count=0;const seen=new Set();function walk(x,d,path){if(d>32||++count>100000)throw Error('limit');if(x&&typeof x==='object'){if(seen.has(x))throw Error('cycle');seen.add(x);for(const k of Object.keys(x)){if(path==='files[]'&&k==='name')continue;walk(get(x,k),d+1,path==='files'?'files[]':k);}seen.delete(x);}}walk(v,0,'');return v;}
function canonical(v,d=0){if(d>32)throw Error('depth');if(v===undefined)return 'null';if(v===null||typeof v!=='object')return JSON.stringify(v)||'null';if(Array.isArray(v))return '['+Array.from({length:v.length},(_,i)=>canonical(get(v,String(i)),d+1)).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(get(v,k),d+1)).join(',')+'}';}
module.exports={own,get,object,id,blank,integer,time,bounded,canonical};
