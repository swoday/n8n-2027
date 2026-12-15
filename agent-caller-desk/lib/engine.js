'use strict';
const schema=require('./schema'),channels=require('./channels'),safety=require('./safety'),identity=require('./identity'),policy=require('./policy'),holds=require('./holds'),audit=require('./audit'),templates=require('./templates'),{purge}=require('./adapters');
const effects=()=>({holds:0,confirmations:0,releases:0});
function output(ref,flags=[],lane='PERSON',tier=4){return {ref:typeof ref==='string'?ref:null,tier,lane,reasons:[...flags],flags:[...flags],disclosedFields:[],confirmationContactRef:null,holdRef:null,effects:effects(),replay:false,draft:null,mockOnly:true};}
function paused(env,state){if(env?.AGENTDESK_PAUSED!=='false')return 'kill_switch_paused';if(state.controls?.staffPaused!==false)return 'staff_paused';return null;}
function suppressed(s,c){return s.intakeBlocks.length>0||s.suppressions.some(x=>x.customerRef===c);}
function blockIntake(s){
 if(!s.intakeBlocks.length)s.intakeBlocks.push({ref:audit.hash('unresolved'),reason:'unresolved_opt_out'});
 for(const o of s.outbox)if(o.status==='PREPARED')o.status='BLOCKED';
}
function readClock(options){
 const value=options.clock===undefined?Date.now():options.clock();
 if(!Number.isSafeInteger(value)||value<=0||!Number.isFinite(new Date(value).getTime()))throw Error('CLOCK');
 return value;
}
async function handle(raw,options={}) {
 let store,stop=false;
 const marker=Symbol();
 try {
  const floor=safety.floor(raw);
  stop=floor.suppress;
  store=options.store;
  if(stop)store.pendingStops.add(marker);
  const {judge}=options;
  const result=await store.transaction(async s=>{
   const parsed=schema.parse(raw),id=identity.resolve(raw||{},s,options.trustedMockEnvelope);
   let flags=floor.flags,judgeFailure=false;
   if(parsed.ok&&judge)try{const j=await judge(require('./jev').redact(raw.text));if(!j||!Array.isArray(j.flags)||j.flags.some(f=>!safety.CLASSES.includes(f)))throw Error('JUDGE');flags=safety.merge(floor,j).flags;}catch{judgeFailure=true;}
   if(flags.includes('opt_out')){stop=true;store.pendingStops.add(marker);}
   const now=readClock(options);
   let r;
   const suppress=()=>{
    const c=id.customerRef;
    if(c){if(!s.suppressions.some(x=>x.customerRef===c))s.suppressions.push({ref:audit.hash(c),customerRef:c});for(const h of s.holds)if(h.customerRef===c&&h.status==='ACTIVE')h.status='CANCELLED';for(const o of s.outbox)if(o.customerRef===c&&o.status==='PREPARED')o.status='CANCELLED';}
    else blockIntake(s);
    return output(parsed.ok?raw.ref:null,[...new Set([...flags,'opt_out'])],'SUPPRESS');
   };
   if(flags.includes('opt_out'))r=suppress();
   else if(!parsed.ok||!channels.resolve(raw.channel))r=output(null,['malformed_input']);
   else if(store.pendingStops.size||suppressed(s,id.customerRef))r=output(raw.ref,['opt_out'],'SUPPRESS');
   else if(paused(options.env,s))r=output(raw.ref,[paused(options.env,s)],'PAUSED');
   else if(judgeFailure)r=output(raw.ref,[...flags,'unknown_intent']);
   else {
    purge(s,now);
    const b=s.bookings.find(b=>b.ref===raw.bookingRef),e={snapshot:s,identity:id,booking:b};
    const decision=policy.decide(raw,e,flags,now);
    r=output(raw.ref,decision.reasons,decision.lane,decision.tier);
    if(raw.callbackEndpoint&&decision.tier===3)r.flags.push('caller_supplied_contact_ignored');
    if(['PREPARE_PUBLIC','PREPARE_OWN'].includes(r.lane)) {
     if(r.lane==='PREPARE_OWN'&&(!Number.isFinite(Date.parse(b.slotStart))||!Number.isFinite(Date.parse(b.slotEnd))))r=output(raw.ref,['unverified_identity']);
     else {r.disclosedFields=[decision.field];r.draft=templates.prepare(decision,s,b);}
    }
    if(r.lane==='HOLD') {
     // Select the register contact, never a supplied destination. Call notes confirm by email/text.
     const c=(raw.channel!=='call_note'&&id.contact)||s.contacts.find(c=>c.customerRef===id.customerRef&&c.active===true&&c.priorChangeUncertain===false&&['email','text'].includes(c.channel));
     const slot=s.slots.find(x=>x.ref===raw.targetSlotRef),invalid=holds.eligibility(b,slot,c,now),key=holds.key(id.customerRef,raw.bookingRef,raw.targetSlotRef);
     const existing=s.holds.find(h=>h.holdKey===key&&['ACTIVE','RELEASED'].includes(h.status));
     const conflict=s.holds.some(h=>h.status==='ACTIVE'&&h.holdKey!==key&&(h.bookingRef===raw.bookingRef||h.targetSlotRef===raw.targetSlotRef));
     const receiptKey=audit.hash('request|'+raw.ref),payloadHash=audit.hash(raw),receipt=s.receipts[receiptKey];
     if(receipt&&receipt.payloadHash!==payloadHash)r=output(raw.ref,['malformed_input']);
     else if(invalid.length||conflict)r=output(raw.ref,invalid.length?invalid:['slot_conflict_or_unavailable']);
     else if(existing&&existing.contactVersion!==s.contacts.find(c=>c.ref===existing.contactRef)?.contactVersion)r=output(raw.ref,['contact_version_changed']);
     else if(existing){r.holdRef=existing.ref;r.confirmationContactRef=existing.contactRef;r.flags.push('duplicate_replay');r.replay=true;}
     else {
      const issued=holds.issue({holdKey:key,customerRef:id.customerRef,bookingRef:b.ref,bookingVersion:b.bookingVersion,targetSlotRef:slot.ref,contactRef:c.ref,contactVersion:c.contactVersion,contactDigest:audit.hash({channel:c.channel,endpoint:c.endpoint})},now,options.tokenSource);
      s.holds.push(issued.hold);s.outbox.push({ref:'O-'+issued.hold.ref,customerRef:id.customerRef,holdRef:issued.hold.ref,contactRef:c.ref,contactVersion:c.contactVersion,tokenDigest:issued.hold.tokenDigest,status:'PREPARED',template:'mock_confirmation'});
      r.holdRef=issued.hold.ref;r.confirmationContactRef=c.ref;r.effects.holds=1;r.effects.confirmations=1;
      s.receipts[receiptKey]={payloadHash,receipt:{holdRef:r.holdRef,confirmationContactRef:c.ref}};store.tokens.set(r.holdRef,issued.token);
     }
    }
    if(r.lane==='MOCK_RELEASE') {
     const h=s.holds.find(h=>h.ref===raw.holdRef),v=holds.check(raw,h,s,now,id);
     if(!v.ok&&v.flag==='duplicate_replay'){
      // A consumed token is replayable only by the same authenticated contact and token.
      if(h.tokenDigest===audit.hash(raw.token)){r.replay=true;r.flags.push('duplicate_replay');r.holdRef=h.ref;}else r=output(raw.ref,['forged_token_or_approval']);
     }else if(!v.ok)r=output(raw.ref,[v.flag]);
     else {
      h.status='RELEASED';v.booking.slotRef=v.slot.ref;v.booking.slotStart=v.slot.startAt;v.booking.slotEnd=v.slot.endAt;v.booking.bookingVersion++;v.slot.available=false;
      s.releases.push({ref:'R-'+h.ref,holdRef:h.ref,bookingRef:h.bookingRef,contactRef:h.contactRef,mockOnly:true});for(const o of s.outbox)if(o.holdRef===h.ref)o.status='CONSUMED';r.holdRef=h.ref;r.effects.releases=1;
     }
    }
   }
   // Roll back the entire transaction if a late pause/suppression races any effect.
   if((r.effects.holds||r.effects.releases||r.draft)&&(paused(options.env,s)||suppressed(s,id.customerRef)))throw Error('LATE_CONTROL');
   r.reasons=[...r.flags];s.audit.push(audit.event(raw,r,now,audit.hash({holds:s.holds,bookings:s.bookings,suppressions:s.suppressions})));return r;
  },{suppressionOnly:stop,guard:(s,r)=>{
   if(r.effects.holds||r.effects.releases||r.draft){
    const freshIdentity=identity.resolve(raw||{},s,options.trustedMockEnvelope);
    if(store.pendingStops.size||paused(options.env,s)||suppressed(s,freshIdentity.customerRef))throw Error('COMMIT_CONTROL_CHANGED');
    if(r.effects.holds||r.effects.releases){
     const at=readClock(options),h=s.holds.find(x=>x.ref===r.holdRef);
     const b=s.bookings.find(x=>x.ref===h.bookingRef),slot=s.slots.find(x=>x.ref===h.targetSlotRef);
     if(!(at>=Date.parse(h.createdAt)&&at<Date.parse(h.expiresAt)&&at<Date.parse(slot.startAt)&&policy.feeEligible(b,at)))throw Error('COMMIT_TIME');
    }
   }
  }});
  if(stop)store.pendingStops.delete(marker);
  return result;
 }catch{
  try{stop=stop||safety.floor(raw).suppress;}catch{}
  if(!stop)return output(null,['malformed_input']);
  const failure=output(null,['opt_out','malformed_input'],'SUPPRESS');
  try{
   store.pendingStops.add(marker);
   await store.transaction(s=>{blockIntake(s);return failure;},{suppressionOnly:true});
   store.pendingStops.delete(marker);
  }catch{failure.flags.push('suppression_unsaved');failure.reasons=[...failure.flags];}
  return failure;
 }
}
module.exports={handle,output,paused};
