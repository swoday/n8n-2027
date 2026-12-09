'use strict';
const {fill}=require('./draft');
exports.prepare=(jobs,context)=>{
 const result={prepared:[],excluded:[],error:null};if(context.paused!=='false'){result.error='PAUSED';return result;}
 if(!Array.isArray(jobs)){result.error='ASK_CONFIG_ERROR';return result;}
 const profiles=context.profiles.profiles,optOuts=new Set(context.optOuts.optOuts.map(x=>x.toLowerCase()));const unique=new Map();
 for(const raw of jobs){
  // Deliberate projection: no outcome, stars or sentiment may enter this branch.
  const job={ref:raw.ref,profileId:raw.profileId,completed:raw.completed,email:raw.email};const p=profiles.find(x=>x.profileId===job.profileId&&x.active);
  if(!p||typeof job.ref!=='string'||!job.ref||!/^[\w-]{1,120}$/.test(job.ref)||typeof job.completed!=='boolean'||!p.siteName||!p.businessName||!/^https:\/\//.test(p.reviewLink)||!p.optOutContact||!context.templates.ask){result.error='ASK_CONFIG_ERROR';break;}
  if(unique.has(job.ref)){if(JSON.stringify(unique.get(job.ref).job)!==JSON.stringify(job))result.error='ASK_CONFIG_ERROR';continue;}
  unique.set(job.ref,{job,p});
 }
 if(result.error)return result;
 for(const {job,p} of unique.values()){
  if(!job.completed)continue;
  if(!job.email||typeof job.email!=='string'||!/^\S+@[^\s@]+\.[a-z]{2,}$/i.test(job.email)){result.excluded.push({ref:job.ref,reason:'NO_EMAIL'});continue;}
  if(optOuts.has(job.email.toLowerCase())){result.excluded.push({ref:job.ref,reason:'EMAIL_OPT_OUT'});continue;}
  const body=fill(context.templates.ask.body,p),subject=fill(context.templates.ask.subject,p);
  const forbidden=/discount|\bfree\b|voucher|prize|\bwin\b|5 stars|five stars|leave us a good/i;
  if(forbidden.test(body)||!/opt out/i.test(body)||[...body.matchAll(/{{.*?}}/g)].length||(context.staff.staff||[]).some(s=>[s.name,...s.aliases].some(n=>new RegExp('\\b'+n+'\\b','i').test(body)))){result.error='ASK_CONFIG_ERROR';result.prepared=[];return result;}
  result.prepared.push({ref:job.ref,profileId:job.profileId,channel:'email',to:job.email,subject,body,status:'pending_approval',requiresHuman:true});
 }
 return result;
};
