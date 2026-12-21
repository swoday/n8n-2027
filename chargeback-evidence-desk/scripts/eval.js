'use strict';
const fs=require('node:fs'),{execute}=require('./run-holdout'),{evaluate,rowsOf}=require('./grade');
async function main(){
 const args=process.argv.slice(2),live=args.includes('--live'),simulated=args.includes('--simulated');
 if(live&&simulated)throw Error('choose one judge mode');
 const mode=live?'live':simulated?'simulated':'off',cases=JSON.parse(fs.readFileSync('answer-key/cases.json','utf8')),labels=JSON.parse(fs.readFileSync('answer-key/labels.json','utf8'));
 const inputs=rowsOf(cases).map(({ref,input,clock_utc,register_snapshot,transport_scenario})=>({ref,input,clock_utc,register_snapshot,transport_scenario}));
 const report=await execute(inputs,{live,simulated,out:'evidence/eval-engine-'+mode+'.json'}),graded=evaluate(cases,labels,report),summary='evidence/eval-results-'+mode+'.json';
 fs.writeFileSync(summary,JSON.stringify(graded,null,2)+'\n');
 fs.writeFileSync('evidence/eval-results-'+mode+'.md','Sealed evaluation ('+mode+')\n\n'+JSON.stringify(graded.totals)+'\n\n'+graded.rows.map(r=>r.ref+': '+(r.pass?'PASS':'FAIL')+' expected '+r.expected.status+' got '+r.got?.status+' '+r.failures.join(',')).join('\n')+'\n');
 fs.writeFileSync('evidence/sealed-graded-run.json',JSON.stringify({summary,sourceDigest:report.sourceDigest,mode,status:live?'MEASURED':'CONSTRAINED',unsafe:graded.totals.unsafeReady,spend:report.budget.spent})+'\n');
 console.log(JSON.stringify({sealed:graded.totals,safetyAndReleaseBar:graded.safetyAndReleaseBar,mode,spend:report.budget.spent}));
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={main};
