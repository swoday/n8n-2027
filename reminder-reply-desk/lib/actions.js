'use strict';
const {isPaused,londonToInstant}=require('./schedule');
const {inspect,applyVetoes}=require('./route');
const {floorTokens}=require('./floor');
const TEMPLATES=Object.freeze({
  reminder:'Hi, a reminder of your appointment at Fernhill Hair Studio on {day} at {time}. Reply YES to confirm, MOVE to change, CANCEL to cancel. Reply STOP to opt out.',
  stop:'You have been opted out of appointment reminders.',
  urgent:'A person will call you.',
  cancelled:'Your cancellation request has been passed to the front desk.',
});
function orderStaff(items) {return [...items].sort((a,b)=>Number(b.urgent)-Number(a.urgent));}
function planActions({replyId,appointment,decision,replyText,openSlots=[],waitlist=[],paused,envPaused,processedIds=[]}={}) {
  if(typeof replyId!=='string'||!replyId||!appointment?.ref) throw Error('Reply and appointment references required');
  const result={stateChanges:[],staffItems:[],drafts:[]};
  if(processedIds.includes(replyId)) return {...result,duplicate:true};
  const s=inspect(replyText),p=isPaused(paused,envPaused),floor=floorTokens(replyText).length>0;
  const checked=applyVetoes(replyText,decision);
  const route=p?'HUMAN':checked?.route||'HUMAN';
  const urgent=!!(s.harm||decision?.urgent);
  const add=(collection,kind,fields)=>result[collection].push({id:`${replyId}:${kind}`,reply_id:replyId,appointment_ref:appointment.ref,requires_approval:true,...fields});
  const state=(kind,fields)=>add('stateChanges',kind,{...fields,local_only:true});
  const staff=(reason,flag=urgent,kind='staff')=>add('staffItems',kind,{route:'HUMAN',urgent:flag,reason});
  const draft=(kind,text,fields={})=>add('drafts',kind,{text,template:kind,...fields});
  if(s.stop||floor||decision?.suppress_reminders||route==='STOP') state('optout',{opted_out:true});
  if(p) {staff('paused');if(decision?.safety_unavailable)staff('safety_check_unavailable',false,'safety-unavailable');return {...result,processedReplyId:replyId};}
  switch(route) {
    case 'CONFIRM':state('confirm',{confirmed:true});break;
    case 'STOP':
      draft('stop',TEMPLATES.stop);
      if(urgent) {staff('possible_harm_alongside_optout');draft('urgent',TEMPLATES.urgent);}
      if(decision?.safety_unavailable) staff('safety_check_unavailable',false,urgent?'safety-unavailable':'staff');
      break;
    case 'RESCHEDULE': {
      state('hold',{held:true});
      const slots=openSlots.filter(x=>{try {return x&&typeof x.ref==='string'&&x.ref&&x.available===true&&Number.isFinite(londonToInstant(x.start_local));} catch {return false;}}).slice(0,2);
      if(slots.length) draft('slots',`Please review these available times: ${slots.map(x=>x.start_local).join(' or ')}.`,{slot_refs:slots.map(x=>x.ref)});
      else staff('no_supplied_open_slots');
      break;
    }
    case 'CANCEL': {
      state('cancel-request',{status:'cancel requested'});
      draft('cancelled',TEMPLATES.cancelled);
      const first=waitlist.find(x=>x&&x.eligible===true&&x.opted_out===false&&typeof x.ref==='string');
      let validTime=false;try{validTime=Number.isFinite(londonToInstant(appointment.start_local));}catch{}
      if(first&&validTime) draft('waitlist',`An appointment slot is available at ${appointment.start_local}. Please contact the front desk if interested.`,{waitlist_ref:first.ref});
      else staff('no_eligible_waitlist');
      break;
    }
    default:
      staff(urgent?'possible_harm':decision?.possible_opt_out?'possible_opt_out':decision?.safety_unavailable?'safety_check_unavailable':'staff_review');
      if(urgent) draft('urgent',TEMPLATES.urgent);
      if(decision?.safety_unavailable&&(urgent||decision?.possible_opt_out)) staff('safety_check_unavailable',false,'safety-unavailable');
  }
  // FIX r8 STOP floor: a floor-token reply always reaches a person, whatever the route.
  if(floor&&!result.staffItems.length) staff('stop_floor_review',urgent,'floor');
  return {...result,processedReplyId:replyId};
}
module.exports={planActions,orderStaff,TEMPLATES};
