'use strict';
const {ref}=require('./schema'),{hash}=require('./audit');
async function record(command,identity,store){
 if(!identity||identity.authenticated!==true||identity.role!=='support_lead'||identity.actor!=='Priya'||!ref(command?.ref)||!ref(command?.decisionRef)||typeof command.decisionHash!=='string'||!Number.isFinite(command.score)||command.score<0||!['QUEUE','TRIAGE','ESCALATED'].includes(command.tier)||typeof command.reason!=='string'||!command.reason.trim()||command.reason.length>1000)throw Error('correction_unauthorized');
 const original=store.getDecision(command.decisionHash);
 if(!original||original.ref!==command.decisionRef)throw Error('correction_original_missing');
 const correction={kind:'lead_correction',ref:command.ref,actor:identity.actor,originalDigest:command.decisionHash,before:{score:original.score,tier:original.tier},after:{score:command.score,tier:command.tier},reason:command.reason,customerWrites:0,ticketWrites:0};
 correction.digest=hash(correction);const row=await store.appendCorrection(correction);return {...correction,auditHash:row.hash};
}
module.exports={record};
