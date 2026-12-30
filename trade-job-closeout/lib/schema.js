'use strict';
const N=require('./normalise'),A=require('./audit'),channels=require('./channels');
const defaultConfig={gate:require('../config/gate.json'),requirements:require('../config/requirements.json'),reasons:require('../config/reasons.json'),'free-text':require('../config/free-text.json')};
const pinnedConfigDigest='f60e14e330e5f6f02a3206606daca96cff2e3a9b5239d19aea227b4c9e8ff468';
const shapes=new Map([
 ['jobs',['jobId','customerId','scopeVersion','type','status']],
 ['tasks',['taskId','jobId','scopeVersion','type','status','partyId','completedAt','note']],
 ['documents',['documentId','jobId','scopeVersion','type','status','partyId','fileRef','completedAt']],
 ['snags',['snagId','jobId','scopeVersion','status','reopened','closedBy','closedAt','description']],
 ['signoffs',['signoffId','jobId','scopeVersion','partyId','decision','signedAt','comment']],
 ['parties',['partyId','role']],['previousClosures',['closureId','jobId','closedAt']]
]);
const feeds=[...shapes.keys()],assertions=new Set(['approval','approved','cleared','closeout','closure','decision','override','ready','reason','reasons','release','released','status','verdict']);
const primary=new Map([['jobs','jobId'],['tasks','taskId'],['documents','documentId'],['snags','snagId'],['signoffs','signoffId'],['parties','partyId'],['previousClosures','closureId']]);
const enums=new Map(defaultConfig['free-text'].fields.filter(f=>f.decision==='PATTERN'&&N.own(f.constraint,'enum')).map(f=>[f.field,f.constraint.enum]));
const enumCodes=new Map([['jobs.type','JOB_TYPE_INVALID'],['jobs.status','JOB_STATUS'],['tasks.type','TASK_TYPE_INVALID'],['tasks.status','TASK_STATUS'],['documents.type','DOCUMENT_TYPE_INVALID'],['documents.status','DOCUMENT_STATUS'],['snags.status','SNAG_STATUS'],['signoffs.decision','SIGNOFF_DECISION'],['parties.role','PARTY_ROLE']]);
const held=new Set(['note','description','comment']);
function configValid(config){return N.object(config)&&A.digest(config)===pinnedConfigDigest&&A.canonical(channels.list())===A.canonical(config.gate.channels);}
function validate(input,config){
 const reasons=new Set(),add=r=>reasons.add(r),facts={root:N.object(input),lists:new Map(),configValid:configValid(config)};
 if(!facts.root)return {facts,reasons:['INPUT_INVALID']};if(!facts.configValid)add('CONFIG_INVALID');
 // Traverse only own members, with bounded depth and node count, including extra subtrees.
 let visited=0;
 function walk(v,context,depth){if(depth>16||++visited>50000){add('LIMIT_EXCEEDED');return;}if(v===null||typeof v!=='object')return;
  if(Array.isArray(v)){const max=context==='jobs'?100:1000;if(v.length>max){add('LIMIT_EXCEEDED');return;}for(let i=0;i<v.length;i++)walk(N.get(v,String(i)),shapes.has(context)?context:'unknown',depth+1);return;}
  const allowed=new Set(context==='root'?['channel',...feeds]:shapes.get(context)||[]);
  for(const k of Object.keys(v)){if(!allowed.has(k))add(assertions.has(k)?'SUBMISSION_ASSERTION':'UNKNOWN_KEY');walk(v[k],context==='root'&&feeds.includes(k)?k:'unknown',depth+1);}
 }
 walk(input,'root',0);
 try{if(N.utf8Length(A.canonical(input))>1048576)add('LIMIT_EXCEEDED');}catch{add('LIMIT_EXCEEDED');}
 if(!channels.list().includes(N.get(input,'channel')))add('CHANNEL_INVALID');
 for(const name of feeds){const raw=N.get(input,name);if(!N.own(input,name)){add('FEED_MISSING');facts.lists.set(name,null);continue;}if(!Array.isArray(raw)){add('FEED_INVALID');facts.lists.set(name,null);continue;}if(raw.length>(name==='jobs'?100:1000)){add('LIMIT_EXCEEDED');facts.lists.set(name,null);continue;}if(name==='jobs'&&raw.length===0)add('JOBS_EMPTY');
  const rows=[];facts.lists.set(name,rows);
  for(let i=0;i<raw.length;i++){const row=N.get(raw,String(i));if(!N.object(row)){add('RECORD_INVALID');rows.push(null);continue;}
   const d={row,valid:new Set(),times:new Map(),ambiguous:false};rows.push(d);
   for(const k of shapes.get(name)){const v=N.get(row,k);let ok=true;
    if(k==='scopeVersion'){ok=N.scope(v);if(!ok)add('SCOPE_INVALID');}
    else if(k==='reopened'){ok=typeof v==='boolean';if(v!==false)add('SNAG_REOPENED');}
    else if(held.has(k)){ok=v===null||typeof v==='string';if(!N.own(row,k))add('FIELD_MISSING');else if(!ok)add('FIELD_INVALID');else if(typeof v==='string'&&[...v].length>2048)add('LIMIT_EXCEEDED');else if(!N.blank(v))add('HELD_TEXT');}
    else if(k.endsWith('At')){const missing=v===undefined||v===null||v==='';const t=N.timestamp(v);ok=!missing&&t!==null;if(missing)add(name==='snags'?'SNAG_CLOSED_AT_MISSING':'TIME_MISSING');else if(t===null)add('TIME_INVALID');if(ok)d.times.set(k,t);}
    else if(k.endsWith('Id')||k==='fileRef'||k==='closedBy'){ok=N.id(v);if(!ok)add(k==='closedBy'&&(v===undefined||v===null||v==='')?'SNAG_CLOSER_MISSING':'ID_INVALID');}
    else {const choices=enums.get(name+'[].'+k),code=enumCodes.get(name+'.'+k);ok=!!choices&&choices.includes(v);if(!ok)add(code||(!N.own(row,k)?'FIELD_MISSING':'FIELD_INVALID'));}
    if(ok)d.valid.add(k);
   }
  }
 }
 return {facts,reasons:[...reasons].sort()};
}
module.exports={defaultConfig,pinnedConfigDigest,configValid,validate,parse:N.parse,shapes,feeds,primary};
