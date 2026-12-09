'use strict';
const S=require('./schema'),R=require('./register'),A=require('./audit');
async function apply(event,{partition,fact,authenticatePerson,enabled}){
 const denied={ok:false,reason:'AUTO_CLEAR_REJECTED'};
 if(!enabled()||event.actorType!=='person'||event.authenticated!==true||typeof authenticatePerson!=='function'||!S.instant(event.observedAt)||typeof event.reason!=='string'||!event.reason.trim())return denied;
 let actor;try{actor=await authenticatePerson(event,partition.clientRef);}catch{return denied;}
 const canonical=actor&&R.identity(actor.ref,require('../config/identities.json'));
 if(!canonical||R.identity(event.actorRef,require('../config/identities.json'))!==canonical||actor.role!=='authorised_reviewer'||!enabled())return denied;
 const hold=partition.holds.get(fact.ref),proposal=partition.records.get(fact.ref)?.releaseProposal;
 if(!hold||!proposal||proposal.factVersion!==fact.version||!proposal.evidenceHash||event.evidenceHash&&event.evidenceHash!==proposal.evidenceHash)return denied;
 partition.releases.push({ref:'release-'+A.hash([fact.ref,event.observedAt,canonical]),holdRef:hold.ref,actorRef:canonical,authenticatedAt:event.observedAt,releasedAt:event.observedAt,factVersion:fact.version,evidenceHash:proposal.evidenceHash,reason:'Person reviewed evidence'});
 partition.holds.delete(fact.ref);return {ok:true};
}
async function confirm(event,{authenticatePerson,enabled}){
 const proof=event.personConfirmation;if(!S.plain(proof)||!S.ref(proof.actorRef)||!S.instant(proof.confirmedAt)||!S.ref(proof.evidenceRef)||proof.authenticated!==true||!enabled()||typeof authenticatePerson!=='function')return null;
 let actor;try{actor=await authenticatePerson({...proof,actorType:'person'},event.answerClientRef);}catch{return null;}
 const canonical=actor&&R.identity(actor.ref,require('../config/identities.json'));
 if(!canonical||R.identity(proof.actorRef,require('../config/identities.json'))!==canonical||actor.role!=='authorised_reviewer'||!enabled())return null;
 return {actorRef:canonical,confirmedAt:proof.confirmedAt,evidenceRef:proof.evidenceRef};
}
module.exports={apply,confirm};
