'use strict';
const crypto=require('node:crypto'),P=require('./paths'),S=require('./schema'),G=require('./guards'),C=require('./checks'),A=require('./approval'),D=require('./documents'),audit=require('./audit'),{hash,canonical}=require('./snapshot');
const ERRORS=new Set([...C.HOLDS,'RATE_PAIR_MISMATCH','RATE_PRECISION_INSUFFICIENT','RATE_ZERO','UNITS_OUTSIDE_CONTRACT_DATES','PERIOD_SPANS_CYCLES','UNIT_MISMATCH','ADJUSTMENT_AUTHORITY_MISSING','CREDIT_LINK_MISSING','DOCUMENT_VERSION_IMMUTABLE','DEDUCTIONS_EXCEED_GROSS','NUMERIC_GRAMMAR_INVALID','LOCALE_AMBIGUOUS','FORMULA_CELL_PRESENT','SHEET_INCOMPLETE_VIEW','SHEET_MERGED_CELLS','CURRENCY_CODE_NONCANONICAL','BANK_DETAIL_REJECTED','NOT_APPROVED','RESERVATION_EXISTS','RUN_VOIDED','RUN_ALREADY_LOCKED','SELF_APPROVAL','APPROVAL_SIGNATURE_INVALID','APPROVAL_SIGNATURE_MISSING','APPROVAL_TIMESTAMP_STALE','APPROVAL_WORKSPACE_MISMATCH','APPROVAL_APP_MISMATCH','APPROVER_NOT_ALLOWED','APPROVAL_ALREADY_CONSUMED','APPROVAL_TOKEN_STALE','AUTHENTICATION_REQUIRED','SCHEMA_INVALID','ATTACHMENT_HASH_INVALID','PAUSED','UNKNOWN_PATH','TRANSACTIONAL_REPOSITORY_REQUIRED','STORAGE_FAILURE']);
const REFUSALS=new Set(['NOT_APPROVED','RESERVATION_EXISTS','RUN_VOIDED','RUN_ALREADY_LOCKED','SELF_APPROVAL','APPROVAL_SIGNATURE_INVALID','APPROVAL_SIGNATURE_MISSING','APPROVAL_TIMESTAMP_STALE','APPROVAL_WORKSPACE_MISMATCH','APPROVAL_APP_MISMATCH','APPROVER_NOT_ALLOWED','APPROVAL_ALREADY_CONSUMED','APPROVAL_TOKEN_STALE','DOCUMENT_VERSION_IMMUTABLE','AUTHENTICATION_REQUIRED','UNKNOWN_PATH','PAUSED']);
const unique=a=>[...new Set(a)];
function invalidated(run){run.approvedLock=null;run.approverRef=null;run.approvalToken=null;run.approvalSnapshot=null;}
function fail(run,reason,refusal=false){run.reasons=unique([...run.reasons,reason]);if(!refusal&&!REFUSALS.has(reason)){invalidated(run);run.state=C.HOLDS.includes(reason)?'HELD':'REJECTED_TO_HUMAN';}run.audit.push(audit.event('REFUSED',[run.runRef],[run.snapshotHash]));}
function bindings(run){if(!run.bindings.length)return {locks:0,preparerRef:null,attachmentSha256:[],contractVersions:{},providerQuoteRefs:[],secondSourceRefs:[],policyVersion:null,approvedLock:null};const all=run.bindings;return {locks:run.locks,preparerRef:run.preparerRef,attachmentSha256:unique(all.flatMap(b=>b.attachmentSha256)),contractVersions:Object.assign({},...all.map(b=>b.contractVersions)),providerQuoteRefs:unique(all.flatMap(b=>b.providerQuoteRefs)),secondSourceRefs:unique(all.flatMap(b=>b.secondSourceRefs)),policyVersion:all.at(-1).policyVersion,approvedLock:run.approvedLock};}
function result(run,extra={}){const visible=['RELEASED_TO_APPROVAL','APPROVED','DRAFTS_PREPARED'].includes(run.state);return {disposition:run.state,reasons:run.reasons,flags:run.flags,documents:visible?run.documents:[],draftCount:run.draftCount,approvalCount:run.approvalCount,snapshotHash:run.snapshotHash,snapshotBindings:bindings(run),slackCards:visible?run.slackCards:[],drafts:run.drafts,audit:run.audit,modelPrompts:[],...extra};}
function source(run,ctx){const {adapters,policy}=ctx;return {preparerRef:run.preparerRef,participants:unique(run.participants||[]).sort(),contractEdits:run.contracts,sheets:Object.values(run.sheets).map(t=>adapters.currentSheet?.(t.placementRef)||t),contracts:Object.values(run.sheets).map(t=>adapters.currentContract?.(t.placementRef)||adapters.contract(t.placementRef,t.contractVersion)),quotes:run.quotes,secondSource:adapters.secondSource(),policy,parties:Object.values(run.sheets).map(t=>{const p=adapters.placement(t.placementRef),vault=adapters.vault(p.contractorRef);return {placement:p,contractor:adapters.contractor(p.contractorRef),client:adapters.client(p.clientRef),vaultVersion:vault.version,last4:vault.last4,bankUnchanged:!vault.changed,revision:adapters.sourceRevision?.(t.placementRef)??t.revision};})};}
function unchanged(run,ctx){if(!run.snapshotHash)return false;try{return hash(source(run,ctx))===run.snapshotHash;}catch{return false;}}
function checkConfig(ctx,action){return G.paused(ctx.policy,typeof ctx.env==='function'?ctx.env():ctx.env||process.env,action);}
async function dispatch(envelope,ctx={}){
 const reject=reason=>({disposition:'REJECTED_TO_HUMAN',reasons:[reason],flags:[],documents:[],draftCount:0,approvalCount:0,snapshotBindings:{locks:0,preparerRef:null,attachmentSha256:[],contractVersions:{},providerQuoteRefs:[],secondSourceRefs:[],policyVersion:null,approvedLock:null},slackCards:[],drafts:[],audit:[audit.event('REFUSED',[])],modelPrompts:[]});
 if(!P.gate(envelope))return reject('UNKNOWN_PATH');
 const {action}=envelope;if(action!=='void'&&checkConfig(ctx,action))return {...reject('PAUSED'),disposition:'PAUSED'};
 if(!ctx.repo||typeof ctx.repo.transaction!=='function')return reject('TRANSACTIONAL_REPOSITORY_REQUIRED');
 const parsed=S.parse(envelope,ctx.policy);let identity,verified,quotes,response;
 let preError=parsed.errors[0];
 try{
  if(action==='approve'){
   verified=A.verify(envelope.rawBody,envelope.headers,{secret:ctx.signingSecret,now:ctx.clock(),policy:ctx.policy});
   if(canonical(JSON.parse(envelope.rawBody))!==canonical(envelope.payload))throw Error('APPROVAL_SIGNATURE_INVALID');identity=verified.identityRef;
  }else{identity=await ctx.adapters?.authenticateOperator?.(envelope);if(action!=='void')identity=A.resolveIdentity(identity,ctx.policy);if(!S.ref(identity))throw Error('AUTHENTICATION_REQUIRED');}
  if(!preError&&action==='rate_update'&&envelope.path==='rate_fetch'){
   try{response=await ctx.adapters.fetchRates(envelope.payload.requestLegs);quotes=response?.status==='ok'?response.quotes:[];}catch{response={status:'down'};quotes=[];}
  }
 }catch(e){preError=preError||(ERRORS.has(e.message)?e.message:'AUTHENTICATION_REQUIRED');}
 if(!S.ref(envelope.payload?.runRef))return reject(preError||'SCHEMA_INVALID');
 try{return ctx.repo.transaction(tx=>{
  const run=tx.getRun(envelope.payload.runRef),version=run.version;const finish=extra=>{tx.save(run,version);return result(run,extra);};
  if(action!=='void'&&checkConfig(ctx,action)){run.audit.push(audit.event('PAUSED',[run.runRef]));return finish({disposition:'PAUSED'});}
  if(run.state==='VOIDED'){fail(run,'RUN_VOIDED');return finish();}
  if(preError){fail(run,preError,action==='approve'&&preError==='BANK_DETAIL_REJECTED');return finish();}
  const p=envelope.payload;run.audit.push(audit.event('ENTRY',[run.runRef]));
  // Canonical identities persist across replacement sheets, amendments and relocks.
  if(['attach','contract_update','lock'].includes(action)||action==='rate_update'&&envelope.path==='manual_rate_entry')run.participants=unique([...(run.participants||[]),identity]);
  try{
   if(action==='void'){tx.voidRun(run);run.audit.push(audit.event('VOIDED',[run.runRef]));return finish();}
   if(['HELD','REJECTED_TO_HUMAN'].includes(run.state)&&!['attach','contract_update','rate_update','approve','draft','rerun'].includes(action))return finish();
   if(action==='attach'){
    S.sheet(p.timesheet,A.resolveIdentity(p.timesheet?.attestation?.attachedBy,ctx.policy)===identity?p.timesheet.attestation.attachedBy:identity);const t=p.timesheet;let amendment=false;
    if(p.amendment){const a=p.amendment,prior=run.documents.filter(d=>d.ref===a.documentRef).sort((a,b)=>b.version-a.version)[0];if(!prior||prior.placementRef!==t.placementRef||!Number.isSafeInteger(a.newVersion)||a.newVersion!==prior.version+1||!S.ref(a.reasonCode)||t.revision<=(run.sheets[t.placementRef]?.revision||0))throw Error('DOCUMENT_VERSION_IMMUTABLE');run.amendments[t.placementRef]=a.newVersion;amendment=true;}
    run.sheets[t.placementRef]=JSON.parse(JSON.stringify(t));
    if(run.snapshotHash){invalidated(run);if(amendment&&!run.contractRateMismatch&&run.state!=='HELD'&&run.state!=='REJECTED_TO_HUMAN'){run.state='OPEN';run.snapshotHash=null;run.reasons=[];}else fail(run,'SNAPSHOT_CHANGED');}
   }else if(action==='contract_update'){
    const existing=ctx.adapters.contract(p.placementRef,run.sheets[p.placementRef]?.contractVersion||1);if(!existing||!Number.isSafeInteger(p.contractVersion)||p.contractVersion<=existing.contractVersion||!p.changes||typeof p.changes!=='object'||Array.isArray(p.changes))throw Error('SCHEMA_INVALID');
    const c={...existing,...p.changes,pay:{...existing.pay,...p.changes.pay},bill:{...existing.bill,...p.changes.bill},contractVersion:p.contractVersion};S.contract(c,ctx.policy);
    if(['pay','bill','capUnitsPerPeriod','marginFloor','unit'].some(k=>Object.hasOwn(p.changes,k)&&canonical(c[k])!==canonical(existing[k]))){run.contractRateMismatch=true;fail(run,'CONTRACT_RATE_MISMATCH');return finish();}
    S.keys(p.changes,require('../config/contract-edit-fields.json'));run.contracts[p.placementRef]={contractVersion:p.contractVersion,...p.changes};if(run.snapshotHash)fail(run,'SNAPSHOT_CHANGED');
   }else if(action==='rate_update'){
    if(run.snapshotHash){fail(run,'SNAPSHOT_CHANGED');return finish();}
    const manual=envelope.path==='manual_rate_entry';run.quotes=JSON.parse(JSON.stringify(manual?p.legs:quotes||[])).map(q=>({...q,entryMethod:manual?'manual':'provider',...(manual?{enteredBy:identity}:{})}));run.rateStatus=manual?'ok':response?.status||'down';
   }else if(action==='lock'){
    if(run.snapshotHash){fail(run,'RUN_ALREADY_LOCKED');return finish();}
    if(!Array.isArray(p.placementRefs)||!p.placementRefs.length||p.placementRefs.length!==Object.keys(run.sheets).length||p.placementRefs.some(ref=>!run.sheets[ref]||run.sheets[ref].periodRef!==p.periodRef))throw Error('SCHEMA_INVALID');
    run.preparerRef=identity;const assessed=C.assess({run,policy:ctx.policy,now:ctx.clock(),adapters:ctx.adapters,tx});run.flags=assessed.flags;
    if(checkConfig(ctx,'lock')){fail(run,'PAUSED');return finish({disposition:'PAUSED'});}
    if(!assessed.reasons.length)tx.lockRun(run,assessed.bound);run.preparerRef=identity;run.locks++;run.snapshotHash=hash(source(run,ctx));run.approvalSnapshot=run.snapshotHash;
    run.bindings.push({attachmentSha256:assessed.bound.map(b=>b.timesheet.attachment.sha256),contractVersions:Object.fromEntries(assessed.bound.map(b=>[b.placementRef,b.contract.contractVersion])),providerQuoteRefs:run.quotes.map(q=>q.quoteRef).filter(Boolean),secondSourceRefs:ctx.adapters.secondSource().map(q=>q.quoteRef).filter(Boolean),policyVersion:ctx.policy.policyVersion});
    if(assessed.reasons.length){for(const r of assessed.reasons)fail(run,r);return finish();}
    run.approvalToken=crypto.randomBytes(32).toString('hex');run.state='RELEASED_TO_APPROVAL';
    const replace=new Set(assessed.documents.map(d=>d.ref+':'+d.version));run.documents=[...run.documents.filter(d=>!replace.has(d.ref+':'+d.version)),...assessed.documents];
    run.documentLinks={...run.documentLinks,...assessed.documentLinks};run.documentHashes=Object.fromEntries(run.documents.map(d=>[d.ref+':'+d.version,hash({document:d,link:run.documentLinks[d.ref+':'+d.version]||{}})]));
    run.slackCards=assessed.documents.filter(d=>d.type==='client_invoice').map(d=>D.slackCard(d,ctx.adapters.client(d.clientRef),ctx.clock()));run.audit.push(audit.event('LOCKED',[run.runRef],[run.snapshotHash]));return finish({approvalToken:run.approvalToken});
   }else if(action==='approve'){
    if(!run.approvalToken)throw Error('APPROVAL_TOKEN_STALE');
    if(run.snapshotHash&&!unchanged(run,ctx)){fail(run,'SNAPSHOT_CHANGED');return finish();}
    A.consume(tx,run,verified);run.audit.push(audit.event('APPROVED',[run.runRef],[run.snapshotHash]));
   }else if(action==='draft'||action==='rerun'){
    if(action==='rerun')return finish();
    if(!run.approvedLock||run.approvalSnapshot!==run.snapshotHash||!['APPROVED','DRAFTS_PREPARED'].includes(run.state)){fail(run,'NOT_APPROVED');return finish();}
    if(!unchanged(run,ctx)){fail(run,'SNAPSHOT_CHANGED');return finish();}
    const maxVersions=new Map();for(const d of run.documents)maxVersions.set(d.ref,Math.max(maxVersions.get(d.ref)||0,d.version));let reserved=0;
    const candidate=ctx.adapters.coverStub?.(),covered=G.cover(candidate===undefined?G.FALLBACK:candidate);if(covered.replaced)run.flags=unique([...run.flags,'COVER_REPLACED']);
    if(new Set(run.documents.map(d=>d.ref+':'+d.version)).size!==run.documents.length)throw Error('SNAPSHOT_CHANGED');
    // Validate the entire immutable set before the first reservation.
    for(const original of run.documents)if(run.documentHashes?.[original.ref+':'+original.version]!==hash({document:original,link:run.documentLinks?.[original.ref+':'+original.version]||{}}))throw Error('SNAPSHOT_CHANGED');
    const pending=run.documents.filter(d=>d.version===maxVersions.get(d.ref)).map(original=>{const doc=D.render(original.type,{...original,cover:covered.text}),artifactHash=hash(doc);return {doc,link:run.documentLinks?.[doc.ref+':'+doc.version]||{},artifactHash,draft:G.egress('draft',{documentRef:doc.ref,version:doc.version,artifactHash,cover:covered.text})};});
    const accepted=tx.reserveDocuments(run,pending,()=>{if(checkConfig(ctx,'draft'))throw Error('PAUSED');if(!unchanged(run,ctx))throw Error('SNAPSHOT_CHANGED');});
    for(const {doc,artifactHash,draft} of accepted){reserved++;run.draftCount++;run.drafts.push(draft);run.audit.push(audit.event('RESERVED',[run.runRef,doc.ref],[artifactHash]));}
    if(!reserved)fail(run,'RESERVATION_EXISTS');run.state='DRAFTS_PREPARED';
   }
  }catch(e){fail(run,ERRORS.has(e.message)?e.message:'SCHEMA_INVALID');}
  return finish();
 });}catch{return reject('STORAGE_FAILURE');}
}
module.exports={dispatch,bindings,result,ERRORS,unchanged};
