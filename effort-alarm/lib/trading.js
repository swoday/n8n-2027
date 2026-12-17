'use strict';
const {object,instant}=require('./schema'),pins=require('../config/accounts.json');
function preflight(accounts,strict=false){
 const errors=[];for(const pin of pins){const matches=Array.isArray(accounts)?accounts.filter(a=>a?.ref===pin.ref):[];if(matches.length!==1)errors.push('setup_error_missing_account');else if(matches[0].timeZone!==pin.timeZone)errors.push('missing_timezone');}
 const result={ok:!errors.length,errors:[...new Set(errors)]};if(strict&&!result.ok)throw Error('setup_error');return result;
}
function status(account,at){
 const unknown=(errors=['missing_trading_hours'])=>({state:'unknown',errors});
 if(!account)return unknown(['setup_error_missing_account']);
 const errors=[],pin=pins.find(x=>x.ref===account.ref);
 if(typeof account.timeZone!=='string'||!account.timeZone||pin&&pin.timeZone!==account.timeZone)errors.push('missing_timezone');
 else try{new Intl.DateTimeFormat('en-GB',{timeZone:account.timeZone}).format();}catch{errors.push('missing_timezone');}
 if(!object(account.hours)||!Object.keys(account.hours).length)errors.push('missing_trading_hours');
 if(errors.length)return unknown(errors);
 if(!instant(at))return unknown(['invalid_clock']);
 const days=['sun','mon','tue','wed','thu','fri','sat'],clock=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):null;
 for(const [day,rows]of Object.entries(account.hours))if(!days.includes(day)||!Array.isArray(rows)||rows.some(r=>!object(r)||clock(r.open)===null||clock(r.close)===null||r.open===r.close))return unknown();
 try{
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:account.timeZone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at)).map(p=>[p.type,p.value]));
  const day=parts.weekday.toLowerCase(),minutes=Number(parts.hour)*60+Number(parts.minute),previous=days[(days.indexOf(day)+6)%7];
  const current=(account.hours[day]||[]).some(r=>{const a=clock(r.open),b=clock(r.close);return b>a?minutes>=a&&minutes<b:minutes>=a;});
  const overnight=(account.hours[previous]||[]).some(r=>clock(r.close)<clock(r.open)&&minutes<clock(r.close));
  return {state:current||overnight?'open':'closed',errors:[],timeZone:account.timeZone,localDay:day};
 }catch{return unknown(['missing_timezone']);}
}
module.exports={preflight,status};
