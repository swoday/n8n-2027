'use strict';
const own=(v,k)=>v!==null&&typeof v==='object'&&Object.prototype.hasOwnProperty.call(v,k);
const get=(v,k)=>own(v,k)?v[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const integer=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v)?v:null;
const role=v=>{if(typeof v!=='string')return null;const s=v.replace(/^[\x09-\x0d\x20]+|[\x09-\x0d\x20]+$/g,'');return /^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(s)?s.toLowerCase():null;};
const blank=v=>v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').trim()==='';
function utf8Length(v){let size=0;for(const ch of v){const c=ch.codePointAt(0);size+=c<128?1:c<2048?2:c<65536?3:4;}return size;}
function timestamp(v){if(typeof v!=='string')return null;const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(v);if(!m)return null;const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];if(y<1||mo<1||mo>12||d<1||d>days[mo-1]||h>23||mi>59||s>59)return null;const oh=Number(m[10]||0),om=Number(m[11]||0);if(oh>14||om>59||oh*60+om>840)return null;const t=Date.parse(v);return Number.isFinite(t)?t:null;}
module.exports={own,get,object,integer,id,role,blank,timestamp,utf8Length};
