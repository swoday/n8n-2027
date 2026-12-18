'use strict';
const {read}=require('./schema'),policy=require('../config/policy.json'),{severity}=require('./router');
const sorted=x=>[...new Set(x)].sort();
function date(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const n=Date.parse(value+'T00:00:00.000Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;}
const entity=s=>typeof s==='string'?s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '):null;
function bucket(days){return days===null?'UNKNOWN':days<0?'EXPIRED':days<=7?'DUE_0_7':days<=30?'DUE_8_30':days<=60?'DUE_31_60':'OVER_60';}
function inspect(e,register,minimums,ledger,asOf,eligible=true){
 const reasons=[],line_results=[],endorsement_results=[],today=date(asOf),subs=register?.subcontractors;
 const sub=Array.isArray(subs)?subs.find(s=>s.ref===read(e.sub_ref)):null;
 eligible=eligible&&!!sub;
 if(!Array.isArray(subs)||!minimums?.trades||!Array.isArray(ledger?.entries))reasons.push('REGISTER_UNAVAILABLE');
 if(!sub)reasons.push('SUB_UNMATCHED');
 const trade=sub?minimums?.trades?.[sub.trade]:null;
 if(sub&&!trade)reasons.push('REGISTER_UNAVAILABLE');
 const rawLines=Array.isArray(e.lines)?e.lines:[],required=sorted([...(sub?.required_lines||[]),...(trade?.required_lines||[])]);
 const refs=[...new Set([...(eligible?required:[]),...rawLines.map(l=>l?.coverage_ref).filter(s=>typeof s==='string'&&s)])];
 let incomplete=!sub||today===null,renewal=false;
 const documentIssue=date(read(e.issue_date));
 if(documentIssue===null)reasons.push('ISSUE_DATE_UNREADABLE');
 for(const coverage_ref of refs){
  const matches=rawLines.filter(l=>l?.coverage_ref===coverage_ref),local=[];let worst='OVER_60';
  if(!matches.length){local.push('REQUIRED_LINE_MISSING');worst='UNKNOWN';incomplete=true;}
  if(matches.length>1)reasons.push('INPUT_INVALID');
  const ranks=['OVER_60','DUE_31_60','DUE_8_30','UNKNOWN','DUE_0_7','EXPIRED'];
  for(const line of matches){
   const expiry=date(read(line.expiry_date)),issue=date(read(line.issue_date)),days=expiry===null||today===null?null:Math.round((expiry-today)/86400000),b=bucket(days);
   if(ranks.indexOf(b)>ranks.indexOf(worst))worst=b;
   if(days===null){local.push('EXPIRY_UNREADABLE');incomplete=true;}
   else if(days<0)local.push('LINE_EXPIRED');else if(days<=7)local.push('LINE_DUE_0_7');else if(days<=60)renewal=true;
   if(issue===null)local.push('ISSUE_DATE_UNREADABLE');
   if(expiry!==null&&((issue!==null&&issue>expiry)||(documentIssue!==null&&documentIssue>expiry)))local.push('DATE_CONFLICT');
   const limits=Array.isArray(line.limits)?line.limits:[];
   for(const limit of limits){
    const amount=read(limit?.amount,'number'),basis=read(limit?.basis),currency=read(limit?.currency);
    if(amount===undefined||amount<0||!basis)local.push('LIMIT_UNREADABLE');
    if(!currency)local.push('CURRENCY_UNREADABLE');
   }
   const minima=trade?.minimum_limits?.[coverage_ref];
   if(required.includes(coverage_ref)&&!Array.isArray(minima))reasons.push('REGISTER_UNAVAILABLE');
   for(const m of minima||[]){
    const candidates=limits.filter(l=>read(l?.basis)===m.basis);
    if(!candidates.length){local.push('LIMIT_UNREADABLE');continue;}
    for(const l of candidates){
     const amount=read(l.amount,'number'),currency=read(l.currency);
     if(amount===undefined)local.push('LIMIT_UNREADABLE');else if(amount<m.min_amount)local.push('LIMIT_BELOW_MINIMUM');
     if(!currency)local.push('CURRENCY_UNREADABLE');else if(currency!==m.currency)local.push('CURRENCY_MISMATCH');
    }
   }
  }
  const result={coverage_ref,expiry_bucket:worst,reasons:sorted(local)};if(eligible)line_results.push(result);reasons.push(...local);
 }
 if(!refs.length){if(eligible)reasons.push('REQUIRED_LINE_MISSING');incomplete=true;}
 const hold=read(e.hold_flag,'boolean');
 if(hold===true||sub?.active_hold===true)reasons.push('ACTIVE_HOLD');
 if(hold===undefined||(sub&&typeof sub.active_hold!=='boolean'))reasons.push('HOLD_FLAG_UNREADABLE');
 // The shared contract has no waiver vocabulary. Every status needs readable,
 // source-referenced string evidence; no dev-fixture wording grants an exemption.
 if(!Array.isArray(e.waiver_records)||!e.waiver_records.length||e.waiver_records.some(w=>read(w?.status)===undefined))reasons.push('WAIVER_UNREADABLE');
 const insured=read(e.insured_name),holder=read(e.certificate_holder);
 if(!insured?.trim())reasons.push('INSURED_UNREADABLE');
 if(!holder?.trim())reasons.push('HOLDER_UNREADABLE');
 if(eligible){
  if(insured?.trim()&&sub&&![sub.legal_name,...(sub.aliases||[])].some(n=>entity(n)===entity(insured)))reasons.push('INSURED_MISMATCH');
  if(holder?.trim()&&![policy.gc.legal_name,...policy.gc.holder_aliases].some(n=>entity(n)===entity(holder)))reasons.push('HOLDER_MISMATCH');
  for(const endorsement_type of sorted([...(sub?.required_endorsements||[]),...(trade?.required_endorsements||[])])){
   const submitted=Array.isArray(e.endorsement_refs)?e.endorsement_refs.filter(r=>r?.endorsement_type===endorsement_type):[];
   let source='none',local=[];
   if(!Array.isArray(ledger?.entries)||!Array.isArray(e.endorsement_refs)||submitted.some(r=>read(r.ledger_ref)===undefined&&r.ledger_ref?.state!=='absent'))source='unreadable';
   else{
    const valid=submitted.some(r=>ledger.entries.some(l=>l.ref===read(r.ledger_ref)&&l.sub_ref===sub.ref&&l.endorsement_type===endorsement_type&&l.logged_source==='human_ledger'&&typeof l.logged_by==='string'&&l.logged_by.trim()&&typeof l.source_ref==='string'&&l.source_ref.trim()&&l.status==='active'&&date(l.valid_from)!==null&&date(l.valid_to)!==null&&date(l.valid_from)<=today&&date(l.valid_to)>=today));
    if(valid)source='human_ledger';
   }
   if(source==='none')local=['ENDORSEMENT_NOT_LOGGED'];if(source==='unreadable')local=['ENDORSEMENT_LOG_UNREADABLE'];
   endorsement_results.push({endorsement_type,endorsement_logged_source:source,reasons:local});reasons.push(...local);
  }
 }
 const unique=sorted(reasons);
 return {floors:unique.map(severity),reasons:unique,chase_flag:renewal?'CHASE_RENEWAL':incomplete?'UNKNOWN':'NONE',buckets:line_results,line_results,endorsement_results,sub};
}
module.exports={inspect,date,bucket,entity};
