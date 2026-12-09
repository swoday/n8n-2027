#!/usr/bin/env node
'use strict';
const {performance}=require('node:perf_hooks'),{load}=require('../lib/config'),{process:processReview}=require('../lib/route'),{persist}=require('../lib/queue');
async function main(){const config=load();config.profiles.profiles=[];config.facts.profiles={};config.staff.staff=[];const base=require('../tests/fixtures/inputs.json').reviews[0];
 for(let i=0;i<15;i++){const profileId='agency-'+i,phone='01632 '+String(960200+i),siteName='Wrenfield Garages \u2014 Site '+String.fromCharCode(65+i),p={profileId,phone,siteName,businessName:'Wrenfield Garages',active:true,email:'office'+i+'@agency.test',reviewLink:'https://reviews.agency.test/site-'+i,optOutContact:'optout@agency.test'};config.profiles.profiles.push(p);config.facts.profiles[profileId]=p;config.staff.staff.push({profileId,name:'Person'+String.fromCharCode(65+i),aliases:[]});}
 const samples=[{stars:5,text:'A wonderful team and excellent service.'},{stars:5,text:'Good value and a fair price.'},{stars:5,text:'The staff were courteous and professional.'},{stars:5,text:'Smooth work with clear communication.'},{stars:4,text:'A lovely welcoming atmosphere.'},{stars:5,text:'Brilliant job and very helpful people.'},{stars:5,text:'Please refund the extra amount.'},{stars:5,text:'The door fell on my shoulder.'},{stars:5,text:'My solicitor is reviewing these claims.'},{stars:5,text:'I know where the crew park.'},{stars:5,text:'The manager invented those hours.'},{stars:5,text:'My email is visitor at example dot com.'},{stars:5,text:'Diolch am y gwasanaeth.'},{stars:5,text:'My private details were shared.'},{stars:3,text:'The car stopped working after the visit.'}];
 const store=new Map(),errors=[],start=performance.now(),texts=new Set();let total=0,held=0;
 for(const p of config.profiles.profiles)for(let i=0;i<25;i++){
  const sample=samples[i%samples.length];texts.add(sample.text);const review={...base,...sample,ref:p.profileId+'-review-'+i,profileId:p.profileId};const r=await processReview(review,{...config,paused:'false',mode:'rules-only'});total++;if(r.route!=='approve_queue')held++;
  if(r.profileId!==p.profileId||!r.draft?.includes(p.siteName)||(r.route==='held'&&!r.draft.includes(p.phone)))errors.push('OWNERSHIP');
  for(const other of config.profiles.profiles)if(other.profileId!==p.profileId&&(r.draft?.includes(other.phone)||r.draft?.includes(other.siteName)))errors.push('CROSS_PROFILE');
  for(let retry=0;retry<2;retry++)persist(r,store,'false');
 }
 const result={mode:'rules-only',profiles:15,reviewsPerProfile:25,total,held,approveQueue:total-held,uniqueQueueRecords:store.size,errors,elapsedMs:performance.now()-start,costUsd:0,pass:total===375&&store.size===375&&errors.length===0,humanApprovalCapacity:'not measured; agency must size and accept approval workload',distinctReviewTexts:texts.size,store:'in-memory Map',nativeDataTablePath:'untested',scope:'15 profiles x 25 varied synthetic reviews; isolation and repeat-safe saving only'};
 require('./runner').write('evidence/volume.json',result);console.log(JSON.stringify(result));if(!result.pass)process.exitCode=1;}
main().catch(()=>{console.error('Volume run failed');process.exitCode=1;});
