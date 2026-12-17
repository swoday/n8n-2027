'use strict';
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const ref=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
const instant=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const fields=['ref','ticketRef','accountRef','requesterRef','issueRef','at','channel','authorType','origin','body','status','assigneeRef','groupRef','waitingOn'];
function validateEvent(raw){
 const errors=[];if(!object(raw))return {ok:false,event:null,errors:['input_invalid']};
 for(const k of Object.keys(raw))if(!fields.includes(k))errors.push('unexpected_field');
 for(const k of ['ref','ticketRef','accountRef','requesterRef','issueRef'])if(!ref(raw[k]))errors.push(k==='requesterRef'?'missing_requester':'invalid_'+k);
 if(!instant(raw.at))errors.push('invalid_timestamp');
 if(typeof raw.body!=='string'||!raw.body.trim()||raw.body.length>100000)errors.push('invalid_body');
 if(!require('./channels').resolve(raw.channel))errors.push('unknown_channel');
 const origins={customer:['customer_direct'],customer_agent:['customer_agent_authenticated'],support_agent:['support_staff','internal_note'],support_bot:['support_bot']};
 if(!origins[raw.authorType]?.includes(raw.origin))errors.push('unknown_author');
 if(!['open','pending','resolved','closed','reopened'].includes(raw.status))errors.push('invalid_status');
 if(!['support','customer','none',null].includes(raw.waitingOn))errors.push('invalid_waiting');
 for(const k of ['assigneeRef','groupRef'])if(raw[k]!==null&&!ref(raw[k]))errors.push('invalid_station');
 return {ok:!errors.length,event:raw,errors:[...new Set(errors)]};
}
module.exports={object,ref,instant,fields,validateEvent};
