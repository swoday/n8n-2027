'use strict';
const crypto=require('node:crypto');
function verify(rawBody,headers,{secret,now,policy}){
 const ts=headers?.['x-slack-request-timestamp'],sig=headers?.['x-slack-signature'];
 if(!sig||!ts)throw Error('APPROVAL_SIGNATURE_MISSING');if(typeof secret!=='string'||secret.length<16||typeof rawBody!=='string'||!/^v0=[a-f0-9]{64}$/.test(sig)||!/^\d+$/.test(ts))throw Error('APPROVAL_SIGNATURE_INVALID');
 if(Math.abs(Date.parse(now)/1000-Number(ts))>policy.slack.maxTimestampAgeSeconds)throw Error('APPROVAL_TIMESTAMP_STALE');
 const want='v0='+crypto.createHmac('sha256',secret).update('v0:'+ts+':'+rawBody).digest('hex');if(!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(want)))throw Error('APPROVAL_SIGNATURE_INVALID');
 let e;try{e=JSON.parse(rawBody);}catch{throw Error('APPROVAL_SIGNATURE_INVALID');}
 if(e.workspaceId!==policy.slack.workspaceId)throw Error('APPROVAL_WORKSPACE_MISMATCH');if(e.appId!==policy.slack.appId)throw Error('APPROVAL_APP_MISMATCH');
 const identity=policy.approvers.identities.find(i=>i.slackUserIds.includes(e.userId));if(!identity||!policy.approvers.allowListedApprovers.includes(identity.identityRef))throw Error('APPROVER_NOT_ALLOWED');
 if(e.actionId!=='approve_run'||typeof e.nonce!=='string'||!e.nonce||typeof e.approvalToken!=='string')throw Error('APPROVAL_TOKEN_STALE');
 return {...e,identityRef:identity.identityRef};
}
function resolveIdentity(ref,policy){return policy.approvers.identities.find(i=>i.identityRef===ref||i.slackUserIds.includes(ref))?.identityRef||null;}
function consume(tx,run,event){if(event.identityRef===run.preparerRef||(run.participants||[]).includes(event.identityRef))throw Error('SELF_APPROVAL');if(event.runRef!==run.runRef||event.approvalToken!==run.approvalToken||run.approvalSnapshot!==run.snapshotHash||!run.snapshotHash)throw Error('APPROVAL_TOKEN_STALE');if(run.approvedLock||run.state==='APPROVED'||run.state==='DRAFTS_PREPARED')throw Error('APPROVAL_ALREADY_CONSUMED');if(run.state!=='RELEASED_TO_APPROVAL')throw Error('APPROVAL_TOKEN_STALE');tx.approveCAS(run,event);run.approvedLock=run.locks;run.approvalCount++;run.approverRef=event.identityRef;run.state='APPROVED';}
module.exports={verify,consume,resolveIdentity};
