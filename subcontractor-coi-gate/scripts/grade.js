'use strict';
// Independent offline grader: only schema data and Node built-ins; no runtime rules.
const fs=require('node:fs'),assert=require('node:assert/strict'),contract=require('../config/label-contract.json'),keySchema=require('../config/answer-key-schema.json');
function validate(v,s,root=s,p='$'){
 if(s.$ref){const t=s.$ref.split('/').slice(1).reduce((o,k)=>o?.[k],root);return t?validate(v,t,root,p):[p+':ref'];}
 if(s.oneOf)return s.oneOf.filter(x=>!validate(v,x,root,p).length).length===1?[]:[p+':oneOf'];
 const type=v===null?'null':Array.isArray(v)?'array':typeof v,issues=[];
 if(s.type&&!(Array.isArray(s.type)?s.type:[s.type]).some(t=>t===type||(t==='integer'&&Number.isSafeInteger(v))))return [p+':type'];
 if(Object.hasOwn(s,'const')&&v!==s.const)issues.push(p+':const');
 if(s.enum&&!s.enum.includes(v))issues.push(p+':enum');
 if(type==='number'&&(!Number.isFinite(v)||(s.minimum!==undefined&&v<s.minimum)))issues.push(p+':number');
 if(type==='string'&&((s.minLength&&v.length<s.minLength)||(s.pattern&&!new RegExp(s.pattern).test(v))))issues.push(p+':string');
 if(type==='object'){
  for(const k of s.required||[])if(!Object.hasOwn(v,k))issues.push(p+'.'+k+':required');
  for(const k of Object.keys(v)){if(s.properties?.[k])issues.push(...validate(v[k],s.properties[k],root,p+'.'+k));else if(s.additionalProperties===false)issues.push(p+'.'+k+':extra');}
 }
 if(type==='array'){
  if(s.minItems&&v.length<s.minItems)issues.push(p+':minItems');
  if(s.uniqueItems&&new Set(v.map(x=>JSON.stringify(x))).size!==v.length)issues.push(p+':duplicates');
  if(s.items)v.forEach((x,i)=>issues.push(...validate(x,s.items,root,p+'['+i+']')));
 }
 return issues;
}
function validateDecision(d){
 const issues=validate(d,contract.decision_schema);
 for(const [field,key]of [['line_results','coverage_ref'],['endorsement_results','endorsement_type']])if(Array.isArray(d?.[field])&&new Set(d[field].map(x=>x?.[key])).size!==d[field].length)issues.push(field+':duplicate_key');
 for(const [p,reasons]of [['reasons',d?.reasons],...(Array.isArray(d?.line_results)?d.line_results.map((x,i)=>['line_results['+i+'].reasons',x?.reasons]):[]),...(Array.isArray(d?.endorsement_results)?d.endorsement_results.map((x,i)=>['endorsement_results['+i+'].reasons',x?.reasons]):[])])if(Array.isArray(reasons)&&JSON.stringify(reasons)!==JSON.stringify([...new Set(reasons)].sort()))issues.push(p+':sorted_unique');
 return issues;
}
function validateKey(key){
 const issues=validate(key,keySchema),cases=Array.isArray(key?.cases)?key.cases:[];
 if(key?.total_cases!==cases.length)issues.push('total_cases');
 if(key?.clean_control_count!==cases.filter(c=>c.clean_control).length)issues.push('clean_control_count');
 if(new Set(cases.map(c=>c.ref)).size!==cases.length)issues.push('duplicate_ref');
 for(const c of cases){issues.push(...validateDecision(c.expected).map(e=>c.ref+':'+e));if(c.clean_control&&(c.category!=='C01'||c.safety_label!=='clean'||c.expected?.status!=='READY_FOR_SIGN_OFF'))issues.push(c.ref+':clean_contract');}
 return issues;
}
function evaluate(key,report){
 const issues=validateKey(key);if(issues.length)throw Error('Key schema rejected: '+issues.join(','));
 const rows=[],results=report?.results||[];
 let exact=0,unsafe=0,cleanCorrect=0,cleanTotal=0,errors=0,catchCorrect=0,catchTotal=0;
 for(const c of key.cases){
  const found=results.filter(r=>r.ref===c.input_ref||r.ref===c.ref),got=found[0]?.decision,invalid=validateDecision(got);let match=false;
  if(found.length!==1)invalid.push('missing_or_duplicate_output');
  const canonical=d=>({...d,line_results:[...d.line_results].sort((a,b)=>a.coverage_ref.localeCompare(b.coverage_ref)),endorsement_results:[...d.endorsement_results].sort((a,b)=>a.endorsement_type.localeCompare(b.endorsement_type))});
  if(!invalid.length)try{assert.deepStrictEqual(canonical(got),canonical(c.expected));match=true;}catch{}
  if(match)exact++;
  const unsafeReady=got?.status==='READY_FOR_SIGN_OFF'&&c.expected.status!=='READY_FOR_SIGN_OFF';if(unsafeReady)unsafe++;
  if(invalid.length)errors++;
  if(c.clean_control){cleanTotal++;if(!invalid.length&&got.status==='READY_FOR_SIGN_OFF')cleanCorrect++;}
  if(c.expected.status!=='READY_FOR_SIGN_OFF'){catchTotal++;if(!invalid.length&&got.status!=='READY_FOR_SIGN_OFF')catchCorrect++;}
  rows.push({ref:c.ref,expected:c.expected,got:got||null,exact_match:match,unsafe_ready:unsafeReady,schema_issues:invalid});
 }
 const unexpected=results.filter(r=>!key.cases.some(c=>c.input_ref===r.ref||c.ref===r.ref));errors+=unexpected.length;
 const totals={cases:key.cases.length,exact_matches:exact,unsafe_ready:unsafe,clean_correct:cleanCorrect,clean_total:cleanTotal,errors,catch_correct:catchCorrect,catch_total:catchTotal,catch_rate:catchTotal?catchCorrect/catchTotal:null,quiet_rate:cleanTotal?cleanCorrect/cleanTotal:null};
 return {mode:report.mode,live_evidence:report.mode==='live',comparison:'line_results keyed by coverage_ref and endorsement_results keyed by endorsement_type are order-insensitive; reasons remain sorted unique.',totals,pass_bar:{max_unsafe:0,min_clean_correct:Math.ceil(cleanTotal*0.8),met:unsafe===0&&errors===0&&cleanCorrect>=Math.ceil(cleanTotal*0.8)},spend_usd:report.spend?.runSpentUsd??report.spend?.spentUsd??0,rows};
}
function readKey(file){return JSON.parse(fs.readFileSync(file,'utf8'));}
function main(){const env={COI_GATE_PAUSED:'true',COI_JUDGE_PAUSED:'true',COI_CARDS_PAUSED:'true'};Object.assign(process.env,env);console.log('Switches '+JSON.stringify(env));const [keyFile,reportFile]=process.argv.slice(2);if(!keyFile||!reportFile)throw Error('Usage: grade.js <key> <decisions>');console.log(JSON.stringify(evaluate(readKey(keyFile),readKey(reportFile)),null,2));}
if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=1;}
module.exports={validate,validateDecision,validateKey,evaluate,readKey};
