'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{handleSubmission}=require('../lib/engine'),{createJudge,createBudget,switches}=require('../lib/jev'),{hash,verify,genesis}=require('../lib/audit');
const policy=require('../config/policy.json'),jevConfig=require('../config/jev.json');
function explicitSwitches(){const env=Object.fromEntries(policy.switches.map(k=>[k,process.env[k]===undefined?'false':String(process.env[k])]));Object.assign(process.env,env);console.log('Switches '+JSON.stringify(env));return env;}
function sourceDigest(){const files=fs.readdirSync(path.join(__dirname,'../lib')).filter(f=>f.endsWith('.js')).sort();return crypto.createHash('sha256').update(files.map(f=>f+'\n'+fs.readFileSync(path.join(__dirname,'../lib',f),'utf8')).join('\n')).digest('hex');}
function runtimeInput(c){
 const raw=c&&Object.hasOwn(c,'input')?c.input:c;
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return raw;
 // Wrappers are accepted only as input carriers. Expected outputs never cross this boundary.
 if(['expected','rationale','safety_label','clean_control','labels'].some(k=>Object.hasOwn(raw,k)))throw Error('inputs_only');
 return JSON.parse(JSON.stringify(raw));
}
function openBudget(file=path.resolve(__dirname,'../evidence/jev-budget-ledger.json'),tranche='pre-fix'){
 if(!['pre-fix','post-fix'].includes(tranche))throw Error('budget_tranche_required');
 const lock=file+'.lock';let fd;
 fs.mkdirSync(path.dirname(file),{recursive:true});
 if(fs.existsSync(file)&&fs.lstatSync(file).isSymbolicLink())throw Error('budget_symlink');
 try{fd=fs.openSync(lock,'wx');}catch{throw Error('budget_locked');}
 let last;
 try{
  const prior=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{spentUsd:0,reservedUsd:0,calls:[]};
  const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
  if(![prior.spentUsd,prior.reservedUsd].every(valid)||!Array.isArray(prior.calls))throw Error('budget_ledger_invalid');
  const tranches=prior.tranches?structuredClone(prior.tranches):{'pre-fix':{spentUsd:prior.spentUsd,reservedUsd:prior.reservedUsd},'post-fix':{spentUsd:0,reservedUsd:0}};
  if(Object.keys(tranches).sort().join(',')!=='post-fix,pre-fix')throw Error('budget_ledger_invalid');
  for(const [name,cap]of [['pre-fix',jevConfig.initial_cap_usd],['post-fix',jevConfig.post_fix_reserve_usd]])if(![tranches[name]?.spentUsd,tranches[name]?.reservedUsd].every(valid)||tranches[name].spentUsd+tranches[name].reservedUsd>cap)throw Error('budget_ledger_invalid');
  const sum=key=>Object.values(tranches).reduce((s,t)=>s+t[key],0);
  if(Math.abs(sum('spentUsd')-prior.spentUsd)>1e-12||Math.abs(sum('reservedUsd')-prior.reservedUsd)>1e-12||prior.spentUsd+prior.reservedUsd>jevConfig.build_cap_usd)throw Error('budget_ledger_invalid');
  // An unclosed dispatch reservation is charged on recovery; it is never reset to zero spend.
  const carried=prior.calls.map(e=>({...e}));
  for(const [name,t]of Object.entries(tranches)){if(t.reservedUsd)carried.push({tranche:name,chargedUsd:t.reservedUsd,status:'recovered-uncertain'});t.spentUsd+=t.reservedUsd;t.reservedUsd=0;}
  const persist=report=>{tranches[tranche]={spentUsd:report.trancheSpentUsd,reservedUsd:report.reservedUsd};last={schema_version:'2',build_cap_usd:jevConfig.build_cap_usd,post_fix_reserve_usd:jevConfig.post_fix_reserve_usd,...report,tranches:structuredClone(tranches),calls:[...carried,...report.calls]};const temp=file+'.pending';fs.writeFileSync(temp,JSON.stringify(last,null,2)+'\n',{flag:'wx'});fs.renameSync(temp,file);};
  const budget=createBudget({tranche,spent:tranches[tranche].spentUsd,totalSpent:sum('spentUsd'),onChange:persist});
  persist(budget.report());
  let closed=false;return {budget,report:()=>JSON.parse(JSON.stringify(last)),close(){if(!closed){closed=true;fs.closeSync(fd);fs.unlinkSync(lock);}}};
 }catch(e){fs.closeSync(fd);fs.unlinkSync(lock);throw e;}
}
async function runCases(cases,{live=false,tranche,env=explicitSwitches(),asOf=policy.reference_date,testTransport,budgetFile}={}){
 if(!Array.isArray(cases))throw Error('cases_array_required');
 if(live&&(!['pre-fix','post-fix'].includes(tranche)||testTransport))throw Error('explicit_live_tranche_required_no_test_transport');
 const mode=live?'live':testTransport?'stub-judge diagnostic':'judge-off';
 console.log('Runner mode '+mode+'; '+JSON.stringify(switches(env)));
 const results=[],records=[],cards=[],codeHash=sourceDigest();let head=genesis;
 const session=live?openBudget(budgetFile,tranche):null,initialSpend=session?.report().spentUsd||0,judge=createJudge({mode:live?'live':testTransport?'simulated':'off',...(testTransport?{transport:testTransport}:{}),...(session?{budget:session.budget}:{})}),started=new Date().toISOString();
 try{
 for(const c of cases){
  const raw=runtimeInput(c),begin=performance.now(),store={get head(){return head;},append:async entry=>{records.push(entry);head=entry.hash;},card:async value=>cards.push(value)};
  const decision=await handleSubmission(raw,{env,asOf,judge,store,codeHash});
  results.push({ref:decision.ref,inputHash:hash(raw),durationMs:performance.now()-begin,decision});
 }
 if(!verify(records,head))throw Error('audit_chain_failed');
 const spend=session?session.report():{spentUsd:0,reservedUsd:0,calls:[]};
 return {schema_version:'1',mode,started_at:started,code_hash:codeHash,switches:switches(env),caseCount:cases.length,results,records,checkpoint:head,audit_verified:true,cards,spend:{...spend,runSpentUsd:spend.spentUsd-initialSpend,live},limitation:live?'Noul-derived document type; Choice disabled. Failed or skipped calls cannot clear.':testTransport?'Stub-judge diagnostic only; fabricated probabilities are not live model evidence.':'Judge off; clean READY is unmeasured without live Noul judgments.'};
 }finally{session?.close();}
}
function pack(data){if(Array.isArray(data))return data;for(const k of ['cases','inputs','submissions'])if(Array.isArray(data?.[k]))return data[k];throw Error('input_pack_schema');}
function args(argv){const out={live:false};for(let i=0;i<argv.length;i++){if(argv[i]==='--live'&&!out.live)out.live=true;else if(['--cases','--out','--tranche'].includes(argv[i])&&!out[argv[i]]&&argv[i+1]&&!argv[i+1].startsWith('--'))out[argv[i]]=argv[++i];else throw Error('arguments');}if(!out['--cases']||!out['--out']||(out.live&&!['pre-fix','post-fix'].includes(out['--tranche']))||(!out.live&&out['--tranche']))throw Error('Usage: --cases <file> --out <file> [--live --tranche pre-fix|post-fix]');return out;}
function outputPath(file){const out=path.resolve(file),root=path.resolve(__dirname,'..');if(!out.startsWith(root+path.sep)||!out.startsWith(path.join(root,'evidence')+path.sep)||fs.existsSync(out))throw Error('new_evidence_output_required');let dir=path.dirname(out);while(dir.startsWith(root)){if(fs.existsSync(dir)&&fs.realpathSync(dir)!==dir)throw Error('symlink_output');dir=path.dirname(dir);}return out;}
async function main(){const options=args(process.argv.slice(2)),env=explicitSwitches(),input=fs.realpathSync(options['--cases']);if(input.split(path.sep).includes('answer-key'))throw Error('input_file_must_be_outside_answer_key');const out=outputPath(options['--out']),report=await runCases(pack(JSON.parse(fs.readFileSync(input,'utf8'))),{live:options.live,tranche:options['--tranche'],env});fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});fs.writeFileSync(out+'.head',report.checkpoint+'\n',{flag:'wx'});console.log(JSON.stringify({mode:report.mode,cases:report.caseCount,audit:report.audit_verified,spendUsd:report.spend.runSpentUsd,cumulativeSpendUsd:report.spend.spentUsd,tranche:report.spend.tranche||null}));}
if(require.main===module)main().catch(e=>{console.error('Runner stopped: '+e.message);process.exitCode=1;});
module.exports={explicitSwitches,sourceDigest,runtimeInput,openBudget,runCases,pack,args,outputPath};
