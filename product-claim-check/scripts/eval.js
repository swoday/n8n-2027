'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{runCases}=require('./run-holdout'),{evaluate}=require('./grade');
const root=path.resolve(__dirname,'..');
const seals={'answer-key/sourcecheck-key.json':'36a5ec7765b5a2d82ae74f4c99c20429a5612cb077524be960735147e14d6799','fixtures/products.json':'5f90cdcb23895eceb5fed1d8001afbb8ae388d583aceb1e1dfc48c700dd3838c','fixtures/links.json':'8dd0160467f77dd448cd735b63b456025c3732ea5793fbb8e8e40d664b669f69','fixtures/dev-drafts.json':'be0213276930c1f6ebc31297b27b229d596257860da5d139f49db9431c570954'};
function write(name,value){fs.writeFileSync(path.join(root,'evidence',name),typeof value==='string'?value:JSON.stringify(value,null,2)+'\n');}
async function main(){
 const argv=process.argv.slice(2);if(argv.some(x=>!['--diagnostic','--live'].includes(x))||(argv.includes('--diagnostic')&&argv.includes('--live')))throw Error('arguments');
 fs.mkdirSync(path.join(root,'evidence'),{recursive:true});
 if(argv.includes('--diagnostic')){
  const drafts=require('../fixtures/dev-drafts.json').drafts,report=await runCases(drafts);
  if(report.results.some(x=>x.result.pagePass||x.result.statements.some(s=>s.verdict==='CORRECT')))throw Error('rules_only_release');
  write('rules-only-diagnostic.json',report);
  console.log(JSON.stringify({mode:'rules-only diagnostic',cases:drafts.length,correct:0,liveCalls:0,spendUsd:report.spend.spentUsd}));return;
 }
 for(const [file,expected]of Object.entries(seals))if(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')!==expected)throw Error('seal_mismatch');
 // Sealed labels remain here and in the independent grader.
 const key=JSON.parse(fs.readFileSync(path.join(root,'answer-key/sourcecheck-key.json'),'utf8'));
 const cases=key.cases.map(c=>({ref:c.ref,channel:c.channel,documentType:c.documentType,input:c.input,packVersion:c.packVersion}));
 // Live and rules-only evidence use separate files so neither run overwrites the other.
 const live=argv.includes('--live'),tag=live?'-live':'';
 const report=await runCases(cases,{live}),graded=evaluate(key,report),runSpend=report.results.reduce((sum,r)=>sum+r.result.costUsd,0);
 write('eval'+tag+'-runtime.json',report);write('eval'+tag+'-results.json',graded);write('audit'+tag+'.json',{records:report.audit,trustedHead:report.auditHead});
 write('eval'+tag+'-results.md','# Sealed evaluation\n\nMode: '+graded.mode+'\n\n'+JSON.stringify(graded.totals,null,2)+'\n\nPass bar: '+(graded.passBar?'PASS':'FAIL')+'\n\n'+graded.rows.map(r=>r.ref+': '+(r.pass?'PASS':'FAIL')+' \u2014 '+r.failures.join(', ')).join('\n')+'\n');
 console.log(JSON.stringify({mode:graded.mode,...graded.totals,passBar:graded.passBar,jevSpendUsd:runSpend,jevSpendTotalUsd:report.spend.spentUsd}));
 if(!graded.passBar)process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('Evaluation failed: argument, seal, schema, storage or unbound live key. No request data logged.');process.exitCode=1;});
module.exports={main};

