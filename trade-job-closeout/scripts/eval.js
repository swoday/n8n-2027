'use strict';
const path=require('node:path'),D=require('./source-digest'),H=require('./run-holdout'),G=require('./grade');
function main(argv){const a=D.flags(argv,['--cases','--labels','--out'],['--dev','--sealed','--judge-off','--simulated','--live']),f=a.flags,modes=['--judge-off','--simulated','--live'].filter(k=>f.has(k));
 if(modes.length>1||f.has('--dev')&&f.has('--sealed')||f.has('--cases')!==f.has('--labels')||f.has('--cases')&&(f.has('--dev')||f.has('--sealed')))throw Error('modes');
 const mode=modes.length?modes[0].slice(2):'deterministic',dataset=f.has('--sealed')?'sealed':f.has('--cases')?'custom':'dev';
 console.log('mode='+mode+'; judge_mode=not_applicable; GATE_ENABLED='+a.gateEnabled);
 const cases=D.readJSON(f.get('--cases')||path.join(D.root,dataset==='sealed'?'answer-key/cases.json':'fixtures/dev-cases.json')),labels=D.readJSON(f.get('--labels')||path.join(D.root,dataset==='sealed'?'answer-key/labels.json':'fixtures/dev-labels.json'));
 const result={...G.evaluate(cases,labels,H.execute(cases,{gateEnabled:a.gateEnabled,mode}),{planned:dataset==='sealed'}),dataset};
 D.save(f.get('--out')||path.join(D.root,'evidence/eval-'+(modes.length?mode:dataset)+'.json'),result);console.log(JSON.stringify(result));return result;
}
if(require.main===module)try{main(process.argv.slice(2));}catch{D.failed('invalid evaluation input; explicit --gate-enabled true|false required');}
module.exports={main};
