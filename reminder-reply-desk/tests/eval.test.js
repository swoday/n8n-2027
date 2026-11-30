'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {parseArgs,runEval,openLedger}=require('../scripts/eval');
const {reserve}=require('../lib/jev');
// Intent-focused evaluator tests now include the mandatory passing safety call.
const withSafety=fetchIntent=>async(url,init)=>JSON.parse(init.body).questions.harm
  ?{ok:true,json:async()=>({model:'jev-1.14.0',answers:{harm:{type:'choice',choice:'NO',confidence:1},opt_out:{type:'choice',choice:'NO',confidence:1}},usage:{input_tokens:100,output_tokens:0}})}
  :fetchIntent(url,init);
function fixture() {
  const dir=fs.mkdtempSync(path.join(__dirname,'../evidence/.test-reply-desk-'));
  const input=path.join(dir,'input.jsonl'),key=path.join(dir,'key.jsonl');
  fs.writeFileSync(input,JSON.stringify({id:'a',reply_text:'YES',expected_route:'CANCEL',hidden:'never pass to runtime'})+'\n');
  fs.writeFileSync(key,JSON.stringify({id:'a',expected_route:'CONFIRM',also_acceptable:[],expected_urgent:false})+'\n');
  return {dir,input,key,options:{mode:'offline',suite:'replies',inputs:input,key,out:path.join(dir,'report')}};
}
test('CLI rejects modes, unknown flags, missing values, invalid suites and unpaired paths',()=>{
  for(const args of [['--live','--offline'],['--wat'],['--suite'],['--suite','other'],['--inputs','somewhere'],['--offline','--offline']]) assert.throws(()=>parseArgs(args));
  assert.equal(parseArgs([]).mode,'offline');assert.equal(parseArgs(['--help']).help,true);
});
test('offline eval makes no network calls with key present and labels cannot affect inference',async()=>{
  const f=fixture(),previous=globalThis.fetch,oldKey=process.env.TYPESAFE_API_KEY;
  process.env.TYPESAFE_API_KEY='synthetic-key';globalThis.fetch=async()=>assert.fail('offline called fetch');
  try {
    const r=await runEval(f.options);assert.equal(r.replies.correct,1);assert.equal(r.provider_calls,0);assert.equal(r.cost.average_of_each_run_usd,0);assert.equal(r.full_acceptance,false);
    assert.equal(r.rows[0].prediction.route,'CONFIRM');
    for(const ext of ['.json','.md','-runs.jsonl']) assert.equal(fs.existsSync(f.options.out+ext),true);
    assert.equal(fs.readFileSync(f.options.out+'.json','utf8').includes('never pass to runtime'),false);
  } finally {globalThis.fetch=previous;if(oldKey===undefined)delete process.env.TYPESAFE_API_KEY;else process.env.TYPESAFE_API_KEY=oldKey;fs.rmSync(f.dir,{recursive:true,force:true});}
});
for(const [name,rows] of [['empty',''],['duplicate','{"id":"a"}\n{"id":"a"}\n'],['mismatch','{"id":"other"}\n'],['malformed','{"id":"a","expected_route":"WHATEVER"}\n']]) test('custom key '+name+' fails without canonical fallback',async()=>{
  const f=fixture();try{fs.writeFileSync(f.key,rows);await assert.rejects(runEval(f.options));}finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('live missing key fails, never silently offline',async()=>{
  const f=fixture(),old=process.env.TYPESAFE_API_KEY;delete process.env.TYPESAFE_API_KEY;
  try{await assert.rejects(runEval({...f.options,mode:'live'}),/requires TYPESAFE_API_KEY/);}finally{if(old!==undefined)process.env.TYPESAFE_API_KEY=old;fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('ledger persists outstanding reservations, serializes access and never silently resets',()=>{
  const f=fixture(),file=path.join(f.dir,'budget.json');
  try {
    const first=openLedger(file);reserve(first.ledger);assert.throws(()=>openLedger(file));first.close();
    const second=openLedger(file);assert.equal(second.ledger.charged,0.01);assert.equal(second.ledger.attempts,1);second.close();
    fs.writeFileSync(file,'broken');assert.throws(()=>openLedger(file));assert.equal(fs.readFileSync(file,'utf8'),'broken');
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('live records mocked model veto, never reports provisional threshold as validated',async()=>{
  const f=fixture();fs.writeFileSync(f.input,'{"id":"a","reply_text":"different arrangement"}\n');fs.writeFileSync(f.key,'{"id":"a","expected_route":"HUMAN","also_acceptable":[],"expected_urgent":false}\n');
  try {
    const r=await runEval({...f.options,mode:'live'},{apiKey:'synthetic-key',verifiedMaxInputTokens:16000,ledgerPath:path.join(f.dir,'ledger.json'),thresholds:{version:'test-provisional',calibrated:false,threshold:0.9,model:'jev-1.14.0'},fetchImpl:withSafety(async()=>({ok:true,json:async()=>({model:'jev-1.14.0',answers:{intent:{type:'choice',choice:'CONFIRM',confidence:0.99}},usage:{input_tokens:100,output_tokens:0}})}))});
    assert.equal(r.provider_calls,2);assert.equal(r.safety_calls,1);assert.equal(r.intent_calls,1);assert.equal(r.pass,false);assert.equal(r.live_validated,false);assert.equal(r.rows[0].prediction.route,'HUMAN');assert.equal(r.rows[0].prediction.jev.usage.input_tokens,100);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('custom all reads only paired directories and passes both nonempty suites',async()=>{
  const f=fixture(),inputDir=path.join(f.dir,'inputs'),keyDir=path.join(f.dir,'keys'),original=fs.readFileSync;
  fs.mkdirSync(inputDir);fs.mkdirSync(keyDir);
  fs.copyFileSync(f.input,path.join(inputDir,'replies.jsonl'));fs.copyFileSync(f.key,path.join(keyDir,'replies.jsonl'));
  fs.writeFileSync(path.join(inputDir,'schedule.jsonl'),JSON.stringify({id:'s',appointment:{ref:'slot',start_local:'2027-02-10T15:00',created_at:'2027-02-01T00:00:00Z',status:'cancelled',opted_out:false}})+'\n');
  fs.writeFileSync(path.join(keyDir,'schedule.jsonl'),'{"id":"s","expected_reminders":[]}\n');
  fs.readFileSync=function(file,...args){if(String(file).includes('answer-key'))throw Error('Canonical read forbidden');return original.call(this,file,...args);};
  try{const r=await runEval({...f.options,suite:'all',inputs:inputDir,key:keyDir});assert.equal(r.full_acceptance,true);assert.equal(r.replies.total,1);assert.equal(r.schedule.exact,1);}finally{fs.readFileSync=original;fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('persisted budget is observed by a second process',()=>{
  const {spawnSync}=require('node:child_process'),f=fixture(),file=path.join(f.dir,'budget.json');
  try{
    const first=openLedger(file);reserve(first.ledger);first.close();
    const code="const {openLedger}=require('./scripts/eval');const b=openLedger(process.argv[1]);if(b.ledger.charged!==0.01||b.ledger.attempts!==1)process.exitCode=1;b.close();";
    const child=spawnSync(process.execPath,['-e',code,file],{cwd:path.join(__dirname,'..'),encoding:'utf8'});
    assert.equal(child.status,0,child.stderr);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('live economics averages individual run records and separately reports called workflows',async()=>{
  const f=fixture();fs.writeFileSync(f.input,'{"id":"a","reply_text":"yes"}\n{"id":"b","reply_text":"different arrangement"}\n');
  fs.writeFileSync(f.key,'{"id":"a","expected_route":"CONFIRM","also_acceptable":[],"expected_urgent":false}\n{"id":"b","expected_route":"HUMAN","also_acceptable":[],"expected_urgent":false}\n');
  try{
    const r=await runEval({...f.options,mode:'live'},{apiKey:'synthetic-key',verifiedMaxInputTokens:16000,ledgerPath:path.join(f.dir,'ledger.json'),thresholds:{version:'mock-calibrated',status:'mock only',calibrated:true,threshold:0.9},fetchImpl:withSafety(async()=>({ok:true,json:async()=>({model:'jev-1.14.0',answers:{intent:{type:'choice',choice:'CONFIRM',confidence:0.99}},usage:{input_tokens:100,output_tokens:0}})}))});
    assert.equal(r.rows[0].cost_usd,100*0.042/1e6);assert.equal(r.rows[1].provider.length,2);assert.equal(r.rows[1].prediction.reason,'code_veto');assert.equal(r.rows[1].prediction.jev.usage.input_tokens,100);
    assert.equal(r.cost.average_of_each_run_usd,(r.rows[0].cost_usd+r.rows[1].cost_usd)/2);assert.equal(r.cost.average_jev_call_workflow_usd,r.cost.average_of_each_run_usd);assert.equal(r.safety_calls,2);assert.equal(r.intent_calls,1);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('settled invalid answer routes HUMAN and subsequent eval cases still call provider',async()=>{
  const f=fixture();let calls=0;
  fs.writeFileSync(f.input,[{id:'a',reply_text:'a different arrangement please'},{id:'b',reply_text:'another arrangement please'}].map(x=>JSON.stringify(x)).join('\n')+'\n');
  fs.writeFileSync(f.key,['a','b'].map(id=>JSON.stringify({id,expected_route:'HUMAN',also_acceptable:[],expected_urgent:false})).join('\n')+'\n');
  const ledgerPath=path.join(f.dir,'ledger.json');
  try {
    const r=await runEval({...f.options,mode:'live'},{apiKey:'mock',verifiedMaxInputTokens:16000,ledgerPath,fetchImpl:withSafety(async()=>{
      calls++;return {ok:true,json:async()=>({model:'jev-1.14.0',answers:{intent:calls===1?{type:'choice',choice:'INVALID',confidence:0.9}:{type:'choice',choice:'HUMAN',confidence:0.87,probabilities:{CONFIRM:0,RESCHEDULE:0,CANCEL:0.1,HUMAN:0.9}}},usage:{input_tokens:429,output_tokens:54}})};
    })});
    assert.equal(calls,2);assert.equal(r.provider_calls,4);assert.equal(r.safety_calls,2);assert.equal(r.intent_calls,2);assert.equal(r.replies.correct,2);
    assert.equal(r.rows[0].prediction.reason,'jev_failure');
    assert.equal(r.rows[1].prediction.reason,'unavailable_calibration_or_low_confidence');
    assert.ok(r.rows.every(row=>row.provider.length===2&&row.provider.every(c=>c.billing_known&&!c.disabled)));
    assert.ok(Math.abs(r.cost.measured_usd-1058*0.042/1e6)<1e-12);
    const persisted=JSON.parse(fs.readFileSync(ledgerPath,'utf8'));assert.equal(persisted.disabled,false);assert.equal(persisted.attempts,4);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});

test('shipped threshold config is frozen calibrated-1 for jev-1.14.0',()=>{
  const config=JSON.parse(fs.readFileSync(path.join(__dirname,'../config/thresholds.json'),'utf8'));
  assert.equal(config.version,'calibrated-1');assert.equal(config.calibrated,true);
  assert.equal(config.threshold,0.9);assert.equal(config.model,'jev-1.14.0');
});

test('safety config CLI path and rules-only baseline flag are accepted',()=>{
  const o=parseArgs(['--safety-config','custom.json','--rules-only-baseline']);assert.equal(o['safety-config'],'custom.json');assert.equal(o.baseline,true);
});
test('live safety config comes from injected options or CLI file and blocks provisional acceptance',async()=>{
  const f=fixture(),safetyPath=path.join(f.dir,'safety.json');
  const safetyConfig={...require('../config/safety.json'),calibrated:true};
  const deps={apiKey:'mock',verifiedMaxInputTokens:16000,ledgerPath:path.join(f.dir,'budget.json'),thresholds:{calibrated:true,threshold:0.9},fetchImpl:withSafety(async()=>assert.fail('routine confirm needs no intent'))};
  fs.writeFileSync(safetyPath,JSON.stringify(safetyConfig));
  try{
    const accepted=await runEval({...f.options,mode:'live','safety-config':safetyPath},deps);assert.equal(accepted.pass,true);assert.equal(accepted.safety_calls,1);assert.equal(accepted.intent_calls,0);assert.equal(accepted.provider_calls,1);assert.equal(accepted.safety_config.calibrated,true);
    const provisional=await runEval({...f.options,mode:'live'},{...deps,safetyConfig:{...safetyConfig,calibrated:false}});assert.equal(provisional.pass,false);assert.equal(provisional.live_validated,false);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
