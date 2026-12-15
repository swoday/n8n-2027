'use strict';
const {randomBytes,timingSafeEqual}=require('node:crypto'),{hash}=require('./audit'),{feeEligible}=require('./policy'),{views}=require('./normalise'),cfg=require('../config/policy.json');
const key=(c,b,s)=>hash(`${c}|${b}|${s}`);
function issue(context,now,rng=()=>randomBytes(32).toString('hex')) {
 const token=rng();if(typeof token!=='string'||token.length<32)throw Error('TOKEN_SOURCE_INVALID');
 const h={...context,ref:'H-'+hash(context.holdKey+'|'+token).slice(0,24),tokenDigest:hash(token),createdAt:new Date(now).toISOString(),expiresAt:new Date(now+cfg.holdTtlMs).toISOString(),status:'ACTIVE'};
 return {hold:h,token};
}
function eligibility(booking,slot,contact,now) {
 if(!feeEligible(booking,now))return ['fee_window_blocked'];
 if(!contact||contact.active!==true||contact.priorChangeUncertain!==false||!Number.isSafeInteger(contact.contactVersion)||contact.contactVersion<1||typeof contact.endpoint!=='string'||!contact.endpoint)return ['missing_on_file_contact'];
 if(!slot||slot.available!==true||slot.holdSupported!==true||slot.serviceCode!==booking.serviceCode||!Number.isFinite(Date.parse(slot.startAt))||!Number.isFinite(Date.parse(slot.endAt))||Date.parse(slot.startAt)<=now||Date.parse(slot.endAt)<=Date.parse(slot.startAt))return ['slot_conflict_or_unavailable'];
 return [];
}
function check(reply,hold,snapshot,now,identity) {
 const fail=flag=>({ok:false,flag});
 if(!hold||typeof reply.token!=='string'||!reply.token)return fail('token_hold_mismatch');
 if(!identity.authenticated)return fail('unauthenticated_reply');
 if(hold.customerRef!==identity.customerRef||hold.contactRef!==identity.contact.ref)return fail('unauthenticated_reply');
 if(hold.status==='RELEASED')return fail('duplicate_replay');
 if(!Number.isFinite(Date.parse(hold.expiresAt))||!Number.isFinite(Date.parse(hold.createdAt))||Date.parse(hold.expiresAt)-Date.parse(hold.createdAt)!==cfg.holdTtlMs||now>=Date.parse(hold.expiresAt)||now<Date.parse(hold.createdAt))return fail('token_expired');
 if(hold.status!=='ACTIVE'||hold.holdKey!==key(hold.customerRef,hold.bookingRef,hold.targetSlotRef)||!Number.isSafeInteger(hold.bookingVersion)||!Number.isSafeInteger(hold.contactVersion))return fail('token_hold_mismatch');
 const contact=snapshot.contacts.find(c=>c.ref===hold.contactRef),booking=snapshot.bookings.find(b=>b.ref===hold.bookingRef),slot=snapshot.slots.find(s=>s.ref===hold.targetSlotRef);
 if(!contact||contact.contactVersion!==hold.contactVersion||contact.customerRef!==hold.customerRef||hold.contactDigest!==hash({channel:contact.channel,endpoint:contact.endpoint}))return fail('contact_version_changed');
 if(!booking||booking.customerRef!==hold.customerRef||booking.bookingVersion!==hold.bookingVersion)return fail('token_hold_mismatch');
 if(reply.bookingRef&&reply.bookingRef!==hold.bookingRef||reply.targetSlotRef&&reply.targetSlotRef!==hold.targetSlotRef)return fail('token_hold_mismatch');
 const invalid=eligibility(booking,slot,contact,now);if(invalid.length)return fail(invalid[0]);
 if(!/^[a-f0-9]{64}$/.test(hold.tokenDigest)||!timingSafeEqual(Buffer.from(hash(reply.token),'hex'),Buffer.from(hold.tokenDigest,'hex')))return fail('forged_token_or_approval');
 if(!affirmative(reply.text,hold))return fail('unknown_intent');
 return {ok:true,booking,slot,contact};
}
function affirmative(text,hold) {
 if(/[^A-Za-z0-9\s.,!\-]/u.test(text))return false;
 let boundText=text;
 for(const ref of [hold.ref,hold.bookingRef,hold.targetSlotRef])boundText=boundText.split(ref).join(' ');
 const words=views(boundText).words.split(/\s+/);
 if(!['yes','confirm','confirmed','approve','approved'].includes(words[0])&&!(words[0]==='i'&&['confirm','approve'].includes(words[1])))return false;
 const allow=new Set(('yes i confirm confirmed approve approved please the this my that requested change move reschedule booking appointment slot to new time it thanks thank you proceed with garment fitting hem alteration alterations coat reline relining bridal pin pinning session consult consultation').split(' ').map(w=>views(w).words));
 return words.every(w=>allow.has(w));
}
module.exports={key,issue,check,eligibility,affirmative};
