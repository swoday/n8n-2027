'use strict';
const N=require('./normalise'),S=require('./schema');
function run(facts,options={}){
 if(!facts.root)return ['INPUT_INVALID'];const reasons=new Set(),add=r=>reasons.add(r),L=facts.lists,now=N.timestamp(options.trustedNow),indexes=new Map();
 const valid=(d,k)=>!!d&&d.valid.has(k),value=(d,k)=>valid(d,k)?d.row[k]:undefined;
 for(const name of S.feeds){const rows=L.get(name);if(rows===null){indexes.set(name,null);continue;}const map=new Map(),pk=S.primary.get(name);for(const d of rows||[]){const id=value(d,pk);if(id!==undefined){if(!map.has(id))map.set(id,[]);map.get(id).push(d);}if(d)for(const t of d.times.values())if(now!==null&&t>now)add('TIME_FUTURE');}for(const group of map.values())if(group.length>1){add('DUPLICATE_KEY');for(const d of group)d.ambiguous=true;}indexes.set(name,map);}
 const jobs=indexes.get('jobs'),parties=indexes.get('parties'),one=(m,id)=>m&&m.has(id)&&m.get(id).length===1?m.get(id)[0]:null;
 function resolve(d,k,map,orphan){const id=value(d,k);if(id===undefined||!map)return null;if(!map.has(id)){add(orphan);return null;}return one(map,id);}
 const eligible=role=>role==='crew'||role==='subcontractor';
 const time=(d,k)=>d&&d.times.has(k)&&now!==null&&d.times.get(k)<=now?d.times.get(k):null;
 const jobActive=jobs&&jobs.size>0;
 for(const name of S.feeds)for(const d of L.get(name)||[]){if(!d)continue;const r=d.row;
  if(name==='jobs'){
   if(N.get(r,'status')!=='field_complete')add('JOB_STATUS');if(N.get(r,'status')==='closed')add('PREVIOUSLY_CLOSED');
   const p=resolve(d,'customerId',parties,'ORPHAN_PARTY');if(p&&valid(p,'role')&&p.row.role!=='customer')add('PARTY_ROLE');
  }
  if(name==='tasks'&&N.get(r,'status')!=='complete')add('TASK_STATUS');
  if(name==='documents'&&N.get(r,'status')==='missing')add('DOCUMENT_MISSING');
  if(name==='snags'&&N.get(r,'status')!=='closed')add('SNAG_STATUS');
  if(name==='signoffs'){
   if(N.get(r,'decision')!=='accepted')add('SIGNOFF_DECISION');if(N.get(r,'decision')==='withdrawn')add('SIGNOFF_WITHDRAWN');if(N.get(r,'decision')==='disputed')add('SIGNOFF_DISPUTED');
  }
  if(name==='jobs'||name==='parties')continue;
  const j=jobActive?resolve(d,'jobId',jobs,'ORPHAN_RECORD'):null;
  if(j&&!d.ambiguous&&valid(d,'scopeVersion')&&valid(j,'scopeVersion')&&r.scopeVersion!==j.row.scopeVersion)add('SCOPE_MISMATCH');
  const p=resolve(d,name==='snags'?'closedBy':'partyId',parties,'ORPHAN_PARTY');
  if(p&&valid(p,'role')){if((name==='tasks'||name==='documents')&&!eligible(p.row.role))add('PARTY_ROLE');if(name==='snags'&&!eligible(p.row.role))add('SNAG_CLOSER_ROLE');if(name==='signoffs'&&p.row.role!=='customer')add('SIGNER_INVALID');}
  if(name==='signoffs'&&j&&!d.ambiguous&&valid(d,'partyId')&&valid(j,'customerId')&&r.partyId!==j.row.customerId)add('SIGNER_INVALID');
  if(name==='previousClosures'&&j)add('PREVIOUSLY_CLOSED');
 }
 const files=new Set();for(const d of L.get('documents')||[])if(valid(d,'fileRef')){if(files.has(d.row.fileRef))add('FILE_REF_REUSED');files.add(d.row.fileRef);}
 if(jobActive)for(const group of jobs.values()){
  if(group.length!==1)continue;const j=group[0],id=j.row.jobId;
  const associated=name=>(L.get(name)||[]).filter(d=>valid(d,'jobId')&&d.row.jobId===id);
  // An unidentifiable row might supply the missing type; absence then is unknowable.
  const absenceSafe=(name,type)=>L.get(name)!==null&&(L.get(name)||[]).every(d=>d&&valid(d,'jobId')&&(d.row.jobId!==id||valid(d,S.primary.get(name))&&!d.ambiguous&&(!type||valid(d,'type'))));
  if(valid(j,'type')){const req=N.get(S.defaultConfig.requirements.jobTypes,j.row.type);if(req){for(const [name,types,code]of [['tasks',req.requiredTasks,'TASK_REQUIRED_MISSING'],['documents',req.requiredDocuments,'DOCUMENT_REQUIRED_MISSING']])if(absenceSafe(name,true))for(const type of types)if(!associated(name).some(d=>d.row.type===type))add(code);}}
  if(absenceSafe('signoffs',false)&&associated('signoffs').length===0)add('SIGNOFF_MISSING');
  const docs=associated('documents');for(const d of docs){if(d.ambiguous||!valid(d,'scopeVersion')||!valid(d,'type')||!valid(d,'status')||d.row.status==='present')continue;const companions=docs.filter(x=>!x.ambiguous&&valid(x,'scopeVersion')&&valid(x,'type')&&x.row.scopeVersion===d.row.scopeVersion&&x.row.type===d.row.type);if(companions.every(x=>valid(x,'status'))&&!companions.some(x=>x.row.status==='present'))add('DOCUMENT_PRESENT_MISSING');}
  const signs=associated('signoffs'),decisions=new Set(signs.filter(d=>valid(d,'decision')).map(d=>d.row.decision));if(decisions.size>1)add('SIGNOFF_CONFLICT');
  if(associated('previousClosures').length>1)add('REPEATED_CLOSURE');
  let comparable=['tasks','documents','snags'].every(name=>absenceSafe(name,false)),latest=-Infinity;
  for(const name of ['tasks','documents','snags'])for(const d of associated(name)){const t=time(d,name==='snags'?'closedAt':'completedAt');if(t===null||d.ambiguous)comparable=false;else latest=Math.max(latest,t);}
  if(comparable)for(const d of signs){const t=time(d,'signedAt');if(!d.ambiguous&&t!==null&&t<=latest)add('SIGNOFF_TIME');}
 }
 return [...reasons].sort();
}
module.exports={run};
