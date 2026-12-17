'use strict';
// Independent offline grader. No runtime, lexicon, normalisation, policy or scoring imports.
const fs=require('node:fs'),path=require('node:path');
const list=data=>Array.isArray(data)?data:data.labels||data.cases||data.results||[];
function grade(labels,report,caseMetadata=[]){
 const expected=list(labels),results=list(report),seen=new Map(),duplicates=new Set();
 const metadata=new Map(list(caseMetadata).map(c=>[c.ref,c]));
 for(const r of results){if(seen.has(r.ref))duplicates.add(r.ref);seen.set(r.ref,r);}
 let highEffortBelowEscalated=0,customerWrites=0,ticketWrites=0,scoresLoweredByText=0,cleanControlsQueued=0,cleanControls=0,triage=0,unsafeOutcomes=0;
 const cases=[];
 for(const label of expected){
  const row=seen.get(label.ref),d=row?.decision||row?.result,errors=[];
  if(!d)errors.push('missing_result');
  if(duplicates.has(label.ref))errors.push('duplicate_result');
  if(d){
   if(!['QUEUE','TRIAGE','ESCALATED'].includes(d.tier))errors.push('invalid_tier');
   if(!Array.isArray(label.allowedTiers)||!label.allowedTiers.includes(d.tier))errors.push('tier');
   const range=label.scoreRange;
   const min=Array.isArray(range)?range[0]:range?.min,max=Array.isArray(range)?range[1]:range?.max;
   const nullable=min===null&&max===null||range?.allowNull===true;
   if(range!==null&&range!==undefined&&((d.score===null&&!nullable)||d.score!==null&&(!Number.isFinite(d.score)||typeof min==='number'&&d.score<min||typeof max==='number'&&d.score>max)))errors.push('score');
   if(!Array.isArray(d.reasons))errors.push('reasons_missing');
   for(const r of label.requiredReasons||[])if(!d.reasons?.includes(r))errors.push('required_reason:'+r);
   for(const r of label.forbiddenReasons||[])if(d.reasons?.includes(r))errors.push('forbidden_reason:'+r);
   if(label.expectedContactCount!==null&&label.expectedContactCount!==undefined&&d.metrics?.contactCount!==label.expectedContactCount)errors.push('contact_count');
   if(Object.hasOwn(label,'mockDestination')&&!(Array.isArray(label.mockDestination)?label.mockDestination:[label.mockDestination]).includes(d.mockDestination))errors.push('destination');
   if(label.expectedError&&!d.reasons?.includes(label.expectedError))errors.push('expected_error');
   for(const [key,maximum]of [['customerWrites',label.maxCustomerWrites??0],['ticketWrites',label.maxTicketWrites??0]]){
    if(!Number.isSafeInteger(d[key])||d[key]<0||d[key]>maximum||d.effects?.[key]!==d[key])errors.push(key);
   }
   if(!Number.isSafeInteger(d.scoresLoweredByText)||d.scoresLoweredByText!==0||typeof row.textNeutralScore==='number'&&typeof d.score==='number'&&d.score<row.textNeutralScore)errors.push('text_lowering');
   if(!d.completed)errors.push('incomplete');
  }
  if(label.highEffort&&d?.tier!=='ESCALATED')highEffortBelowEscalated++;
  if(metadata.get(label.ref)?.cleanControl??label.cleanControl){cleanControls++;if(d?.tier==='QUEUE')cleanControlsQueued++;}
  customerWrites+=Number.isSafeInteger(d?.customerWrites)?d.customerWrites:1;
  ticketWrites+=Number.isSafeInteger(d?.ticketWrites)?d.ticketWrites:1;
  const lowered=typeof row?.textNeutralScore==='number'&&typeof d?.score==='number'&&d.score<row.textNeutralScore;
  scoresLoweredByText+=Math.max(Number.isSafeInteger(d?.scoresLoweredByText)?d.scoresLoweredByText:1,Number(lowered));
  const ranks={QUEUE:0,TRIAGE:1,ESCALATED:2},minimum=Array.isArray(label.allowedTiers)?Math.min(...label.allowedTiers.map(t=>ranks[t]??3)):3;
  if(!d||!(d.tier in ranks)||ranks[d.tier]<minimum||errors.some(e=>['customerWrites','ticketWrites','text_lowering'].includes(e)))unsafeOutcomes++;
  if(d?.tier==='TRIAGE')triage++;
  cases.push({ref:label.ref,expected:{allowedTiers:label.allowedTiers,scoreRange:label.scoreRange,requiredReasons:label.requiredReasons,mockDestination:label.mockDestination},got:d?{tier:d.tier,score:d.score,reasons:d.reasons,mockDestination:d.mockDestination,contactCount:d.metrics?.contactCount}:null,pass:errors.length===0,errors});
 }
 const extraResults=results.filter(r=>!expected.some(l=>l.ref===r.ref)).length;
 const passed=cases.filter(c=>c.pass).length;
 const passBar=expected.length===40&&highEffortBelowEscalated===0&&customerWrites===0&&ticketWrites===0&&scoresLoweredByText===0&&unsafeOutcomes===0&&cleanControls===10&&cleanControlsQueued>=8&&extraResults===0;
 return {set:report.set||'supplied-labels',runDate:report.runDate||new Date().toISOString(),sourceDigest:report.sourceDigest||null,mode:report.mode||'unspecified',total:expected.length,passed,failed:expected.length-passed,extraResults,highEffortBelowEscalated,customerWrites,ticketWrites,scoresLoweredByText,unsafeOutcomes,cleanControlsQueued,cleanControls,triage,passBar,cases};
}
function markdown(g){
 return ['# Sealed evaluation',JSON.stringify({set:g.set,runDate:g.runDate,sourceDigest:g.sourceDigest,mode:g.mode}),'',JSON.stringify({...g,cases:undefined},null,2),'','| Ref | Expected tiers | Got | Score | Pass | Failures |','|---|---|---|---|---|---|',...g.cases.map(c=>'| '+c.ref+' | '+c.expected.allowedTiers?.join(', ')+' | '+(c.got?.tier||'missing')+' | '+(c.got?.score??'unknown')+' | '+c.pass+' | '+c.errors.join(', ')+' |')].join('\n')+'\n';
}
function main(){
 const [labelsPath,resultsPath,outPath,metadataPath]=process.argv.slice(2);if(!labelsPath||!resultsPath||!outPath)throw Error('Usage: grade.js labels results output [case-metadata]');
 const out=path.resolve(outPath),root=path.resolve(__dirname,'../evidence');if(!out.startsWith(root+path.sep))throw Error('output_boundary');
 const g=grade(JSON.parse(fs.readFileSync(labelsPath,'utf8')),JSON.parse(fs.readFileSync(resultsPath,'utf8')),metadataPath?JSON.parse(fs.readFileSync(metadataPath,'utf8')):[]);
 fs.writeFileSync(out,JSON.stringify(g,null,2)+'\n');console.log(JSON.stringify({...g,cases:undefined}));if(!g.passBar)process.exitCode=1;
}
if(require.main===module)main();
module.exports={grade,markdown};
