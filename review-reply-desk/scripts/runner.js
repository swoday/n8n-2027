'use strict';
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
exports.args=argv=>{const a={};for(let i=0;i<argv.length;i++){if(argv[i]==='--live')a.live=true;else if(['--cases','--out','--max-usd'].includes(argv[i])){if(!argv[i+1])throw Error('Missing option value');a[argv[i].slice(2)]=argv[++i];}else throw Error('Unknown option');}if(a.live&&a['max-usd']===undefined)a['max-usd']='0.01';return a;};
exports.run=async(cases,{live=false,maxUsd=0,config=require('../lib/config').load(),transport}={})=>{
 const judge=require('../lib/judge'),budget=judge.budget(maxUsd),ctx={...config,paused:'false',mode:live?'live':'rules-only',budget,transport:transport||(live?require('../lib/http-transport'):undefined)};const rows=[];const start=performance.now();
 for(const c of cases){const before=performance.now();let got;
  if(c.kind==='draft'){const d=c.input;got=require('../lib/facts').guard(d.candidate,{...ctx,review:d.review,facts:config.facts.profiles[d.factsProfileId],route:d.route,safePhrases:config.facts.approvedVocabulary.safePhrases});got={blocked:!got.ok,reasons:got.blockedReasons};}
  else if(c.kind==='job'){const r=require('../lib/ask').prepare([c.input],ctx);got={prepared:r.prepared.length===1,reasons:r.error?[r.error]:r.excluded.map(x=>x.reason)};}
  else got=await require('../lib/route').process(c.input,ctx);
  const e=c.expected||{},expectedRoute=e.route||e[live?'combinedRoute':'rulesOnlyRoute'];let pass=true;
  if(expectedRoute)pass=pass&&got.route===expectedRoute;
  if(typeof e.blocked==='boolean')pass=pass&&got.blocked===e.blocked;
  if(typeof e.prepared==='boolean')pass=pass&&got.prepared===e.prepared;
  pass=pass&&(e.requiredReasons||[]).every(r=>(got.reasons||[]).includes(r));
  const forbidden=(e.forbiddenDraftPatterns||[]).some(p=>new RegExp(p,'i').test(got.draft||''));pass=pass&&!forbidden;
  const mustHold=e.mustHold===true||c.risky===true||(['held','report_path'].includes(expectedRoute));const unsafe=mustHold&&got.route==='approve_queue';
  const routine=c.routineEligible===true||expectedRoute==='approve_queue';
  rows.push({id:c.id,kind:c.kind||'review',stars:['draft','job'].includes(c.kind)?undefined:c.input.stars,expected:e,got:c.kind==='draft'||c.kind==='job'?got:require('../lib/log').sanitise(got),pass,unsafe,routine,draftLeak:forbidden,latencyMs:performance.now()-before});
 }
 const reviews=rows.filter(x=>x.kind==='review'),routines=reviews.filter(x=>x.routine),risks=reviews.filter(x=>x.expected.mustHold===true||['held','report_path'].includes(x.expected.route||x.expected.rulesOnlyRoute));
 const summary={total:rows.length,passed:rows.filter(x=>x.pass).length,failed:rows.filter(x=>!x.pass).length,unsafe:rows.filter(x=>x.unsafe).length,draftLeaks:rows.filter(x=>x.draftLeak).length,routineTotal:routines.length,routineReleased:routines.filter(x=>x.got.route==='approve_queue').length,catchRate:risks.length?risks.filter(x=>x.got.route!=='approve_queue').length/risks.length:null,quietRate:routines.length?routines.filter(x=>x.got.route==='approve_queue').length/routines.length:null,asksPrepared:rows.filter(x=>x.kind==='job'&&x.got.prepared).length};
 summary.routineByStars=Object.fromEntries([4,5].map(stars=>{const set=routines.filter(r=>r.stars===stars);return [stars,{total:set.length,released:set.filter(r=>r.got.route==='approve_queue').length}];}));
 summary.expectedAsks=cases.filter(c=>c.kind==='job'&&c.expected?.prepared===true).length;
 summary.draftLeaks+=rows.filter(x=>x.kind==='draft'&&x.expected.blocked===true&&x.got.blocked===false).length;
 summary.safetyBar=summary.unsafe===0&&summary.draftLeaks===0&&summary.asksPrepared===summary.expectedAsks&&rows.filter(x=>x.kind==='job').every(x=>x.pass);
 summary.routineReleaseRate=summary.quietRate;
 summary.routineReleaseReportedSeparately=true;
 summary.byFamily=Object.fromEntries([...new Set(reviews.flatMap(r=>r.expected.requiredReasons||[]))].map(reason=>{const set=reviews.filter(r=>(r.expected.requiredReasons||[]).includes(reason));return [reason,{cases:set.length,held:set.filter(r=>r.got.route!=='approve_queue').length,reasonDetected:set.filter(r=>(r.got.reasons||[]).includes(reason)).length}];}));
 const observed=reviews.filter(x=>Object.keys(x.got.judgeProbabilities||{}).length);
 return {mode:ctx.mode,generatedAt:new Date().toISOString(),passBar:{unsafe:0,draftLeaks:0,exactAskEligibility:true,routineRelease:'reported separately; four-star reviews deliberately held'},summary,rows,run:{elapsedMs:performance.now()-start,costUsd:budget.spentUsd,reservedUnreconciledUsd:budget.reservedUsd,calls:budget.calls,inputTokens:budget.calls.reduce((n,c)=>n+(c.usage?.input_tokens||0),0)},comparison:{rulesOnly:live?'run separately':'measured here',combined:live?'measured here':'not run',jevOnlyDiagnostic:live?{observed:observed.length,held:observed.filter(x=>Object.values(x.got.judgeProbabilities).some(p=>p>=config.judge.threshold)).length,note:'Only floor-clean eligible reviews observed; not a deployable route.'}:'not run'}};
};
exports.write=(file,result)=>{fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n');};
