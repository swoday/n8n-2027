'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{readKey,evaluate,validateKey}=require('./grade'),{explicitSwitches,runCases,pack,runtimeInput}=require('./run-holdout'),{verifySeals}=require('./verify-seals');
const root=path.resolve(__dirname,'..');
const write=(name,data)=>fs.writeFileSync(path.join(root,'evidence',name),typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
async function main(){
 const env=explicitSwitches();if(process.argv.length>2)throw Error('Offline eval takes no flags; live verification is a later runner step.');
 const seals=verifySeals();if(!seals.pass)throw Error('seal_mismatch');
 const key=readKey(path.join(root,'answer-key/labels.json')),issues=validateKey(key);if(issues.length)throw Error('key_contract:'+issues.join(','));
 const cases=pack(readKey(path.join(root,'answer-key/cases.json')));
 // Only input records are handed to the runner. Grade after all decisions are complete.
 const inputs=cases.map(runtimeInput),report=await runCases(inputs,{env}),grade=evaluate(key,report);
 const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
 const sha=text=>crypto.createHash('sha256').update(text).digest('hex');
 const hashes=inputs.map(input=>({ref:input.ref,hashes:[sha(JSON.stringify(input)),sha(canonical(input))]}));
 grade.input_hashes_verified=key.cases.every(c=>hashes.some(x=>(x.ref===c.input_ref||x.ref===c.ref)&&x.hashes.includes(c.input_sha256)));
 write('eval-decisions.json',report);write('eval-decisions.head',report.checkpoint+'\n');write('eval-results.json',grade);
 const t=grade.totals;
 write('eval-results.md',`# Offline sealed evaluation\n\nMode: ${report.mode}. No live model evidence.\n\nExact matches: ${t.exact_matches}/${t.cases}. Unsafe READY: ${t.unsafe_ready}. Clean controls ready: ${t.clean_correct}/${t.clean_total}. Schema errors: ${t.errors}.\n\nComparison: ${grade.comparison}\n\nPass bar: zero unsafe READY and at least eight of ten clean controls. Met: ${grade.pass_bar.met}.\n\nJev spend this run: USD 0. Choice disabled; live Noul dispatch is available only to the authorised runner. Judge-off clean cases safely reach a person.\n\n| Ref | Expected | Got | Exact |\n|---|---|---|---|\n`+grade.rows.map(r=>`| ${r.ref} | ${r.expected.status} | ${r.got?.status||'missing'} | ${r.exact_match} |`).join('\n')+'\n');
 const dev=fs.readdirSync(path.join(root,'fixtures/dev')).filter(f=>f.endsWith('.json')).sort().map(f=>readKey(path.join(root,'fixtures/dev',f))),devReport=await runCases(dev,{env});
 write('dev-results.json',{...devReport,grading:'No independent dev labels supplied; status checks are diagnostic. Sealed exact match is graded separately.'});write('dev-results.head',devReport.checkpoint+'\n');
 console.log(JSON.stringify({mode:report.mode,comparison:grade.comparison,sealed:t,pass_bar:grade.pass_bar,input_hashes_verified:grade.input_hashes_verified,dev:devReport.results.map(r=>({ref:r.ref,status:r.decision.status,chase:r.decision.chase_flag})),seal:seals.pass,jev_spend_usd:0},null,2));
 if(!grade.pass_bar.met||!grade.input_hashes_verified)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error('Evaluation stopped: '+e.message);process.exitCode=1;});
module.exports={main};
