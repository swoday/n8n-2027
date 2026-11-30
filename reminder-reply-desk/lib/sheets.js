'use strict';
const {schedule,londonToInstant}=require('./schedule');
const {TEMPLATES,orderStaff}=require('./actions');
const {inspect}=require('./route');
function bounded(value,max=2000) {
  if(typeof value!=='string') return '';
  let result='',bytes=0;
  for(const c of value) {const n=Buffer.byteLength(c);if(bytes+n>max)break;result+=c;bytes+=n;}
  return result;
}
function field(value,max=200) {return typeof value==='string'&&value.trim()&&Buffer.byteLength(value.trim())<=max?value.trim():null;}
function utc(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false;
  const ms=Date.parse(value);
  return Number.isFinite(ms)&&new Date(ms).toISOString()===value.replace(/Z$/,value.includes('.')?'Z':'.000Z');
}
function parseInboundRow(row) {
  const source_row=Number(row?.row_number),message=field(row?.message,2000),from_ref=field(row?.from_ref);
  const timestamp=typeof row?.timestamp==='string'?row.timestamp.trim():'';
  if(!Number.isSafeInteger(source_row)||source_row<2||!message||!from_ref||!utc(timestamp)) {
    const text=bounded(row?.message).trim();
    return {ok:false,staffItem:{from_ref:bounded(row?.from_ref,200),message:text,route:'HUMAN',urgent:inspect(text).harm,reason:'invalid_inbound_row',safety_check:'not_checked_invalid_row',source_row:Number.isSafeInteger(source_row)?source_row:'',created_at:utc(timestamp)?timestamp:''}};
  }
  return {ok:true,timestamp,from_ref,message,source_row,reply_id:`row-${source_row}`};
}
function parseAppointmentRow(row) {
  try {
    const a=Object.fromEntries(['ref','from_ref','start_local','created_at','status','service'].map(k=>[k,field(row?.[k])]));
    const flag=typeof row?.opted_out==='string'?row.opted_out.trim():'';
    if(Object.values(a).some(v=>!v)||!['TRUE','FALSE'].includes(flag)||!['booked','cancelled'].includes(a.status)||!utc(a.created_at)) throw Error('Invalid appointment');
    londonToInstant(a.start_local);
    return {ok:true,appointment:{...a,opted_out:flag==='TRUE'}};
  } catch {return {ok:false,error:{reason:'invalid_appointment_row',ref:bounded(row?.ref,200),source_row:row?.row_number??''}};}
}
function fixedDraft(draft) {
  if(['stop','urgent','cancelled'].includes(draft?.template)) return TEMPLATES[draft.template];
  // Parameterized templates accept validated calendar timestamps only.
  if(draft?.template==='slots') {
    const match=/^Please review these available times: (.+)\.$/.exec(draft.text||'');
    const times=match?.[1].split(' or ');
    if(times?.length>=1&&times.length<=2) {times.forEach(londonToInstant);return `Please review these available times: ${times.join(' or ')}.`;}
  }
  if(draft?.template==='waitlist') {
    const match=/^An appointment slot is available at (.+)\. Please contact the front desk if interested\.$/.exec(draft.text||'');
    if(match) {londonToInstant(match[1]);return `An appointment slot is available at ${match[1]}. Please contact the front desk if interested.`;}
  }
  throw Error('Unapproved draft template');
}
function draftRowsFromPlan(plan,ctx={}) {
  if(ctx.paused!==false) return [];
  return (plan?.drafts||[]).map(draft=>({to_ref:draft.waitlist_ref||ctx.from_ref||'',message:fixedDraft(draft),status:'draft',kind:draft.template,route:ctx.decision?.route||ctx.route||'HUMAN',urgent:ctx.decision?.urgent===true,source_row:ctx.source_row??'',created_at:ctx.created_at||''}));
}
function staffRowsFromPlan(plan,ctx={}) {
  const d=ctx.decision||{};
  return orderStaff(plan?.staffItems||[]).map(item=>({from_ref:ctx.from_ref||'',message:bounded(ctx.message),route:ctx.route||d.route||item.route||'HUMAN',urgent:(item.urgent??d.urgent)===true,reason:d.safety_unavailable&&!item.urgent?'safety_check_unavailable':item.reason,safety_check:d.safety_unavailable?'safety check unavailable':d.safety?JSON.stringify(d.safety):'rules_only',source_row:ctx.source_row??'',created_at:ctx.created_at||''}));
}
function reminderDraftRows(appointments,nowUtc,windowMinutes) {
  if(!utc(nowUtc)||!Number.isFinite(windowMinutes)||windowMinutes<=0) throw Error('Invalid reminder window');
  const now=Date.parse(nowUtc),end=now+windowMinutes*60000;
  return appointments.flatMap(a=>{
    const parsed=parseAppointmentRow({...a,opted_out:a.opted_out===true?'TRUE':a.opted_out===false?'FALSE':a.opted_out});
    if(!parsed.ok) return [];
    a=parsed.appointment;
    return schedule(a,{paused:false,envPaused:'false'}).filter(r=>{const at=londonToInstant(r.send_at_local);return at>=now&&at<end;}).map(r=>({to_ref:a.from_ref,message:TEMPLATES.reminder.replace('{day}',a.start_local.slice(0,10)).replace('{time}',a.start_local.slice(11)),status:'draft',kind:r.kind,route:'REMINDER',urgent:false,source_row:a.ref,created_at:nowUtc}));
  });
}
module.exports={parseInboundRow,parseAppointmentRow,draftRowsFromPlan,staffRowsFromPlan,reminderDraftRows};
