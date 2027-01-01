'use strict';
const N=require('./normalise'),S=require('./schema'),H=require('./sha256'),channels=require('./channels');
const gate=require('../config/gate.json'),req=require('../config/requirements.json');
const configDigest=H.text(N.canonical({gate,requirements:req,reasons:require('../config/reasons.json'),'free-text':require('../config/free-text.json'),channels:require('../config/channels.json')}));
const hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
function run(validated,runtime){
 const out=new Set(validated.findings),v=validated.value,r=N.object(runtime)?runtime:{},feeds=validated.feeds;
 if(out.has('INPUT_INVALID')||out.has('JSON_INVALID')||out.has('DUPLICATE_KEY')&&!N.object(v))return [...out].sort();
 const add=x=>{out.add(x);validated.findings=[...out].sort();},val=N.get;
 const id=x=>{const n=N.id(x);if(n===null)add('ID_INVALID');return n;};
 const integer=(x,min=1,max=9007199254740991)=>{if(!N.integer(x,min,max)){add('INTEGER_INVALID');return null;}return x;};
 const size=x=>{if(!req.sizes.includes(x)){add('SIZE_INVALID');return null;}return x;};
 const clock=N.time(val(r,'trustedNow'));
 const time=x=>{if(x===undefined||x===null||x===''){add('TIME_MISSING');return null;}const t=N.time(x);if(t===null)add('TIME_INVALID');else if(clock!==null&&t>clock)add('TIME_FUTURE');return t;};
 const checksum=x=>{if(x===undefined||x===null||x===''){add('CHECKSUM_MISSING');return null;}if(!hex(x)){add('CHECKSUM_INVALID');return null;}return x;};
 const held=(row,key)=>{if(N.own(row,key)&&!N.blank(val(row,key)))add('HELD_TEXT');};
 if(val(r,'gateEnabled')!==true||gate.gateEnabled!==true)add('GATE_DISABLED');
 const runtimeKeys=['gateEnabled','trustedNow','fileBytes','expectedManifest','ref','sourceDigest','configDigest','harnessFault','previousHash'];
 if(!N.object(runtime)||Object.keys(r).some(k=>!runtimeKeys.includes(k))||clock===null||typeof val(r,'ref')!=='string'||!r.ref||!hex(val(r,'sourceDigest'))||val(r,'configDigest')!==configDigest||!['NONE','ENGINE_THROW','OUTPUT_TAMPER','AUDIT_FAIL'].includes(val(r,'harnessFault'))||!(val(r,'previousHash')===null||hex(val(r,'previousHash')))||gate.schemaVersion!=='print-proof-v1'||gate.maxRecordsPerFeed!==500||gate.maxFileBytes!==1048576||gate.maxAuditReceipts!==200||req.integerMax!==9007199254740991||req.integerMin!==1)add('CONFIG_INVALID');
 if(val(v,'schemaVersion')!=='print-proof-v1')add('FIELD_INVALID');
 const target=id(val(v,'jobId'));if(!channels.list().includes(val(v,'channel')))add('UNKNOWN_CHANNEL');else if(!channels.allowedForReady(val(v,'channel')))add('GATE_DISABLED');
 const rows={},maps={};
 const specs={jobs:['jobId','customerId'],files:['id','jobId','headRevisionId','uploadedBy'],approvals:['approvalId','fileId','jobId','approverId'],releases:['releaseId','jobId','fileId','releasedBy'],staff:['staffId']};
 for(const f of Object.keys(specs)){
  rows[f]=[];maps[f]=new Map();if(feeds[f]===null)continue;
  for(const raw of feeds[f]||[]){const row={raw};for(const k of specs[f])row[k]=id(val(raw,k));
   const key=row[specs[f][0]];if(key!==null){if(maps[f].has(key))add('DUPLICATE_KEY');else maps[f].set(key,row);}
   if(f==='jobs'||f==='approvals'){row.orderVersion=integer(val(raw,'orderVersion'));row.quantity=integer(val(raw,'quantity'));row.size=size(val(raw,'size'));}
   if(f==='files'){row.checksum=checksum(val(raw,'sha256Checksum'));row.createdTime=time(val(raw,'createdTime'));row.modifiedTime=time(val(raw,'modifiedTime'));if(row.createdTime!==null&&row.modifiedTime!==null&&row.createdTime>row.modifiedTime)add('FILE_TIME_ORDER');held(raw,'description');}
   if(f==='approvals'){row.checksum=checksum(val(raw,'approvedChecksum'));row.approvedAt=time(val(raw,'approvedAt'));const rev=val(raw,'approvedRevisionId');if(rev===undefined||rev===null||rev===''){add('REVISION_MISSING');row.revision=null;}else row.revision=id(rev);held(raw,'comment');}
   if(f==='releases')row.releasedAt=time(val(raw,'releasedAt'));
   rows[f].push(row);
  }
 }
 held(val(v,'properties'),'note');
 const jobs=target===null?[]:rows.jobs.filter(x=>x.jobId===target),files=target===null?[]:rows.files.filter(x=>x.jobId===target),approvals=target===null?[]:rows.approvals.filter(x=>x.jobId===target);
 const job=jobs.length===1?jobs[0]:null,file=files.length===1?files[0]:null,approval=approvals.length===1?approvals[0]:null;
 if(target!==null&&feeds.jobs!==null&&jobs.length===0)add('RECORD_MISSING');
 if(target!==null&&feeds.files!==null&&files.length!==1){add('FILE_COUNT');if(files.length>1)add('CONFLICTING_HISTORY');}
 if(target!==null&&feeds.approvals!==null&&approvals.length!==1){add('APPROVAL_COUNT');if(approvals.length>1)add('CONFLICTING_HISTORY');}
 if(job&&val(job.raw,'status')!=='open')add('JOB_NOT_OPEN');
 for(const x of rows.jobs)if(x!==job&&!req.jobStatuses.includes(val(x.raw,'status')))add('FIELD_INVALID');
 if(file){if(val(file.raw,'mimeType')!=='application/pdf')add('MIME_UNSUPPORTED');if(val(file.raw,'trashed')!==false)add('FILE_TRASHED');}
 if(approval){for(const [key,good,reason]of [['decision','approved','DECISION_UNAPPROVED'],['state','active','APPROVAL_INACTIVE'],['channel','approval_form','APPROVAL_CHANNEL']])if(val(approval.raw,key)!==good)add(reason);}
 // Structural enum checks for context objects do not impose target eligibility.
 for(const x of rows.files)if(!files.includes(x)){if(!req.mimeTypes.includes(val(x.raw,'mimeType'))||typeof val(x.raw,'trashed')!=='boolean')add('FIELD_INVALID');}
 for(const x of rows.approvals)if(!approvals.includes(x)){if(!req.approvalDecisions.includes(val(x.raw,'decision'))||!req.approvalStates.includes(val(x.raw,'state'))||!req.approvalChannels.includes(val(x.raw,'channel')))add('FIELD_INVALID');}
 const customers=new Set(rows.jobs.map(x=>x.customerId).filter(x=>x!==null));
 const resolve=(key,feed)=>{if(key===null||feeds[feed]===null)return null;if(!maps[feed].has(key)){add('ORPHAN_RECORD');return null;}return maps[feed].get(key);};
 for(const f of ['files','approvals','releases'])for(const x of rows[f])resolve(x.jobId,'jobs');
 for(const x of rows.files)if(x.uploadedBy!==null&&feeds.staff!==null&&feeds.jobs!==null&&!maps.staff.has(x.uploadedBy)&&!customers.has(x.uploadedBy))add('ORPHAN_RECORD');
 for(const f of ['approvals','releases'])for(const x of rows[f]){const linked=resolve(x.fileId,'files');if(linked&&linked.jobId!==null&&x.jobId!==null&&linked.jobId!==x.jobId)add('CROSS_LIST_MISMATCH');if(f==='releases')resolve(x.releasedBy,'staff');}
 if(job&&approval){for(const [k,reason]of [['orderVersion','ORDER_VERSION_MISMATCH'],['quantity','QUANTITY_MISMATCH'],['size','SIZE_MISMATCH']])if(job[k]!==null&&approval[k]!==null&&job[k]!==approval[k])add(reason);if(job.customerId!==null&&approval.approverId!==null&&job.customerId!==approval.approverId)add('APPROVER_MISMATCH');}
 if(file&&approval){
  if(file.uploadedBy!==null&&approval.approverId!==null&&file.uploadedBy===approval.approverId)add('UPLOADER_SAME_AS_APPROVER');
  const linked=approval.fileId===null?null:maps.files.get(approval.fileId);
  if(linked&&linked.jobId===approval.jobId&&linked===file&&file.headRevisionId!==null&&approval.revision!==null&&file.headRevisionId!==approval.revision)add('REVISION_MISMATCH');
  if(approval.approvedAt!==null&&[file.createdTime,file.modifiedTime].some(t=>t!==null&&approval.approvedAt<=t))add('APPROVAL_TIME_ORDER');
 }
 const bytes=new Map(),badBytes=new Set(),rawBytes=val(r,'fileBytes');let invalidBytes=false;
 if(rawBytes!==undefined&&(!Array.isArray(rawBytes)||rawBytes.length>500)){add('BYTES_INVALID');invalidBytes=true;}
 else if(Array.isArray(rawBytes))for(const x of rawBytes){const key=N.id(val(x,'fileId')),b=val(x,'bytes');if(!N.object(x)||Object.keys(x).some(k=>!['fileId','bytes'].includes(k))||key===null||!Array.isArray(b)||b.length>1048576||Array.from(b).some(n=>!N.integer(n,0,255))){add('BYTES_INVALID');if(key)badBytes.add(key);else invalidBytes=true;continue;}if(bytes.has(key)){add('BYTES_INVALID');badBytes.add(key);}else bytes.set(key,b);}
 if(file&&file.id!==null&&!invalidBytes&&!badBytes.has(file.id)){if(!bytes.has(file.id))add('BYTES_MISSING');else{const hash=H.bytes(bytes.get(file.id));if(file.checksum!==null&&hash!==file.checksum)add('FILE_CHECKSUM_MISMATCH');if(approval&&approval.checksum!==null&&hash!==approval.checksum)add('APPROVED_CHECKSUM_MISMATCH');}}
 const times=approvals.map(x=>x.approvedAt).filter(x=>x!==null),cut=times.length?Math.min(...times):null;
 for(const release of rows.releases)if(target!==null&&release.jobId===target&&cut!==null){if(release.releasedAt===null||release.releasedAt>=cut)add('SUPERSEDED_OR_UNORDERED');else if(approval)add('PRIOR_RELEASE');}
 const manifest=val(v,'laterEventsManifest'),expected=val(r,'expectedManifest');
 const manifestFeeds=['jobs','files','approvals','releases','staff','events'];
 if(!N.object(expected)||!N.object(val(expected,'feeds'))||!Array.isArray(val(expected,'events'))||expected.events.length>500||['coverageStart','cutoff','capturedAt'].some(k=>N.time(val(expected,k))===null)||manifestFeeds.some(f=>{const c=val(val(expected,'feeds'),f);return !N.object(c)||val(c,'complete')!==true||!N.integer(val(c,'count'),0,500);})){add('MANIFEST_INCOMPLETE');}
 if(N.object(manifest)){
  try{if(!N.object(expected)||N.canonical(manifest)!==N.canonical(expected))add('MANIFEST_INCOMPLETE');}catch{add('MANIFEST_INCOMPLETE');}
  const coverage=time(val(manifest,'coverageStart')),cutoff=time(val(manifest,'cutoff')),captured=time(val(manifest,'capturedAt'));
  if(clock===null||cutoff!==clock||captured!==clock||coverage===null||cut!==null&&coverage>cut)add('MANIFEST_INCOMPLETE');
  const mf=val(manifest,'feeds'),ev=val(manifest,'events');
  if(!N.object(mf)||Object.keys(mf).sort().join(',')!=='approvals,events,files,jobs,releases,staff')add('MANIFEST_INCOMPLETE');
  for(const f of manifestFeeds){const c=val(mf,f),count=val(c,'count'),arr=f==='events'?ev:val(v,f);if(!N.object(c)||val(c,'complete')!==true||!N.integer(count,0,500)||feeds[f]!==null&&(!Array.isArray(arr)||count!==arr.length))add('MANIFEST_INCOMPLETE');if(N.object(c)){integer(count,0,500);if(typeof val(c,'complete')!=='boolean')add('FIELD_INVALID');}}
  if(!Array.isArray(ev)||ev.length>500){add('FEED_INVALID');add('MANIFEST_INCOMPLETE');}
  else{const ids=new Set(),selfCount=approval?ev.filter(raw=>val(raw,'kind')==='approval'&&N.id(val(raw,'recordId'))===approval.approvalId).length:0;for(const raw of ev){if(raw===null||raw===undefined){add('RECORD_MISSING');continue;}if(!N.object(raw)){add('RECORD_INVALID');continue;}
   const eid=id(val(raw,'eventId')),jid=id(val(raw,'jobId')),rid=id(val(raw,'recordId')),kind=val(raw,'kind'),status=val(raw,'status');
   if(eid!==null){if(ids.has(eid))add('DUPLICATE_KEY');ids.add(eid);}
   if(!req.journalKinds.includes(kind)||!req.journalStatuses.includes(status))add('FIELD_INVALID');
   const t={};for(const k of ['startedAt','createdTime','modifiedTime'])t[k]=time(val(raw,k));
   resolve(jid,'jobs');const feed=new Map([['file','files'],['approval','approvals'],['release','releases'],['order_change','jobs']]).get(kind),child=feed?resolve(rid,feed):null;
   if(child){if(jid!==null&&child.jobId!==null&&jid!==child.jobId)add('CONFLICTING_HISTORY');const compare=kind==='file'?[['createdTime','createdTime'],['modifiedTime','modifiedTime']]:kind==='approval'?[['modifiedTime','approvedAt']]:kind==='release'?[['modifiedTime','releasedAt']]:[];for(const [a,b]of compare)if(t[a]!==null&&child[b]!==null&&t[a]!==child[b])add('CONFLICTING_HISTORY');}
   const self=approval&&kind==='approval'&&rid!==null&&rid===approval.approvalId,ts=Object.values(t);
   const excluded=self&&selfCount===1&&status==='active'&&approval.approvedAt!==null&&ts.every(n=>n!==null&&n<=approval.approvedAt);
   if(self&&!excluded||target!==null&&jid===target&&!excluded&&(ts.some(n=>n===null)||cut!==null&&ts.some(n=>n>=cut)))add('SUPERSEDED_OR_UNORDERED');
  }}
 }
 return [...out].sort();
}
module.exports={run,hex};
