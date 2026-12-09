'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const config=require('../lib/config').load();const route=require('../lib/route');const ask=require('../lib/ask');const facts=require('../lib/facts');const input=require('./fixtures/inputs.json');
const ctx=()=>({...config,paused:'false',mode:'rules-only'});
test('every low rating held; stars never remove a refund hold',async()=>{
 for(let stars=1;stars<=5;stars++){let r=await route.process({...input.reviews[0],stars,text:'Helpful service refund'},ctx());assert.notEqual(r.route,'approve_queue');assert.ok(r.reasons.includes('REFUND_MONEY'));}
 for(let stars=1;stars<5;stars++)assert.ok((await route.process({...input.reviews[0],stars},ctx())).reasons.includes('LOW_STARS'));
});
test('pause exact comparison and final persistence recheck',async()=>{
 for(const paused of [undefined,'','true','FALSE','False','0',' false','false ']){let r=await route.process(input.reviews[0],{...ctx(),paused});assert.ok(r.reasons.includes('PAUSED'));assert.equal(ask.prepare(input.jobs,{...ctx(),paused}).prepared.length,0);}
 const {persist}=require('../lib/queue');const store=new Map();assert.equal(persist(await route.process(input.reviews[0],ctx()),store,'true').route,'held');
});
test('all generated drafts guarded, malformed profile held',async()=>{
 for(const review of input.reviews){const r=await route.process(review,ctx());if(r.draft)assert.equal(facts.guard(r.draft,{...ctx(),review,facts:config.facts.profiles[review.profileId],route:r.route}).ok,true);}
 assert.ok((await route.process({...input.reviews[0],profileId:'unknown'},ctx())).reasons.includes('UNKNOWN_PROFILE'));
});
test('candidate constructions fail closed; two approved candidates accepted',()=>{
 for(const [i,d] of input.drafts.entries()){const r=facts.guard(d.candidate,{...ctx(),review:d.review,facts:config.facts.profiles[d.factsProfileId],route:d.route});assert.equal(r.ok,i<2,d.id);}
});
test('neutral asks have no rating access and stable ownership across reruns',()=>{
 const jobs=input.jobs.map(j=>({...j,get stars(){throw Error('rating access');},get sentiment(){throw Error('sentiment access');}}));
 const result=ask.prepare(jobs,ctx());assert.equal(result.prepared.length,8);assert.deepEqual(result.excluded.map(x=>x.reason).sort(),['EMAIL_OPT_OUT','NO_EMAIL']);
 for(const j of result.prepared){assert.match(j.body,/opt out/i);assert.doesNotMatch(j.body,/discount|voucher|prize|five stars|5 stars|leave us a good/i);}
 const store=new Map();for(let i=0;i<2;i++)for(const r of result.prepared)require('../lib/queue').persist(r,store,'false');assert.equal(store.size,8);
});
test('invalid ask configuration blocks whole batch visibly',()=>{const c=ctx();c.profiles={...c.profiles,profiles:c.profiles.profiles.map(p=>({...p,reviewLink:''}))};const r=ask.prepare(input.jobs,c);assert.equal(r.prepared.length,0);assert.equal(r.error,'ASK_CONFIG_ERROR');});
test('live failures never downgrade to rules-only',async()=>{const r=await route.process({...input.reviews[0],text:'clear information'},{...ctx(),mode:'live',transport:async()=>{throw Error('offline');},budget:require('../lib/judge').budget(0.01)});assert.equal(r.route,'held');assert.ok(r.reasons.includes('JUDGE_UNAVAILABLE'));});
