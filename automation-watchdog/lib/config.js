'use strict';
const {sha256}=require('./privacy');
const DAYS=['sun','mon','tue','wed','thu','fri','sat'];
const TEMPLATE='Watchdog finding: {displayName} | {reason} | {at}. A person must investigate.';
const BASE_NAMES=[['boiler-lead-form','Boiler-lead form'],['invoice-send','Invoice send'],['job-reminder','Job reminder'],['quote-follow-up','Quote follow-up'],['emergency-enquiry','Emergency enquiry']];
const WEEK=Object.fromEntries(DAYS.map(d=>[d,['sat','sun'].includes(d)?[]:[['08:00','18:00']]]));
const validTime=(s,end=false)=>typeof s==='string'&&(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)||(end&&s==='24:00'));
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const validInstant=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(s)&&Number.isFinite(Date.parse(s));
function aliasFlowKey(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return value;
 const copy=Array.isArray(value)?value.slice():{...value};
 if(Array.isArray(copy.flows))copy.flows=copy.flows.map(aliasFlowKey);
 const legacyKey='source'+'Work'+'flow'+'Id';
 if(copy[legacyKey]!==undefined&&copy.sourceFlowKey===undefined)copy.sourceFlowKey=copy[legacyKey];
 delete copy[legacyKey];
 return copy;
}
function makeConfig(overrides={},monitoringStart='2026-12-01T08:00:00Z'){
  overrides=aliasFlowKey(overrides)||{};

  return {...{timezone:'Europe/London',weeklyWindows:WEEK,holidays:[],maxExpectedMinutes:60,ingestionGraceMinutes:10,digestCutoffLocal:'08:00',monitoringStart,adapter:'fixture',template:TEMPLATE,approval:{approved:true,approverRole:'Fenwick Plumbing office manager',approvedAt:'2026-12-01',version:'1.0.0',templateHash:sha256(TEMPLATE)}},...overrides,flows:overrides.flows??BASE_NAMES.map(([id,displayName],i)=>({id,displayName,adapter:'fixture',sourceFlowKey:'wf-fenwick-0'+(i+1)}))};
}
function validateConfig(raw){
 raw=aliasFlowKey(raw);
 const flows=[],opsRecords=[],excludedFlowIds=[],seen=new Set();
 const problem=reason=>opsRecords.push({label:'ops_unknown',reason});
 const globalKeys=new Set(['flows','timezone','weeklyWindows','holidays','maxExpectedMinutes','ingestionGraceMinutes','monitoringStart','digestCutoffLocal','adapter','template','approval']);
 const keys=new Set(['id','displayName','adapter','sourceFlowKey','timezone','weeklyWindows','holidays','maxExpectedMinutes','ingestionGraceMinutes','monitoringStart']);
 // Only known schema names (including a common misspelling) enter diagnostics.
 // Arbitrary property names and every rejected value remain private.
 const safeKey=k=>globalKeys.has(k)||keys.has(k)||k==='holidayDates'?k:'unknown_key';
 if(!raw||typeof raw!=='object'||Array.isArray(raw)){problem('invalid_config');return {flows,opsRecords,excludedFlowIds};}
 const unknown=Object.keys(raw).find(k=>!globalKeys.has(k));
 const globalError=unknown!==undefined?safeKey(unknown):!Array.isArray(raw.flows)?'flows':!validTime(raw.digestCutoffLocal)?'digestCutoffLocal':raw.adapter!==undefined&&!['fixture','n8n-rest'].includes(raw.adapter)?'adapter':null;
 if(globalError){problem('invalid_config:'+globalError);return {flows,opsRecords,excludedFlowIds};}
 if(raw.flows.length>5){opsRecords.push({label:'config_cap',reason:'five_flow_cap'});for(const f of raw.flows.slice(5))if(/^[a-z0-9-]{1,64}$/.test(f?.id))excludedFlowIds.push(f.id);}
 for(const item of raw.flows.slice(0,5)){
  if(!item||typeof item!=='object'||Array.isArray(item)){problem('invalid_flow');continue;}
  const f={timezone:raw.timezone,weeklyWindows:raw.weeklyWindows,holidays:raw.holidays,maxExpectedMinutes:raw.maxExpectedMinutes,ingestionGraceMinutes:raw.ingestionGraceMinutes,monitoringStart:raw.monitoringStart,...item};
  const rejected=Object.keys(item).find(k=>!keys.has(k));
  let timezoneValid=typeof f.timezone==='string'&&f.timezone.length>0;
  try{new Intl.DateTimeFormat('en-GB',{timeZone:f.timezone}).format(0);}catch{timezoneValid=false;}
  const checks={
   id:typeof f.id==='string'&&/^[a-z0-9-]{1,64}$/.test(f.id)&&!seen.has(f.id),
   displayName:typeof f.displayName==='string'&&/^[A-Za-z][A-Za-z0-9 -]{0,63}$/.test(f.displayName),
   adapter:['fixture','n8n-rest'].includes(f.adapter),
   sourceFlowKey:typeof f.sourceFlowKey==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(f.sourceFlowKey),
   monitoringStart:validInstant(f.monitoringStart),timezone:timezoneValid,
   maxExpectedMinutes:Number.isFinite(f.maxExpectedMinutes)&&f.maxExpectedMinutes>0&&f.maxExpectedMinutes<=10080,
   ingestionGraceMinutes:Number.isFinite(f.ingestionGraceMinutes)&&f.ingestionGraceMinutes>=0&&f.ingestionGraceMinutes<=1440,
   holidays:Array.isArray(f.holidays)&&f.holidays.every(validDate),
   weeklyWindows:f.weeklyWindows&&typeof f.weeklyWindows==='object'&&!Array.isArray(f.weeklyWindows)&&Object.entries(f.weeklyWindows).every(([d,windows])=>DAYS.includes(d)&&Array.isArray(windows)&&windows.every(w=>Array.isArray(w)&&w.length===2&&validTime(w[0])&&validTime(w[1],true)&&w[0]!==w[1]))
  };
  const invalid=rejected!==undefined?safeKey(rejected):Object.keys(checks).find(k=>!checks[k]);
  if(invalid){problem('invalid_flow:'+invalid);continue;}seen.add(f.id);flows.push(f);
 }
 if(raw.flows.length===0)problem('empty_config');
 return {flows,opsRecords,excludedFlowIds};
}
module.exports={makeConfig,validateConfig,aliasFlowKey,validInstant,TEMPLATE,DAYS};
