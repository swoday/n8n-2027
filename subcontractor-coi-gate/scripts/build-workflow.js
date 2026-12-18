'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),name='Subcontractor Insurance Gate';
const files=['lib/schema.js','lib/channels.js','lib/adapters.js','lib/normalise.js','lib/floor.js','lib/checks.js','lib/jev.js','lib/router.js','lib/engine.js','lib/templates.js','lib/audit.js','config/submission-schema.json','config/channels.json','config/register.json','config/trade-minimums.json','config/endorsements.json','config/policy.json','config/lexicon.json','config/jev.json'];
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function bundle(){
 const factories=files.map(file=>JSON.stringify(file)+': function(module,exports,require){\n'+(file.endsWith('.json')?'module.exports='+read(file).trim()+';':read(file))+'\n}').join(',\n');
 return `const modules={${factories}};\nconst cache={};\nfunction load(id){if(cache[id])return cache[id].exports;if(!modules[id])throw Error('module_boundary');const m={exports:{}};cache[id]=m;function local(request){const p=id.split('/');p.pop();for(const part of request.split('/')){if(part==='..')p.pop();else if(part!=='.')p.push(part);}let file=p.join('/');if(!/\\.(js|json)$/.test(file))file+='.js';return load(file);}modules[id](m,m.exports,local);return m.exports;}\n`;
}
function build(){
 const digest=crypto.createHash('sha256').update(files.map(f=>f+'\n'+read(f)).join('\n')).digest('hex'),runtime=bundle(),fixture=JSON.parse(read('fixtures/dev/dev-01-clean-coi.json'));
 const envCode=`const env={};for(const key of ['COI_GATE_PAUSED','COI_JUDGE_PAUSED','COI_CARDS_PAUSED']){try{env[key]=String($env[key]??'true');}catch{env[key]='true';}}`;
 const engineCode=runtime+`\n${envCode}\nconst entries=[],cards=[];const store={head:load('lib/audit.js').genesis,append:async entry=>entries.push(entry),card:async value=>cards.push(value)};\nconst decision=await load('lib/engine.js').handleSubmission($input.first().json.submission,{env,asOf:'2026-12-18',store,codeHash:${JSON.stringify(digest)}});\nreturn [{json:{decision,card:load('lib/templates.js').card(decision,env),audit:entries,checkpoint:entries.at(-1)?.hash||load('lib/audit.js').genesis,switches:env}}];`;
 const failureCode=runtime+`\n${envCode}\nenv.COI_GATE_PAUSED='true';let raw;try{raw=$('Load Synthetic Submission').first().json.submission;}catch{raw={};}\nlet decision;try{decision=await load('lib/engine.js').handleSubmission(raw,{env,asOf:'2026-12-18',codeHash:${JSON.stringify(digest)}});}catch{decision={schema_version:'1',ref:'workflow-failure',status:'HOLD_PAYMENT',doc_type:'unknown',reasons:['INPUT_INVALID','JUDGE_UNAVAILABLE','KILL_SWITCH'],chase_flag:'UNKNOWN',line_results:[],endorsement_results:[],judge:{red_flag:'unknown',confidence:'unavailable'}};}\nreturn [{json:{decision,card:null,error_ref:'safe-workflow-error',switches:env}}];`;
 const nodes=[],connections={};
 function add(node){node.id='coi-'+(nodes.length+1);node.position=[nodes.length*260,0];nodes.push(node);return node;}
 function code(name,jsCode){return add({name,type:'n8n-nodes-base.code',typeVersion:2,parameters:{mode:'runOnceForAllItems',jsCode},onError:'continueErrorOutput'});}
 const start=add({name:'Manual Trigger',type:'n8n-nodes-base.manualTrigger',typeVersion:1,parameters:{}});
 const sample=code('Load Synthetic Submission',envCode+`\nconsole.log('Switches '+JSON.stringify(env));return [{json:{submission:${JSON.stringify(fixture)}}}];`);
 const engine=code('Insurance Gate · single entry point',engineCode);
 engine.notes='All channels call handleSubmission: validate, resolve channel, read mock authority, normalise/floor, check every line, judge fail-closed, bind receipt, max severity. Judge is off in this export.';
 const card=code('Build Mock Card',envCode+`\nconst out=$input.first().json;if(Object.values(env).some(v=>v!=='false')){out.card=null;out.decision.reasons=[...new Set([...out.decision.reasons,'KILL_SWITCH'])].sort();if(out.decision.status!=='HOLD_PAYMENT')out.decision.status='REVIEW';}return [{json:out}];`);
 const append=code('Append Mock Decision/Audit',runtime+`\n${envCode}\nconst out=$input.first().json;if(Object.values(env).some(v=>v!=='false')){out.card=null;out.decision.reasons=[...new Set([...out.decision.reasons,'KILL_SWITCH'])].sort();if(out.decision.status!=='HOLD_PAYMENT')out.decision.status='REVIEW';}\nconst db=$getWorkflowStaticData('global');if(!Array.isArray(db.mockAudit))db.mockAudit=[];if(!load('lib/audit.js').verify(db.mockAudit,db.mockHead||load('lib/audit.js').genesis))throw Error('audit_store_integrity');\nconst source=out.audit.at(-1)?.record;if(!source)throw Error('missing_engine_audit');const entry=load('lib/audit.js').append({...source,ref:out.decision.ref,decision:out.decision,switches:env,code_hash:${JSON.stringify(digest)}},db.mockHead||load('lib/audit.js').genesis);db.mockAudit.push(entry);db.mockHead=entry.hash;out.checkpoint=entry.hash;out.audit=[entry];return [{json:out}];`);
 const queue=add({name:'Manual Review Queue',type:'n8n-nodes-base.noOp',typeVersion:1,parameters:{}});
 const failure=code('Safe Failure Router',failureCode);failure.onError='stopWorkflow';
 const optional=add({name:'Jev HTTP · disabled reference only',type:'n8n-nodes-base.httpRequest',typeVersion:4.3,disabled:true,retryOnFail:false,parameters:{method:'POST',url:'={{ $env.COI_JEV_ENDPOINT }}',authentication:'genericCredentialType',genericAuthType:'httpHeaderAuth',sendBody:true,specifyBody:'json',jsonBody:'{}',options:{timeout:1000}},credentials:{httpHeaderAuth:{name:'Jev (TypeSafe) Header Auth'}},notes:'Disconnected, disabled reference placeholder only; no request producer or receipt consumer is wired to this node. Request construction, budget gate, dispatch and receipt binding live in lib/jev.js, reached only by the CLI --live path. Exported Code entry point explicitly stays judge-off. See plan/DESIGN.md.'});
 const mock=code('Mock Register / Minimums / Ledger · disabled stand-in',"return [{json:{ref:'synthetic-authority',storage:'embedded synthetic config; no table bound'}}];");mock.disabled=true;delete mock.onError;
 const slack=add({name:'Slack send stub · disabled and unbound',type:'n8n-nodes-base.slack',typeVersion:2.3,disabled:true,parameters:{resource:'message',operation:'post',select:'channel',channelId:{__rl:true,value:'',mode:'id'},text:'Mock review card: ready for sign-off only after person review.'}});
 const send=add({name:'Email send stub · disabled and unbound',type:'n8n-nodes-base.emailSend',typeVersion:2.1,disabled:true,parameters:{fromEmail:'review@example.test',toEmail:'controller@example.test',subject:'Mock Document Control review',emailFormat:'text',text:'Person approval required.'}});
 const chain=[start,sample,engine,card,append,queue];for(let i=0;i<chain.length-1;i++)connections[chain[i].name]={main:[[{node:chain[i+1].name,type:'main',index:0}]]};
 for(const n of nodes.filter(n=>n.onError==='continueErrorOutput')){connections[n.name]??={main:[[]]};connections[n.name].main[1]=[{node:failure.name,type:'main',index:0}];}
 connections[failure.name]={main:[[{node:queue.name,type:'main',index:0}]]};
 const workflow={name,active:false,nodes,connections,settings:{executionOrder:'v1',saveDataErrorExecution:'none',saveDataSuccessExecution:'none',saveManualExecutions:false},pinData:{},meta:{syntheticOnly:true,sourceDigest:digest,judgeMode:'off',liveChoiceVerified:false}};
 function sdkValue(value,key){if(key==='credentials')return '{ '+Object.entries(value).map(([k,v])=>JSON.stringify(k)+': newCredential('+JSON.stringify(v.name)+')').join(', ')+' }';if(typeof value==='string'&&value.startsWith('={{'))return 'expr('+JSON.stringify(value.slice(1))+')';if(Array.isArray(value))return '['+value.map(v=>sdkValue(v)).join(',')+']';if(value&&typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>JSON.stringify(k)+':'+sdkValue(v,k)).join(',')+'}';return JSON.stringify(value);}
 const handles=new Map(nodes.map((n,i)=>[n.name,'stage'+i]));
 let sdk="import { workflow, node, trigger, newCredential, expr } from '@n8n/workflow-sdk';\n";
 for(const n of nodes){const {type,typeVersion,id,position,...config}=n;sdk+='const '+handles.get(n.name)+' = '+(n.type.endsWith('manualTrigger')?'trigger':'node')+'('+sdkValue({type,version:typeVersion,config,output:[{json:{ref:'synthetic-sample'}}]})+');\n';}
 sdk+="export default workflow('subcontractor-coi-gate', "+JSON.stringify(name)+')\n';
 sdk+='  .add('+handles.get(start.name)+')'+chain.slice(1).map(n=>'\n  .to('+handles.get(n.name)+')').join('')+'\n';
 for(const n of nodes.filter(n=>n.onError==='continueErrorOutput'))sdk+='  .add('+handles.get(n.name)+'.onError('+handles.get(failure.name)+'))\n';
 sdk+='  .add('+handles.get(failure.name)+').to('+handles.get(queue.name)+')\n';
 for(const n of [optional,mock,slack,send])sdk+='  .add('+handles.get(n.name)+')\n';
 sdk+='  .group("Synthetic intake and review", ['+[sample,engine,card,append,failure,queue].map(n=>handles.get(n.name)).join(', ')+'], { description: "Checks synthetic evidence and prepares a person review record. Live judge and sends remain disabled." });\n';
 return {workflow,sdk};
}
function main(){
 const env={COI_GATE_PAUSED:'true',COI_JUDGE_PAUSED:'true',COI_CARDS_PAUSED:'true'};Object.assign(process.env,env);
 const result=build();if(process.argv.includes('--print-json')){process.stdout.write(JSON.stringify(result));return;}
 console.log('Switches '+JSON.stringify(env));
 if(process.argv.includes('--check')){if(read('workflow.json')!==JSON.stringify(result.workflow,null,2)+'\n'||read('workflow.sdk.ts')!==result.sdk)throw Error('source_parity');console.log('Embedded source parity PASS');return;}
 fs.writeFileSync(path.join(root,'workflow.json'),JSON.stringify(result.workflow,null,2)+'\n');fs.writeFileSync(path.join(root,'workflow.sdk.ts'),result.sdk);console.log('Inactive workflow artifacts built.');
}
if(require.main===module)try{main();}catch(e){console.error(e.message);process.exitCode=1;}
module.exports={build,bundle,files};
