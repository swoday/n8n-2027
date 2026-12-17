'use strict';
const {validateEvent,instant,ref}=require('./schema'),{hash}=require('./audit'),policy=require('../config/policy.json');
const customer=e=>e.authorType==='customer'&&e.origin==='customer_direct'||e.authorType==='customer_agent'&&e.origin==='customer_agent_authenticated';
function ordered(events){return [...events].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.ref.localeCompare(b.ref));}
function link(event,snapshot){
 const errors=[],state=snapshot?.historyState;
 if(!Array.isArray(snapshot?.events)||!state||state.complete!==true||state.readable!==true)errors.push('missing_history');
 if(state?.issueLinkTrusted!==true||state?.linkedIssueRef!==event?.issueRef)errors.push('ambiguous_issue_link');
 if(!ref(event?.requesterRef))errors.push('missing_requester');
 const unique=new Map();
 for(const e of Array.isArray(snapshot?.events)?snapshot.events:[]){
  const validation=validateEvent(e),keys=['accountRef','requesterRef','issueRef'];
  const unrelated=state?.issueLinkTrusted===true&&state?.linkedIssueRef===event?.issueRef&&keys.every(k=>ref(e?.[k])&&ref(event?.[k]))&&e.issueRef!==event.issueRef;
  errors.push(...validation.errors.filter(code=>!(unrelated&&code==='unknown_author')));
  if(!e||typeof e!=='object')continue;
  if(unique.has(e.ref)&&hash(unique.get(e.ref))!==hash(e))errors.push('event_ref_conflict');
  else unique.set(e.ref,e);
 }
 if(event&&validateEvent(event).ok){
  if(unique.has(event.ref)&&hash(unique.get(event.ref))!==hash(event))errors.push('event_ref_conflict');
  else unique.set(event.ref,event);
 }
 const events=[...unique.values()].filter(e=>e.accountRef===event?.accountRef&&e.requesterRef===event?.requesterRef&&e.issueRef===event?.issueRef&&validateEvent(e).ok);
 return {events:ordered(events),errors:[...new Set(errors)]};
}
function dedupe(events){
 const anchors=new Map(),refs=new Set(),result=[];
 for(const e of ordered(events)){
  if(refs.has(e.ref))continue;refs.add(e.ref);if(!customer(e))continue;
  const key=hash([e.requesterRef,e.body]),at=Date.parse(e.at),anchor=anchors.get(key);
  if(anchor!==undefined&&at-anchor<=policy.duplicateWindowMs)continue;
  anchors.set(key,at);result.push(e);
 }
 return result;
}
function metrics(events,now){
 const errors=[],end=Date.parse(now);
 if(!instant(now))errors.push('invalid_clock');
 if(events.some(e=>!instant(e.at)||Date.parse(e.at)>end))errors.push('history_time_invalid');
 const stream=ordered(events),contacts=dedupe(events),m={contactCount:contacts.length,reopenings:0,assigneeTransitions:0,groupTransitions:0,channelSwitches:0,waitMs:0};
 for(let i=1;i<contacts.length;i++)if(contacts[i].channel!==contacts[i-1].channel)m.channelSwitches++;
 for(const [field,key]of [['assigneeRef','assigneeTransitions'],['groupRef','groupTransitions']]){
  let last=null;for(const e of stream)if(e[field]){if(last!==null&&last!==e[field])m[key]++;last=e[field];}
 }
 const tickets=new Map(),intervals=[];
 for(const e of stream){
  const prev=tickets.get(e.ticketRef);
  if(prev){
   if(['resolved','closed'].includes(prev.status)&&['open','pending','reopened'].includes(e.status))m.reopenings++;
   if(prev.waitingOn==='support'&&!['resolved','closed'].includes(prev.status))intervals.push([Date.parse(prev.at),Date.parse(e.at)]);
  }
  tickets.set(e.ticketRef,e);
 }
 for(const e of tickets.values())if(e.waitingOn==='support'&&!['resolved','closed'].includes(e.status))intervals.push([Date.parse(e.at),end]);
 intervals.sort((a,b)=>a[0]-b[0]);let start=null,finish=null;
 for(const [a,b]of intervals){if(!Number.isFinite(a)||!Number.isFinite(b)||b<a){errors.push('history_time_invalid');continue;}if(start===null){start=a;finish=b;}else if(a<=finish)finish=Math.max(finish,b);else{m.waitMs+=finish-start;start=a;finish=b;}}
 if(start!==null)m.waitMs+=finish-start;
 return {metrics:m,errors:[...new Set(errors)],reasons:stream.filter(customer).length>contacts.length?['deduplicated_contact']:[]};
}
module.exports={customer,ordered,link,dedupe,metrics};
