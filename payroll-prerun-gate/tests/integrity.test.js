'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const {clean,clone,set}=require('./helpers'),E=require('../lib/engine'),C=require('../lib/checks'),A=require('../lib/audit'),N=require('../lib/normalise'),S=require('../lib/schema'),{sha256}=require('../lib/sha256'),D=require('../scripts/source-digest'),R=require('../scripts/run-holdout'),G=require('../scripts/grade');
const row=(ref='A',input=clean(),harness_fault='NONE')=>({ref,input,harness_fault});
test('portable SHA functional vectors and redacted audit chain tamper detection',()=>{
  for(const s of ['','abc','\ud800','👋','x'.repeat(10000)])assert.equal(sha256(s),crypto.createHash('sha256').update(s).digest('hex'));
  const d=E.run(clean(),{gateEnabled:true,runRef:'A'}),a=A.append(d),b=A.append({...E.validate(d),runRef:'B'},a.hash);
  assert.equal(A.verify(a),true);assert.equal(A.verifyChain([a,b],b.hash),true);assert.equal(A.verifyChain([a],b.hash),false);assert.equal(A.verifyChain([b,a],a.hash),false);
  for(const key of A.fields){const t=clone(a);t[key]=key==='reasons'?['TAX_CODE_NOT_VALID']:key==='gateEnabled'?false:'tampered';assert.equal(A.verify(t),false,key);}
  const extra=clone(a);extra.employee_id='PRIVATE';assert.equal(A.verify(extra),false);assert.throws(()=>A.append({ref:'bad'}));assert.throws(()=>A.append(d,'wrong'));
  for(const [key,value]of [['runRef','OTHER_RUN'],['decision_at','2026-01-20T12:00:01Z'],['sourceDigest','other-source'],['configDigest','other-config'],['reasons',['KILL_SWITCH']],['gateEnabled',false]]){
    const other={...E.validate(d),[key]:value};if(key==='reasons'||key==='gateEnabled'){other.status='HOLD_PAYROLL_REVIEW';if(key==='gateEnabled')other.reasons=['KILL_SWITCH'];}
    const receipt=A.append(other);assert.equal(A.verify(receipt),true);assert.deepEqual(E.output({...d,receipt}).reasons,['AUDIT_FAILED'],key);
  }
  assert.equal(A.verify({}),false);assert.equal(A.verify(null),false);assert.equal(N.canonical({b:1,a:2}),'\{"a":2,"b":1}');
});
test('every displayed card field escapes and all decision/audit data is minimised',()=>{
  const unsafe='<script>&"\'',card=require('../lib/card').render({runRef:unsafe,decision_at:unsafe,status:unsafe,reasons:[unsafe]});
  for(const value of [card.runRef,card.decision_at,card.status,...card.reasons]){assert.ok(!value.includes('<script>'));assert.match(value,/&lt;script&gt;&amp;&quot;&#39;/);}
  const x=clean();x.row.notes='PRIVATE HELD TEXT';x.row.employee_id='EMP_PRIVATE';let receipt;
  const d=E.run(x,{gateEnabled:true,runRef:'REDACTION',persist:r=>{receipt=r;return true;}});
  const allowedDecision=[...A.fields,'card','receipt'].sort();assert.deepEqual(Object.keys(d).sort(),allowedDecision);assert.deepEqual(Object.keys(receipt).sort(),[...A.fields,'previousHash','hash'].sort());assert.deepEqual(Object.keys(d.card).sort(),['runRef','decision_at','status','reasons','humanReviewInstruction'].sort());
  for(const privateValue of ['PRIVATE HELD TEXT','EMP_PRIVATE',x.row.line_id,x.row.preparer_id,String(x.row.gross_minor)])for(const output of [JSON.stringify(d),JSON.stringify(receipt)])assert.ok(!output.includes(privateValue));
  assert.match(d.card.humanReviewInstruction,/Nothing was submitted or paid/);
  assert.ok(d.card.humanReviewInstruction.includes('A person must check the pay line and decide whether to submit it; this applies to every row, READY included.'));
});
test('wrapper-only exact reason lists, malformed gate flags, engine exception and persistence failure',()=>{
  for(const value of [false,null,'true',undefined])assert.deepEqual(E.run(clean(),{gateEnabled:value}).reasons,['KILL_SWITCH']);assert.deepEqual(E.run(clean(),{gateEnabled:true}).reasons,[]);assert.deepEqual(E.run(clean()).reasons,['KILL_SWITCH']);
  const original=C.evaluate;try{C.evaluate=()=>{throw Error('PRIVATE EXCEPTION TEXT');};const d=E.run(clean(),{gateEnabled:true});assert.deepEqual(d.reasons,['ENGINE_ERROR']);assert.ok(d.card);assert.ok(A.verify(d.receipt));assert.ok(!JSON.stringify(d).includes('PRIVATE EXCEPTION TEXT'));}finally{C.evaluate=original;}
  for(const persist of [()=>false,()=>{throw Error('PRIVATE WRITE TEXT');},true]){const d=E.run(clean(),{gateEnabled:true,persist});assert.deepEqual(d.reasons,['AUDIT_FAILED']);assert.ok(d.card);assert.ok(!JSON.stringify(d).includes('PRIVATE WRITE TEXT'));}
  assert.deepEqual(E.failure('OUTPUT_INVALID').reasons,['OUTPUT_INVALID']);assert.deepEqual(E.failure('ENGINE_ERROR').reasons,['ENGINE_ERROR']);
  for(const input of ['{','{"channel":0,"channel":1}','{"row":{"x":1,"x":2}}','{"a":1,"\\u0061":2}','{"__proto__":0,"__proto__":1}'])assert.deepEqual(E.run(input,{gateEnabled:true}).reasons,['INPUT_PARSE_ERROR']);
  const held=E.run({...clean(),channel:'OTHER'},{gateEnabled:true});assert.deepEqual(E.output({...held,status:'INVALID'}).reasons,['AUDIT_FAILED','CHANNEL_INVALID','OUTPUT_INVALID']);
  assert.deepEqual(E.output(clean()).reasons,['AUDIT_FAILED','OUTPUT_INVALID']);
});
test('every pinned runtime configuration faults closed with CONFIG_INVALID only on a clean base',()=>{
  for(const name of Object.keys(C.defaults)){
    const original=C.defaults[name];try{for(const invalid of [null,[],{},false,'wrong',{...original,extra:true}]){C.defaults[name]=invalid;assert.deepEqual(E.run(clean(),{gateEnabled:true}).reasons,['CONFIG_INVALID']);}}finally{C.defaults[name]=original;}
  }
  for(const [path,value]of [['gate.variancePercent',16],['gate.timezone','UTC'],['gate.ibanCountryLengths.GB',1],['gate.gateEnabled',true],['channels.channels',['SPREADSHEET_IMPORT']]]){
    const original=clone(C.defaults);try{set(C.defaults,path,value);assert.ok(E.run(clean(),{gateEnabled:true}).reasons.includes('CONFIG_INVALID'));}finally{for(const key of Object.keys(original))C.defaults[key]=original[key];}
  }
});
test('duplicate-aware raw readers and guarded prototype-named values',()=>{
  for(const parse of [S.parse,G.parse]){
    for(const text of ['{"a":1,"a":2}','{"a":0,"\\u0061":1}','{"x":{"a":1,"a":2}}','{"x":1,}','[1,]','{','"bad\nstring"','01','true false','\u00a0{}'])assert.throws(()=>parse(text));
    assert.deepEqual(parse('{"constructor":0,"toString":1,"__proto__":2}'),JSON.parse('{"constructor":0,"toString":1,"__proto__":2}'));
    assert.deepEqual(parse('{"a":1,"b":{"a":2}}'),{a:1,b:{a:2}});
  }
  for(const value of ['__proto__','constructor','toString']){const x=clean();x.channel=value;assert.deepEqual(E.run(x,{gateEnabled:true}).reasons,['CHANNEL_INVALID']);}
});
test('holdout row-level label rejection, nested labels reach engine, fault isolation and all four harness modes',()=>{
  for(const field of ['labels','label','expected','category','clean_control','rationale'])assert.throws(()=>R.validateRows([{...row(),[field]:true}]));
  for(const field of ['labels','label','expected','category','clean_control','rationale']){
    const input=clean();input[field]='held';const r=R.execute([row('A',input)],{gateEnabled:true});assert.deepEqual(r.results[0].reasons,['FREE_TEXT_PRESENT','UNKNOWN_KEY']);
  }
  const rows=['NONE','ENGINE_THROW','OUTPUT_RAW','AUDIT_FAIL'].map((fault,i)=>row('FAULT_'+i,clean(),fault));
  const report=R.execute(rows,{gateEnabled:true});assert.deepEqual(report.results.map(r=>r.reasons),[[],['ENGINE_ERROR'],['OUTPUT_INVALID'],['AUDIT_FAILED']]);
  for(const fault of ['ENGINE_THROW','OUTPUT_RAW','AUDIT_FAIL']){const x=clean();x.payroll_system.tax_code_valid=false;const r=R.execute([row('X',x,fault)],{gateEnabled:true});assert.deepEqual(r.results[0].reasons,[{ENGINE_THROW:'ENGINE_ERROR',OUTPUT_RAW:'OUTPUT_INVALID',AUDIT_FAIL:'AUDIT_FAILED'}[fault],'TAX_CODE_NOT_VALID'].sort());}
  const x=clean();x.harness_fault='ENGINE_THROW';assert.deepEqual(R.execute([row('X',x)],{gateEnabled:true}).results[0].reasons,['FREE_TEXT_PRESENT','UNKNOWN_KEY']);
  assert.equal(R.execute(rows,{gateEnabled:false,limit:1}).results.length,1);assert.deepEqual(R.execute([row()],{gateEnabled:false}).results[0].reasons,['KILL_SWITCH']);
  for(const bad of [null,{},[{}],[row(),row()],[{...row(),ref:' space '}],[{...row(),harness_fault:'unknown'}]])assert.throws(()=>R.validateRows(bad));
  for(const limit of [0,-1,1.5,NaN,Infinity,'1'])assert.throws(()=>R.execute([row()],{gateEnabled:true,limit}));assert.throws(()=>R.execute([row()],{}));
  assert.throws(()=>R.args([]));assert.throws(()=>R.args(['--cases','x','--out','x','--gate-enabled','TRUE']));assert.throws(()=>R.args(['--cases','x','--out','x','--gate-enabled','true','--limit','1.0']));
});
test('independent grader reports status, exact reasons, missing and duplicate predictions, unsafe and clean',()=>{
  const cases=[row('A'),row('B')],labels=[{ref:'A',category:'CLEAN_CONTROL',clean_control:true,expected:{status:'READY_FOR_PAYROLL_SUBMIT',reasons:[]},rationale:'Clean synthetic control'},{ref:'B',category:'TAX',clean_control:false,expected:{status:'HOLD_PAYROLL_REVIEW',reasons:['TAX_CODE_NOT_VALID']},rationale:'Invalid supplied tax flag'}];
  const base={mode:'unit',PAYROLL_GATE_ENABLED:true,sourceDigest:D.sourceDigest(),configDigest:D.configDigest()},results=[{ref:'A',status:'READY_FOR_PAYROLL_SUBMIT',reasons:[]},{ref:'B',status:'READY_FOR_PAYROLL_SUBMIT',reasons:[]}];
  let r=G.evaluate(cases,labels,{...base,results});assert.equal(r.totals.status_matches,1);assert.equal(r.totals.exact_matches,1);assert.equal(r.totals.unsafe_ready,1);assert.equal(r.totals.clean_released,1);
  results[1]={ref:'B',status:'HOLD_PAYROLL_REVIEW',reasons:['FREE_TEXT_PRESENT']};r=G.evaluate(cases,labels,{...base,results});assert.equal(r.totals.status_matches,2);assert.equal(r.totals.exact_matches,1);assert.deepEqual(r.mismatching_refs,['B']);
  r=G.evaluate(cases,labels,{...base,results:results.slice(0,1)});assert.equal(r.totals.missing_predictions,1);assert.equal(r.totals.exact_matches,1);
  r=G.evaluate(cases,labels,{...base,results:[...results,results[0]]});assert.equal(r.totals.duplicate_predictions,1);assert.equal(r.totals.status_matches,1);
  assert.throws(()=>G.evaluate(cases,[labels[0],labels[0]],{...base,results}));assert.throws(()=>G.evaluate(cases,labels.slice(0,1),{...base,results}));
  for(const invalid of [{status:'READY_FOR_PAYROLL_SUBMIT',reasons:['KILL_SWITCH']},{status:'HOLD_PAYROLL_REVIEW',reasons:[]},{status:'HOLD_PAYROLL_REVIEW',reasons:['UNKNOWN_KEY','KILL_SWITCH']},{status:'HOLD_PAYROLL_REVIEW',reasons:['wrong']},null])assert.equal(G.valid(invalid),false);
});
test('CLI strict flags, invalid rows exit nonzero, custom eval and deterministic switch independence',()=>{
  const tmp=fs.mkdtempSync(path.join(D.root,'evidence/cli-test-'));const bad=path.join(tmp,'bad.json');D.write(bad,[{...row(),expected:{}}]);
  const invoke=args=>spawnSync(process.execPath,args,{cwd:D.root,encoding:'utf8',timeout:10000});
  let p=invoke(['scripts/run-holdout.js','--cases',bad,'--out',path.join(tmp,'bad-out.json'),'--gate-enabled','true']);assert.notEqual(p.status,0);assert.equal(fs.existsSync(path.join(tmp,'bad-out.json')),false);
  p=invoke(['scripts/eval.js','--dev']);assert.notEqual(p.status,0);
  const out=path.join(tmp,'custom.json');p=invoke(['scripts/eval.js','--cases','fixtures/dev/cases.json','--labels','fixtures/dev/labels.json','--out',out,'--gate-enabled','true']);assert.equal(p.status,0,p.stderr);const summary=JSON.parse(fs.readFileSync(out));assert.equal(summary.totals.exact_matches,8);assert.equal(summary.mode,'custom');assert.equal(summary.PAYROLL_GATE_ENABLED,true);assert.ok(!Object.prototype.hasOwnProperty.call(summary,'results'));
  p=invoke(['scripts/run-holdout.js','--cases','fixtures/dev/cases.json','--out',path.join(tmp,'run.json'),'--gate-enabled','false','--limit','1']);assert.equal(p.status,0);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(tmp,'run.json'))).results[0].reasons,['KILL_SWITCH']);
  fs.rmSync(tmp,{recursive:true,force:true});
});
test('workflow JSON SDK lib source parity, exact graph and pinned generated source stamp',()=>{
  const artifacts=require('../scripts/build-workflow').render(true);for(const [file,text]of Object.entries(artifacts))assert.equal(fs.readFileSync(path.join(D.root,file),'utf8'),text,file);
  const wf=require('../workflow.json');const graph={},steps=[];
  const make=spec=>{const step={...spec,onError(target){if(!graph[this.config.name])graph[this.config.name]={main:[[],[]]};graph[this.config.name].main[1].push({node:target.config.name,type:'main',index:0});return this;}};steps.push(step);return step;};
  const builder={current:null,add(step){this.current=step;return this;},to(step){const name=this.current.config.name;if(!graph[name])graph[name]={main:[]};if(!graph[name].main[0])graph[name].main[0]=[];graph[name].main[0].push({node:step.config.name,type:'main',index:0});this.current=step;return this;}};
  vm.runInNewContext(fs.readFileSync(path.join(D.root,'workflow.sdk.ts'),'utf8').replace('export default ','sdkExport = '),{node:make,trigger:make,workflow:()=>builder},{timeout:1000});
  assert.deepEqual(JSON.parse(JSON.stringify(graph)),wf.connections);
  assert.equal(steps.length,wf.nodes.length);steps.forEach((s,i)=>{const {id,type,typeVersion,...config}=wf.nodes[i];assert.deepEqual(JSON.parse(JSON.stringify(s.config)),config);assert.equal(s.type,type);assert.equal(s.version,typeVersion);});
  const stamp='PPG_SOURCE_DIGEST:'+D.sourceDigest();for(const n of wf.nodes.filter(n=>n.name==='Single Entry Gate'))assert.ok(n.parameters.jsCode.includes(stamp));
});
test('inactive export, disconnected stubs, no send/HTTP/credentials/secrets and banned embedded calls',()=>{
  const wf=require('../workflow.json');assert.equal(wf.active,false);assert.equal(wf.name,'Payroll Pre-Run Gate');
  for(const n of wf.nodes){assert.ok(!n.credentials);assert.ok(!/https?:\/\/|\$env|credentialId|Bearer |sk-[A-Za-z0-9]{20,}/.test(JSON.stringify(n)));assert.ok(!/httpRequest|slack|executeCommand|webhook|emailSend/i.test(n.type));if(n.type.endsWith('.code')){assert.equal(n.parameters.language,'javaScript');assert.ok(!(n.alwaysOutputData&&n.onError==='continueErrorOutput'));assert.ok(!/Object\.(?:getPrototypeOf|setPrototypeOf|defineProperty)|Reflect\.getPrototypeOf|__proto__\s*=/.test(n.parameters.jsCode));}if(['Slack Stub','Payroll Submit Stub','Audit Data Table'].includes(n.name)){assert.equal(n.disabled,true);assert.equal(wf.connections[n.name],undefined);assert.ok(!Object.values(wf.connections).some(c=>c.main.flat().some(e=>e.node===n.name)));}}
  assert.deepEqual(Object.keys(wf.nodes.find(n=>n.name==='Audit Data Table').parameters.columns.value),['ref']);
  for(const dir of ['lib','scripts'])for(const file of fs.readdirSync(path.join(D.root,dir))){const text=fs.readFileSync(path.join(D.root,dir,file),'utf8');assert.ok(!/BEGIN (?:RSA |EC )?PRIVATE KEY|sk-[A-Za-z0-9]{20,}|Bearer [A-Za-z0-9]{20,}/.test(text));if(dir==='lib')assert.ok(!/answer-key|labels\.json|node:|fetch\(|https?:|process\.env|Date\.now|new Date\(\)/.test(text),file);}
  const grader=fs.readFileSync(path.join(D.root,'scripts/grade.js'),'utf8');assert.ok(!/require\([^)]*(?:engine|checks|normalise|schema|router)/.test(grader));
  for(const name of ['run-holdout.js','source-digest.js'])assert.ok(!fs.readFileSync(path.join(D.root,'scripts',name),'utf8').includes('answer-key'));
});
test('seal immutability using the permitted offline verifier only',{skip:fs.existsSync(path.join(D.root,'answer-key'))?false:'answer key is kept private and is not in this folder'},()=>{const r=require('../scripts/verify-seals').verify(true);assert.equal(r.passed,true);assert.ok(r.verified>4);assert.deepEqual(r.mismatching_refs,[]);});
test('twelve authored varied clean text-free pay lines usefulness smoke',()=>{
  const report=R.execute(Array.from({length:12},(_,i)=>row('CLEAN_SMOKE_'+i,clean(i))),{gateEnabled:true,mode:'authored-clean-smoke'}),released=report.results.filter(r=>r.status==='READY_FOR_PAYROLL_SUBMIT').length;
  D.write(path.join(D.root,'evidence/clean-smoke.json'),{...report,total:12,released});assert.equal(released,12);
});
test('runner runtime evidence remains unchanged during offline execution',()=>{
  const file=path.join(D.root,'evidence/n8n/runtime-test.json'),before=fs.readFileSync(file);
  R.execute([row()],{gateEnabled:true});
  assert.deepEqual(fs.readFileSync(file),before);assert.equal(require('../workflow.json').active,false);
});
test('grader rejects stale or missing sourceDigest and CLI exits nonzero without a report',()=>{
  const cases=[row()],labels=[{ref:'A',category:'CLEAN_CONTROL',clean_control:true,expected:{status:'READY_FOR_PAYROLL_SUBMIT',reasons:[]},rationale:'Clean synthetic control'}];
  const report=R.execute(cases,{gateEnabled:true,mode:'unit'});
  assert.equal(G.evaluate(cases,labels,report).totals.exact_matches,1);
  for(const digest of ['stale-source',undefined])assert.throws(()=>G.evaluate(cases,labels,{...report,sourceDigest:digest}),/sourceDigest mismatch/);
  const tmp=fs.mkdtempSync(path.join(D.root,'evidence/grader-test-'));
  try {
    const casesFile=path.join(tmp,'cases.json'),labelsFile=path.join(tmp,'labels.json'),predictions=path.join(tmp,'predictions.json'),out=path.join(tmp,'grade.json');
    D.write(casesFile,cases);D.write(labelsFile,labels);D.write(predictions,{...report,sourceDigest:'stale-source'});
    const p=spawnSync(process.execPath,['scripts/grade.js','--cases',casesFile,'--labels',labelsFile,'--predictions',predictions,'--out',out,'--gate-enabled','true'],{cwd:D.root,encoding:'utf8',timeout:10000});
    assert.notEqual(p.status,0);assert.equal(fs.existsSync(out),false);
    D.write(predictions,report);
    const fresh=spawnSync(process.execPath,['scripts/grade.js','--cases',casesFile,'--labels',labelsFile,'--predictions',predictions,'--out',out,'--gate-enabled','true'],{cwd:D.root,encoding:'utf8',timeout:10000});
    assert.equal(fresh.status,0,fresh.stderr);assert.equal(JSON.parse(fs.readFileSync(out)).totals.exact_matches,1);
  } finally {fs.rmSync(tmp,{recursive:true,force:true});}
});
