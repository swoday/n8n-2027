'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{runtimeInput,runCases,args,outputPath}=require('../scripts/run-holdout'),{event,accounts,snapshot,env}=require('./helpers');
test('labels and judge scenarios excluded from runtime projection',()=>{const input=runtimeInput({ref:'C-1',events:[event()],historyState:snapshot().historyState,accounts,now:'2026-12-07T10:05:00Z',highEffort:true,allowedTiers:['QUEUE'],judgeScenario:{mode:'ok'},expected:{secret:'sealed'}});a.deepEqual(Object.keys(input).sort(),['accounts','events','historyState','now']);a.equal(JSON.stringify(input).includes('sealed'),false);});
test('external runner with explicit switches uses the same entry point with judge off',async()=>{const c={ref:'EXTERNAL-1',events:[event()],historyState:snapshot().historyState,accounts,now:'2026-12-07T10:05:00Z'};const r=await runCases([c],{switches:env()});a.equal(r.results[0].decision.tier,'TRIAGE');a.equal(r.mode,'judge-off-component');a.equal(r.complete,true);a.equal(r.results[0].decision.judge.status,'judge_off');});
test('external runner preserves fail-paused defaults',async()=>{const r=await runCases([{ref:'EXTERNAL-2',events:[event()],accounts,historyState:snapshot().historyState}],{switches:{}});a.equal(r.results[0].decision.paused,true);a.equal(r.results[0].decision.mockPost,null);});
test('runner CLI requires both paths and contains output',()=>{a.equal(args(['--cases','synthetic.json','--out','evidence/result.json']).live,false);a.throws(()=>args(['--cases','x']));a.throws(()=>outputPath('/tmp/result.json'));a.throws(()=>outputPath('answer-key/result.json'));});
for(const [mode,answers,reason]of [
 ['ok',{repeated_effort:0.01,current_trading_outage:0.01,topic_relevant:0.99},null],
 ['low_confidence',{repeated_effort:0.5,current_trading_outage:0.01,topic_relevant:0.99},'judge_uncertainty'],
 ['topic_conflict',{repeated_effort:0.01,current_trading_outage:0.99,topic_relevant:0.01},'topic_conflict']
])test('offline scenario uses supplied answers and defaults '+mode,async()=>{
 const c={ref:'HARNESS',events:[event()],historyState:snapshot().historyState,accounts,now:'2026-12-07T10:05:00Z'};
 const saved={...process.env};delete process.env.EFFORT_ALARM_PAUSED;delete process.env.EFFORT_ALARM_JUDGE_PAUSED;
 try{
  const r=await runCases([c],{scenarios:[{mode,answers}]});const d=r.results[0].decision;
  a.equal(d.paused,false);a.equal(d.judge.provenance,'simulated');a.notEqual(d.judge.status,'judge_schema');
  a.deepEqual(d.judge.scores,answers);a.deepEqual(d.judge.usage,{input_tokens:100,output_tokens:10});
  if(reason)a.ok(d.reasons.includes(reason));else a.equal(d.tier,'QUEUE');
  process.env.EFFORT_ALARM_PAUSED='true';a.equal((await runCases([c],{scenarios:[{mode,answers}]})).results[0].decision.paused,true);
 }finally{for(const key of ['EFFORT_ALARM_PAUSED','EFFORT_ALARM_JUDGE_PAUSED']){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}}
});
