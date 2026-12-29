'use strict';
const path=require('node:path'),D=require('./source-digest'),H=require('./run-holdout'),G=require('./grade');
function main(argv){const a=D.flags(argv,['--cases','--labels','--out'],['--dev','--sealed','--judge-off','--simulated','--live']),f=a.flags;
 const modes=['--judge-off','--simulated','--live'].filter(k=>f.has(k));if(modes.length>1||f.has('--dev')&&f.has('--sealed')||f.has('--cases')!==f.has('--labels')||(f.has('--cases')&&(f.has('--dev')||f.has('--sealed'))))throw Error('incompatible modes');
 const mode=modes.length?modes[0].slice(2):'live',dataset=f.has('--sealed')?'sealed':f.has('--cases')?'custom':'dev';
 const cases=f.get('--cases')||path.join(D.root,dataset==='sealed'?'answer-key/cases.json':'fixtures/dev-cases.json'),labels=f.get('--labels')||path.join(D.root,dataset==='sealed'?'answer-key/labels.json':'fixtures/dev-labels.json');
 console.log('mode='+mode+'; judge_mode=not_applicable; GATE_ENABLED='+a.gateEnabled);
 const rows=D.readJSON(cases),key=D.readJSON(labels),report=H.execute(rows,{gateEnabled:a.gateEnabled,mode}),graded={...G.evaluate(rows,key,report),dataset};
 const out=f.get('--out')||path.join(D.root,'evidence','eval-'+(modes.length?mode:dataset)+'.json');D.save(out,graded);console.log(JSON.stringify(graded));return graded;}
if(require.main===module){try{main(process.argv.slice(2));}catch{process.env.GATE_ENABLED='false';console.error('GATE_ENABLED=false; invalid evaluation input');process.exitCode=1;}}
module.exports={main};
