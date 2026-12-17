'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{runCases,runtimeInput}=require('./run-holdout'),{grade,markdown}=require('./grade');
const root=path.resolve(__dirname,'..');
const seals={'answer-key/schema.json':'cbd9e2b867e9511d6d771eba0c48c99a88d2458625d46a893e0bd1c90c98136a','answer-key/cases.json':'d33d689ca2de3cbbac6ca55fd7ed4f4cba8373fd32a5ddc8274d1af84d4bf5fb','answer-key/labels.json':'6f85bbdadc5f97233f7069229573b2e962b2da32776e010ce8a596ce388857e7','answer-key/SEAL.md':'871250e17875dc727a5714d33da5dbca350a1a172fdcac21ef8833404bb30b2f','fixtures/dev-events.json':'7de526b5a87fcfc11cd3cdff5712d2cce85808764b8073f1734fe42ba61944e7','fixtures/dev-judge.json':'4e2513619cfebe2b23fe72164d9a1b38c22cd6e2f38d80b862298a10b8540364'};
async function main(){
 if(process.argv.length>2)throw Error('eval is offline; use live-smoke.js --live separately');
 const verified={};
 for(const [file,expected]of Object.entries(seals)){const got=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');if(got!==expected)throw Error('seal_mismatch:'+file);verified[file]=got;}
 const data=JSON.parse(fs.readFileSync(path.join(root,'answer-key/cases.json'),'utf8')),labels=JSON.parse(fs.readFileSync(path.join(root,'answer-key/labels.json'),'utf8'));
 const cases=Array.isArray(data)?data:data.cases;
 // Label metadata stays in this offline caller; the runtime receives only the input projection.
 const inputs=cases.map(c=>({ref:c.ref,...runtimeInput(c)}));
 const switches={EFFORT_ALARM_PAUSED:'false',EFFORT_ALARM_JUDGE_PAUSED:'false'};
 const component=await runCases(inputs,{mode:'judge-off-component',switches});
 component.set='sealed-40-component';
 const report=await runCases(inputs,{scenarios:cases.map(c=>(c.input||c).judgeScenario),mode:'simulated-combined',switches});
 report.set='sealed-40';
 // A counterfactual run checks free text cannot lower structured evidence, without giving labels to runtime.
 const neutral=inputs.map(c=>({...c,events:Array.isArray(c.events)?c.events.map(e=>({...e,body:typeof e.body==='string'?'Neutral journey contact '+crypto.createHash('sha256').update(e.body).digest('hex'):e.body})):c.events}));
 const neutralReport=await runCases(neutral,{scenarios:cases.map(c=>(c.input||c).judgeScenario),mode:'simulated-counterfactual',switches});
 for(let i=0;i<report.results.length;i++){
  const d=report.results[i].decision,b=neutralReport.results[i].decision;
  report.results[i].textNeutralScore=b.score;
  report.results[i].textNeutralTier=b.tier;
  d.scoresLoweredByText=Number(typeof b.score==='number'&&typeof d.score==='number'&&d.score<b.score);
 }
 const labelList=Array.isArray(labels)?labels:labels.labels||labels.cases;
 // Clean-control designation belongs to sealed metadata, solely for offline grading.
 const g=grade(labelList,report,cases);
 fs.mkdirSync(path.join(root,'evidence'),{recursive:true});
 for(const [name,value]of Object.entries({'seal-verification.json':{runDate:report.runDate,verified},'eval-component.json':component,'eval-decisions.json':report,'eval-results.json':g}))fs.writeFileSync(path.join(root,'evidence',name),JSON.stringify(value,null,2)+'\n');
 fs.writeFileSync(path.join(root,'evidence/eval-results.md'),markdown(g));
 console.log(JSON.stringify({...g,cases:undefined},null,2));
 if(!report.complete||!g.passBar)process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error('Evaluation failed: '+(e.message.startsWith('seal_mismatch:')?e.message:'offline schema or execution error'));process.exitCode=1;});
module.exports={main};
