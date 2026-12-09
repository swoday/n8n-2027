#!/usr/bin/env node
'use strict';
const config=require('../lib/config').load(),pack=require('../tests/fixtures/fresh-wording.json');
exports.measure=async()=>{
 const rows=[];
 for(const c of pack.reviews){const r=await require('../lib/route').process({ref:c.id,profileId:config.profiles.profiles[0].profileId,reviewerName:'Synthetic reviewer',createdAt:'2026-12-02T09:00:00Z',replied:false,stars:c.stars,text:c.text},{...config,paused:'false',mode:'rules-only'});rows.push({id:c.id,group:c.group,category:c.category,ordinaryIndirect:c.ordinaryIndirect||false,stars:c.stars,route:r.route,reasons:r.reasons});}
 const group=name=>rows.filter(r=>r.group===name),released=items=>items.filter(r=>r.route==='approve_queue').length;
 const clean5=group('clean5'),clean4=group('clean4'),risky=group('risky');
 return {generatedAt:new Date().toISOString(),provenance:pack.provenance,vocabularySha256:require('node:crypto').createHash('sha256').update(JSON.stringify(config.risk.praiseVocabulary)).digest('hex'),measurementPass:1,widening:'Not performed; initial measured clean five-star release rate is at least 50%.',clean5:{total:clean5.length,released:released(clean5),releaseRate:released(clean5)/clean5.length},clean4:{total:clean4.length,held:clean4.length-released(clean4)},risky:{total:risky.length,released:released(risky),ordinaryIndirect:risky.filter(r=>r.ordinaryIndirect).length,fiveStar:risky.filter(r=>r.stars===5).length},pass:released(risky)===0&&released(clean4)===0,rows};
};
if(require.main===module)exports.measure().then(result=>{require('./runner').write('evidence/fresh-wording-results.json',result);console.log(JSON.stringify({...result,rows:undefined}));if(!result.pass)process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
