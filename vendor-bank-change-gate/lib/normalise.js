'use strict';
const accounts=require('../config/accounts.json');
const own=(o,k)=>o!==null&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
const get=(o,k)=>own(o,k)?o[k]:undefined;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const trim=v=>typeof v==='string'?v.trim():undefined;
const ref=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v.trim())?v.trim():null;
function blankText(v){return v===null||typeof v==='string'&&v.normalize('NFKC').replace(/[\u180e\u200b-\u200d\u2060\ufeff]/g,'').trim()==='';}
function normaliseName(v,approver=false){if(typeof v!=='string')return null;const n=v.normalize('NFKC').trim();if(/[\p{Cc}\p{Cf}]/u.test(n))return null;const s=n.replace(/\s+/g,' ');return s.length>0&&s.length<=(approver?80:120)&&(approver?/^[\p{L}\p{M} '.-]+$/u:/^[\p{L}\p{M}\p{N} &'.,()/-]+$/u).test(s)?s.toUpperCase():null;}
function digits(v){return typeof v==='string'&&/^[0-9 +()-]+$/.test(v)&&/\d/.test(v)?v.replace(/\D/g,''):null;}
function domain(v){const s=trim(v);if(!s)return null;const n=s.toLowerCase();return n.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(n)?n:null;}
function timestamp(v){if(typeof v!=='string')return null;const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-](\d{2}):(\d{2}))$/.exec(v);if(!m)return null;const y=+m[1],mo=+m[2],d=+m[3],leap=y%4===0&&(y%100!==0||y%400===0);if(mo<1||mo>12||d<1||d>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][mo-1]||+m[4]>23||+m[5]>59||+m[6]>59||+(m[9]||0)>23||+(m[10]||0)>59)return null;const t=Date.parse(v);return Number.isFinite(t)?t:null;}
const number=v=>typeof v==='string'&&/^[0-9 -]+$/.test(v)?v.replace(/[ -]/g,''):null;
function accountIdentity(a){if(!object(a)||!['type','iban','sort_code','account_number','routing_number'].every(k=>own(a,k)))return null;const type=trim(get(a,'type')),iban=get(a,'iban'),sort=get(a,'sort_code'),num=get(a,'account_number'),routing=get(a,'routing_number');
 if(type==='IBAN'){if(typeof iban!=='string'||sort!==null||num!==null||routing!==null)return null;const s=iban.replace(/ /g,'').toUpperCase(),country=s.slice(0,2);if(!own(accounts.ibanLengths,country)||s.length!==accounts.ibanLengths[country]||!new RegExp(accounts.ibanPatterns[country]).test(s))return null;let mod=0;for(const c of s.slice(4)+s.slice(0,4)){const n=/[A-Z]/.test(c)?String(c.charCodeAt(0)-55):c;for(const x of n)mod=(mod*10+ +x)%97;}if(mod!==1)return null;return {identity:country==='GB'?'GB:'+s.slice(8,14)+':'+s.slice(14,22):'IBAN:'+s,type,country,last4:s.slice(-4)};}
 if(type==='UK_DOMESTIC'){const s=number(sort),n=number(num);if(iban!==null||routing!==null||!s||s.length!==6||!n||n.length!==8)return null;return {identity:'GB:'+s+':'+n,type,country:'GB',last4:n.slice(-4)};}
 if(type==='US_ACH'){const r=number(routing),n=number(num);if(iban!==null||sort!==null||!r||r.length!==9||!n||n.length<4||n.length>17||[...r].reduce((v,c,i)=>v+ +c*[3,7,1][i%3],0)%10!==0)return null;return {identity:'US:'+r+':'+n,type,country:'US',last4:n.slice(n.length<=6?-2:-4)};}return null;
}
module.exports={own,get,object,trim,ref,blankText,normaliseName,digits,domain,timestamp,accountIdentity};
