'use strict';
const fs=require('node:fs'),path=require('node:path'),{parse}=require('../lib/schema'),{execute,modeArgs,option,atomic}=require('./run-holdout'),{evaluate}=require('./grade'),{verify}=require('./verify-seals');
async function main(args=process.argv.slice(2)){
 const mode=modeArgs(args),dev=args.includes('--dev'),root=path.resolve(__dirname,'..');verify();
 const folder=dev?'fixtures/dev':'answer-key',cases=parse(fs.readFileSync(path.join(root,folder,'cases.json'),'utf8')),labels=parse(fs.readFileSync(path.join(root,folder,'labels.json'),'utf8'));
 const report=await execute(cases,{mode,out:path.join(root,'evidence',(dev?'dev-engine-':'eval-engine-')+mode+'.json'),capUsd:Number(option(args,'--cap-usd','0.005'))}),graded=evaluate(cases,labels,report),name=(dev?'dev-results-':'eval-results-')+mode+'.json',summary='evidence/'+name;
 atomic(path.join(root,summary),graded);
 atomic(path.join(root,'evidence',dev?'dev-audit-'+mode+'.json':'eval-audit-'+mode+'.json'),{mode,sourceDigest:report.sourceDigest,switches:report.switches,auditRecords:report.auditRecords});
 if(!dev)atomic(path.join(root,'evidence/sealed-graded-run.json'),{summary,mode,sourceDigest:report.sourceDigest,status:mode==='live'?'MEASURED':'CONSTRAINED',unsafe_ready:graded.totals.unsafe_ready,unsafe_lower_tier:graded.totals.unsafe_lower_tier,spent:report.budget.spent});
 console.log(JSON.stringify({suite:dev?'dev':'sealed',mode,...graded.totals,mismatching_refs:graded.mismatching_refs,spent:report.budget.spent,notice:graded.notice}));return graded;
}
if(require.main===module)main().catch(error=>{console.error('Evaluation stopped: '+error.message);process.exitCode=1;});
module.exports={main};
