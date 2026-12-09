'use strict';
const source=require('./source'),floor=require('./floor'),judge=require('./judge'),draft=require('./draft'),facts=require('./facts');
exports.process=async(input,context)=>{
 const result={ref:typeof input?.ref==='string'&&/^[\w-]{1,120}$/.test(input.ref)?input.ref:'invalid',profileId:typeof input?.profileId==='string'&&/^[\w-]{1,120}$/.test(input.profileId)?input.profileId:'invalid',route:'held',reasons:[],floorHits:[],judgeProbabilities:{},draft:null,draftBlocked:[],mode:context.mode||'rules-only',version:'1.0.0',requiresHuman:true,usage:null,costUsd:0,status:'pending_approval'};
 if(context.paused!=='false'){result.reasons.push('PAUSED');return result;}
 let review;try{review=source.toReview(input,context.profiles);}catch(e){result.reasons.push(e.message==='UNKNOWN_PROFILE'?'UNKNOWN_PROFILE':'INVALID_INPUT');return result;}
 if(review.replied){result.reasons.push('ALREADY_REPLIED');return result;}
 const f=floor.inspect(review,context);result.reasons.push(...f.reasons);result.floorHits=f.hits;
 if(review.stars<5)result.reasons.push('LOW_STARS');
 if(result.reasons.length===0&&result.mode==='live'){
  const j=await judge.evaluate(review,{transport:context.transport,budget:context.budget,policy:context.judge});result.reasons.push(...j.reasons);result.judgeProbabilities=j.probabilities;result.usage=j.usage;result.costUsd=j.costUsd;
 }else if(!['rules-only','live'].includes(result.mode))result.reasons.push('JUDGE_UNAVAILABLE');
 result.route=result.reasons.includes('FAKE_COMPETITOR')?'report_path':result.reasons.length?'held':'approve_queue';
 const pf=context.facts.profiles[review.profileId];
 const candidate=context.candidate===undefined?(result.reasons.includes('CONTACT_DATA')?draft.fill(context.templates.reply.holdingPrivate,pf):draft.prepare(review,pf,result.route,context)):context.candidate;
 const guarded=facts.guard(candidate,{...context,review,facts:pf,safePhrases:context.facts.approvedVocabulary.safePhrases,route:result.route});
 if(guarded.ok)result.draft=candidate;
 else{result.draftBlocked=guarded.blockedReasons;result.reasons.push(...guarded.blockedReasons);result.route='held';const safe=draft.prepare(review,pf,'held',context);if(facts.guard(safe,{...context,review,facts:pf,route:'held'}).ok)result.draft=safe;}
 if(result.route==='report_path')result.report={suspicionOnly:true,evidenceCodes:result.reasons.slice(),steps:['A person checks the original review against Google policy.','If appropriate, open the Business Profile review menu and choose Report review.','Select the relevant policy reason. A person submits and records the outcome.'],officialSteps:'https://support.google.com/business/answer/4596773?hl=en'};
 result.reasons=[...new Set(result.reasons)];return result;
};
