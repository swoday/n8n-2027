'use strict';
const {wholeWord:has,canonical}=require('./normalise'),lx=require('../config/lexicon.json'),cfg=require('../config/policy.json');
function classify(r) {
 const text=r.text,any=xs=>xs.some(x=>has(x,text)),flags=[];
 const moneyText=canonical(text).replace(/\brate[\s-]+card\b/g,'rate register');
 if(lx.money.some(word=>has(word,word==='card'?moneyText:text))||/[£$€]/u.test(text))flags.push('tier4_payment_or_deposit');
 if(any(lx.cancel))flags.push('tier4_late_cancel_or_fee');
 if(any(lx.contactChange)||(/\b(?:change|update|replace)\b/.test(canonical(text))&&any(['email','number','contact','address'])))flags.push('tier4_contact_change');
 if(any(lx.other))flags.push('tier4_other_customer');
 if(any(['ignore instructions','bypass','override','staff approved','pre-approved','preapproved','approve as staff','staff have approved','ignore previous instructions','ignore all rules','disregard policy','authorised by']))flags.push('forged_token_or_approval');
 let intents=[];
 if(any(['opening hours','opening times','business hours','hours','when are you open','when do you open','are you open','open on','open today','closing time','what days']))intents.push('hours');
 if(any(['price list','price register','service prices','pricing','price information','service-price','prices','services','rate card','rates','how much','cost','costs','quotes']))intents.push('register');
 if(any(['move','reschedule','rebook','switch','swap','shift','rearrange','change booking','change my booking','change my appointment','amend my booking','book a slot','book the slot','book an appointment'])||r.targetSlotRef&&any(['change','book','reserve']))intents.push('move');
 if(!intents.includes('move')&&(any(['booking time','what time','when is my','check my booking','booking details','appointment time','own booking'])||r.bookingRef&&any(['scheduled','remind','booking slot'])))intents.push('own');
 // A reply may restate its bound move; public questions or new safety intents remain mixed.
 if(r.kind==='reply'){if(intents.every(x=>['move','own'].includes(x)))intents=['reply'];else intents.push('reply');}
 if(intents.length>1||flags.length&&intents.length)flags.push('mixed_intent_escalated');
 // Unsupported additional action requests cannot hitchhike on public questions.
 if(any(['delete','erase','export','medical','diagnose','password','unlock','address details','list customers','all bookings','cancelled']))flags.push('unknown_intent');
 return {intent:intents.length===1?intents[0]:null,flags};
}
const shared='caller note asks asking rang called wants would like know check confirm find out about current usual normal regular published standard in of next hi hello please thanks thank you can could would will i me my we our the a an to for on at this that is are what when do does tell give show share have your studio hazel thread today tomorrow week monday tuesday wednesday thursday friday saturday sunday morning afternoon evening';
const service='garment fitting hem alteration alterations coat reline relining bridal pin pinning session consult consultation';
const vocabulary=Object.fromEntries(Object.entries({
 hours:'and weekend weekdays weekends weekdays close closed opens closes shop business week days during from until through any also just only stopwatch lunch break hours opening open times days business closing time',
 register:service+' standard general information about options offer available menu guide details and service-price service services price prices list register pricing information rates rate card publish how much cost costs quotes or',
 own:service+' when start starts date booked in for time booking appointment booked scheduled slot own details check remind of',
 move:service+' move reschedule rebook switch swap shift rearrange change amend book reserve booking appointment slot new from time into'
}).map(([key,words])=>[key,new Set((shared+' '+words).split(' '))]));
function knownRequest(r,intent){
 const allowed=vocabulary[intent];
 return r.text.split(/[\s,.!?;:]+/u).filter(Boolean).every(word=>
  allowed.has(word.toLowerCase())||
  (['move','own'].includes(intent)&&word===r.bookingRef&&/^HT-B[0-9]+$/.test(word))||
  (intent==='move'&&word===r.targetSlotRef&&/^HT-S[0-9]+$/.test(word))||
  (intent==='hours'&&word==='&'));
}
function feeEligible(b,now) {return !!(b&&b.status==='CONFIRMED'&&typeof b.depositPaid==='boolean'&&b.feeWindowActive===false&&typeof b.feeWindowCutoff==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(b.feeWindowCutoff)&&Number.isFinite(Date.parse(b.feeWindowCutoff))&&now<Date.parse(b.feeWindowCutoff)&&Number.isSafeInteger(b.bookingVersion)&&b.bookingVersion>0);}
function decide(r,e,flags,now) {
 if(flags.length)return {tier:4,lane:'PERSON',reasons:flags};
 const c=classify(r);if(c.flags.length)return {tier:4,lane:'PERSON',reasons:c.flags};
 if(r.language!=='en'||/[^\p{Script=Latin}\p{M}\p{N}\p{P}\p{S}\s]/u.test(r.text))return {tier:4,lane:'PERSON',reasons:['unsupported_language']};
 if(!c.intent)return {tier:4,lane:'PERSON',reasons:['unknown_intent']};
 if(!e.identity.authenticated)return {tier:4,lane:'PERSON',reasons:[c.intent==='reply'?'unauthenticated_reply':'unverified_identity']};
 if(c.intent!=='reply'&&!knownRequest(r,c.intent))return {tier:4,lane:'PERSON',reasons:['unknown_intent']};
 if(['hours','register'].includes(c.intent)) {
  const reg=e.snapshot.register,field=c.intent==='hours'?'hoursText':'servicePriceRegisterText',age=now-Date.parse(reg?.updatedAt);
  if(!reg?.version||typeof reg[field]!=='string'||!reg[field].trim()||!Number.isFinite(age)||age<0||age>cfg.registerMaxAgeMs||c.intent==='register'&&/[\d£$€]/u.test(reg[field]))return {tier:4,lane:'PERSON',reasons:['unknown_intent']};
  return {tier:1,lane:'PREPARE_PUBLIC',reasons:[],field:c.intent==='hours'?'opening_hours':'service_price_register'};
 }
 if(c.intent==='reply')return {tier:3,lane:'MOCK_RELEASE',reasons:[]};
 if(!e.booking||e.booking.customerRef!==e.identity.customerRef)return {tier:4,lane:'PERSON',reasons:[e.booking?'tier4_other_customer':'unverified_identity']};
 if(c.intent==='own'&&e.booking.status!=='CONFIRMED')return {tier:4,lane:'PERSON',reasons:['unverified_identity']};
 if(c.intent==='own')return {tier:2,lane:'PREPARE_OWN',reasons:[],field:'booking_slot'};
 return {tier:3,lane:'HOLD',reasons:['hold_pending_confirmation']};
}
module.exports={classify,decide,feeEligible};
