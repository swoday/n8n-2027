'use strict';
const schema=require('./schema'),split=require('./split'),bind=require('./bind'),sources=require('./sources'),checks=require('./checks'),floor=require('./floor'),verdict=require('./verdict'),jev=require('./jev'),audit=require('./audit'),{validateSnapshot}=require('./adapters');
const policy=require('../config/policy.json');
const configDigest=audit.hash({policy,jev:require('../config/jev.json'),lexicon:require('../config/lexicon.json'),channels:require('../config/channels.json')});
const implementationDigest=audit.hash(require('../config/source-digests.json'));
function paused(server){return server.env?.SOURCECHECK_PAUSED!=='false';}
function holdAll(run,reason){
 run.reasons=[...new Set([...run.reasons,reason])];run.pagePass=false;run.hold=true;
 for(const s of run.statements){if(s.verdict==='CORRECT')s.verdict='NOT_SURE';s.hold=true;s.reasons=[...new Set([...s.reasons,reason])].sort();}
 run.verdict=run.reasons.some(r=>floor.protectedClasses.some(f=>r==='document_boundary_'+f))||run.statements.some(s=>s.verdict==='PERSON')?'PERSON':run.statements.some(s=>s.verdict==='WRONG')?'WRONG':'NOT_SURE';
}
async function handle(raw,adapters,serverConfig={}){
 const server=serverConfig,clock=server.clock||Date.now;
 const run={ref:typeof raw?.ref==='string'?raw.ref:'invalid',channel:typeof raw?.channel==='string'?raw.channel:null,statements:[],coverage:{complete:false},pagePass:false,verdict:'NOT_SURE',hold:true,reasons:[],provenance:'rules-only',configDigest,implementationDigest,costUsd:0};
 const startSpend=server.judge?.budget?.report().spentUsd||0;
 let at;
 try{
  at=clock();if(!Number.isSafeInteger(at)||at<=0)throw Error('invalid_clock');
  const validation=schema.validateEnvelope(raw),text=typeof raw?.text==='string'?raw.text:'';
  const doc=split.document(text);run.coverage={...doc.coverage};run.reasons.push(...validation.errors,...doc.holds);
  if(paused(server))run.reasons.push('paused_entry');
  let pack,links,sourceErrors=[];
  if(validation.ok&&!paused(server)){
   const snapshot=await adapters.snapshot();pack=snapshot.products;links=snapshot.links;
   sourceErrors=validateSnapshot(pack);if(!links||!Array.isArray(links.links))sourceErrors.push('invalid_links_snapshot');
  }else sourceErrors.push('snapshot_not_loaded');
  run.reasons.push(...sourceErrors);
  const coverage=split.verifyCoverage(text,doc);if(!coverage.ok)run.reasons.push(...coverage.errors);
  const documentFlags=floor.scan({text});
  if(documentFlags.includes('injected_approval'))run.reasons.push('untrusted_document_instruction');
  const localFlags=doc.statements.flatMap(s=>floor.scan(s));
  // Only risks absent from every individual span can originate across a boundary.
  const crossBoundaryFlags=documentFlags.filter(f=>!localFlags.includes(f));
  let previousProductRefs=[];
  for(const statement of doc.statements){
   statement.context={...statement.context,previousProductRefs};
   const codeFlags=floor.mergeAddOnly(coverage.ok?[]:documentFlags,floor.scan(statement));
   const binding=sourceErrors.length?{productRefs:[],errors:['snapshot_unavailable']}:bind.statement(statement,pack,raw.productHints);
   previousProductRefs=binding.errors.length?[]:binding.productRefs;
   const evidence=sourceErrors.length?{claimBindings:[],uncoveredClaims:[statement.text],errors:[]}:sources.find(statement,binding,pack,links);
   const closed=checks.closed(statement,evidence,links||{links:[]});
   const errors=[...run.reasons,...binding.errors,...evidence.errors];
   const complete=coverage.ok&&doc.holds.length===0&&evidence.uncoveredClaims.length===0&&binding.errors.length===0&&evidence.claimBindings.length>0;
   const state={statement:{text:statement.text,start:statement.start,end:statement.end,context:statement.context},bindings:(pack?.products||[]).filter(p=>binding.productRefs.includes(p.ref)).map(p=>({ref:p.ref,name:p.name,aliases:p.aliases})),evidence:evidence.claimBindings.map(({sourceHash,...b})=>b),packVersion:pack?.packVersion||null,codeFlags,checks:closed,coverage:{complete,uncoveredClaims:evidence.uncoveredClaims}};
   let judged={ok:false,reason:'judge_off'},trusted={ok:false,reason:'judge_off'};
   if(validation.ok&&!sourceErrors.length&&!paused(server)&&server.env?.SOURCECHECK_JUDGE_ENABLED==='true'&&server.judge){
    try{judged=await server.judge.run(state,{paused:()=>paused(server)});trusted=jev.consume(server.judge,judged,state,clock);}catch{trusted={ok:false,reason:'judge_transport_error'};}
   }
   if(!trusted.ok)errors.push(trusted.reason);
   else errors.push(...trusted.errors);
   if(paused(server))errors.push('paused_after_judge');
   const decision=verdict.decide({floor:codeFlags,judgeFlags:trusted.flags||[],checks:closed,complete,trustedJudge:trusted.ok,errors});
   const judge=trusted.ok?{...trusted.receipt}: {provenance:'none',failure:trusted.reason};
   run.statements.push({...statement,...decision,productRefs:binding.productRefs,claimBindings:evidence.claimBindings,uncoveredClaims:evidence.uncoveredClaims,checks:closed,judge});
  }
  run.reasons.push(...crossBoundaryFlags.map(f=>'document_boundary_'+f));
  run.verdict=crossBoundaryFlags.some(f=>floor.protectedClasses.includes(f))||run.statements.some(s=>s.verdict==='PERSON')?'PERSON':run.statements.some(s=>s.verdict==='WRONG')?'WRONG':run.reasons.length===0&&run.statements.length&&run.statements.every(s=>s.verdict==='CORRECT')?'CORRECT':'NOT_SURE';
  run.pagePass=validation.ok&&coverage.ok&&!run.reasons.length&&run.statements.length>0&&run.statements.every(s=>s.verdict==='CORRECT');
  run.hold=!run.pagePass;
  run.provenance=run.statements.some(s=>s.judge.provenance==='live')?'live':run.statements.some(s=>s.judge.provenance==='simulated')?'simulated':'rules-only';
  if(paused(server))holdAll(run,'paused_before_audit');
  run.costUsd=(server.judge?.budget?.report().spentUsd||0)-startSpend;
  const event={ref:run.ref,at:new Date(at).toISOString(),inputDigest:audit.hash(raw??null),configDigest,implementationDigest,result:JSON.parse(JSON.stringify(run))};
  const items=run.hold?[{ref:'queue-'+audit.hash({ref:run.ref,input:event.inputDigest}).slice(0,24),runRef:run.ref,at:event.at,ownerRole:'Ridgeway Garage Supplies office manager',reason:run.verdict}]:[];
  // Held runs may persist during a pause, while pass commits require a fresh switch check.
  const receipt=await adapters.commit(event,items,()=>run.hold||!paused(server));
  if(!receipt?.ok||typeof receipt.head!=='string')throw Error('persistence_unacknowledged');
  run.audit={head:receipt.head,at:event.at};
  if(paused(server))holdAll(run,'paused_before_summary');
  return run;
 }catch{
  holdAll(run,'runtime_or_persistence_failure');
  run.failureReceipt={ref:run.ref,at:Number.isSafeInteger(at)?new Date(at).toISOString():null,reason:'runtime_or_persistence_failure',durable:false};
  return run;
 }
}
module.exports={handle,paused};

