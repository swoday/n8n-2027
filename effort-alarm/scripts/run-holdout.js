'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{handleEvent}=require('../lib/engine'),{createMock}=require('../lib/adapters'),{createJudge}=require('../lib/jev'),{session}=require('./live-smoke');
const fields=require('../lib/schema').fields;
function runtimeInput(c){
 const value=c?.input||c||{},input={};
 for(const key of ['events','historyState','accounts','now'])if(Object.hasOwn(value,key))input[key]=structuredClone(value[key]);
 if(Array.isArray(input.events))input.events=input.events.map(e=>{
  if(!e||typeof e!=='object'||Array.isArray(e))return e;
  const out={};for(const k of fields)if(Object.hasOwn(e,k))out[k]=e[k];
  if(Object.keys(e).some(k=>!fields.includes(k)))out.unexpectedInput=true;
  return out;
 });
 return input;
}
function simulatedScenario(scenario){
 return createJudge({simulated:true,timeoutMs:20,transport:async()=>{
  if(!scenario||scenario.mode==='off')throw Error('judge_transport_error');
  if(scenario.mode==='timeout'||scenario.latencyMs>=5000)throw Error('judge_timeout');
  if(scenario.mode==='http_error'||(Object.hasOwn(scenario,'statusCode')?scenario.statusCode:200)!==200)throw Error('judge_http');
  if(!['ok','low_confidence','topic_conflict'].includes(scenario.mode)||Object.hasOwn(scenario,'rawResponse'))return scenario.rawResponse??{};
  return {model:'jev-1.14.0',answers:Object.fromEntries(Object.entries(scenario.answers||{}).map(([k,noul])=>[k,{type:'noul',noul}])),usage:Object.hasOwn(scenario,'usage')?scenario.usage:{input_tokens:100,output_tokens:10}};
 }});
}
async function runCases(cases,{live=false,scenarios=null,mode=null,switches=null}={}){
 if(!Array.isArray(cases))throw Error('cases_schema');
 const liveSession=live?session({live:true}):null,results=[],records=[],started=new Date().toISOString();
 try{
  for(let i=0;i<cases.length;i++){
   const c=cases[i],input=runtimeInput(c),events=input.events;
   const ordered=Array.isArray(events)?[...events].sort((a,b)=>(Date.parse(a?.at)||0)-(Date.parse(b?.at)||0)):[];
   const event=ordered.at(-1)||null,store=createMock(),begin=performance.now();
   const judge=live?liveSession.judge:scenarios?simulatedScenario(scenarios[i]):createJudge();
   // The offline harness opts in to processing unless explicitly paused. Live
   // capability and the runtime itself retain their strict fail-paused defaults.
   const decision=await handleEvent(event,{history:{events:input.events,historyState:input.historyState},accounts:input.accounts,now:input.now,judge,store,env:switches||{EFFORT_ALARM_PAUSED:process.env.EFFORT_ALARM_PAUSED??(live?undefined:'false'),EFFORT_ALARM_JUDGE_PAUSED:process.env.EFFORT_ALARM_JUDGE_PAUSED??(live?undefined:'false')}});
   results.push({ref:c.ref??c.input?.ref??null,inputHash:crypto.createHash('sha256').update(JSON.stringify(input)).digest('hex'),durationMs:performance.now()-begin,decision});
   records.push({ref:c.ref,audit:store.snapshot()});
  }
  return {set:'supplied-inputs',runDate:started,sourceDigest:crypto.createHash('sha256').update(JSON.stringify(require('../config/source-digests.json'))).digest('hex'),mode:mode||(live?'live':scenarios?'simulated-combined':'judge-off-component'),caseCount:cases.length,results,records,spend:liveSession?liveSession.finish():{spentUsd:0,calls:[],live:false},complete:results.every(r=>r.decision.completed)};
 }finally{liveSession?.close();}
}
function args(argv){
 const out={live:false};
 for(let i=0;i<argv.length;i++){const k=argv[i];if(k==='--live'&&!out.live)out.live=true;else if(['--cases','--out'].includes(k)&&!out[k]&&argv[i+1]&&!argv[i+1].startsWith('--'))out[k]=argv[++i];else throw Error('arguments');}
 if(!out['--cases']||!out['--out'])throw Error('Usage: --cases <file> --out <file> [--live]');return out;
}
function outputPath(file){
 const root=path.resolve(__dirname,'../evidence'),out=path.resolve(file);
 if(!out.startsWith(root+path.sep)||path.extname(out)!=='.json'||/jev-(spend|lock)/.test(out)||fs.existsSync(out))throw Error('output_boundary');
 let dir=path.dirname(out);while(dir.startsWith(root)){if(fs.existsSync(dir)&&fs.realpathSync(dir)!==dir)throw Error('output_symlink');dir=path.dirname(dir);}
 return out;
}
function inputPath(file){const resolved=fs.realpathSync(path.resolve(file));if(resolved.split(path.sep).includes('answer-key'))throw Error('sealed_input_boundary');return resolved;}
async function main(){
 const a=args(process.argv.slice(2)),out=outputPath(a['--out']),data=JSON.parse(fs.readFileSync(inputPath(a['--cases']),'utf8'));
 const cases=Array.isArray(data)?data:data.cases;
 // A manually supplied case pack is a test harness. Scenario data stays outside runtimeInput.
 const scenarios=!a.live&&Array.isArray(cases)&&cases.some(c=>Object.hasOwn(c,'judgeScenario'))?cases.map(c=>c.judgeScenario):null;
 const report=await runCases(cases,{live:a.live,scenarios});
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({mode:report.mode,cases:report.caseCount,complete:report.complete,spentUsd:report.spend.spentUsd}));if(!report.complete)process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('Holdout run failed; no customer text or credentials logged.');process.exitCode=1;});
module.exports={runtimeInput,simulatedScenario,runCases,args,outputPath,inputPath};
