'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const workflow=require('../workflow.json'),audit=require('../lib/audit'),{handle}=require('../lib/engine'),{createMemory}=require('../lib/adapters'),{render}=require('../scripts/build-workflow'),{input,products,links}=require('./helpers'),{createTables,execute,runCode,codeOf}=require('./n8n-sim');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const source=codeOf('Shared entry point');
test('every embedded library and configuration is byte-for-byte current',()=>{
 const sdk=read('workflow.sdk.ts'),digests=JSON.parse(read('config/source-digests.json'));
 for(const name of fs.readdirSync(path.join(root,'lib')).filter(n=>n.endsWith('.js'))){const raw=read('lib/'+name);assert.ok(source.includes(raw),name);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),digests[name]);}
 for(const name of fs.readdirSync(path.join(root,'config')).filter(n=>n.endsWith('.json')))assert.ok(source.includes(read('config/'+name).trim()),name);
 assert.ok(sdk.includes(JSON.stringify(source)));
 assert.equal(/answer-key|sourcecheck-key/.test(JSON.stringify(workflow)+sdk),false);
});
test('exports on disk equal a fresh render of the generator',()=>{for(const [name,content]of Object.entries(render().files))assert.ok(read(name)===content,name+' is stale; run node scripts/build-workflow.js');});
const nodeContext=(envelope,rows,env)=>({require:name=>{assert.equal(name,'node:crypto');return require(name);},$input:{all:()=>[]},$execution:{id:'simulated-execution'},$env:env,$:name=>name==='Synthetic fixture selector'?{first:()=>({json:envelope})}:{all:()=>name==='Read synthetic product snapshot'?rows:[{json:{}}]}});
for(const channel of require('../config/channels.json'))test('embedded export calls identical sole entry point '+channel,async()=>{
 const envelope=input({channel}),env={SOURCECHECK_PAUSED:'false',SOURCECHECK_JUDGE_ENABLED:'true'};
 const exported=await runCode(source,nodeContext(envelope,products.products.map(p=>({json:p})),env)),direct=await handle(envelope,createMemory({products,links}),{env});
 const r=JSON.parse(JSON.stringify(exported[0].json.run));
 assert.equal(r.pagePass,false);assert.equal(r.verdict,direct.verdict);assert.deepEqual(r.statements.map(s=>({text:s.text,verdict:s.verdict,reasons:s.reasons})),direct.statements.map(s=>({text:s.text,verdict:s.verdict,reasons:s.reasons})));
});
test('zero-row product lookup never substitutes local evidence',async()=>{
 const out=await runCode(source,nodeContext(input(),[{json:{}}],{SOURCECHECK_PAUSED:'false'}));
 assert.equal(out[0].json.run.pagePass,false);assert.ok(out[0].json.run.reasons.includes('invalid_snapshot'));
});
const chain=tables=>tables.rows.sourcecheck_runs.map(r=>JSON.parse(r.payloadJson).records[0]);
const rejected=(result,tables,runs,reason)=>{assert.equal(result.errors['Shared entry point'],reason);assert.equal(result.lastNode,'Failure summary');assert.equal(result.last.pagePass,false);assert.equal(result.last.verdict,'NOT_SURE');assert.equal(tables.rows.sourcecheck_runs.length,runs);};
test('simulated workflow restores the retained chain and rejects a stale head',async()=>{
 const tables=createTables(),heads=[];
 for(const id of ['1','2','3']){
  const r=await execute(tables,{id});
  assert.deepEqual(r.errors,{});assert.equal(r.lastNode,'Held summary');assert.equal(r.last.tableWritesAcknowledged,true);assert.equal(r.last.pagePass,false);assert.notEqual(r.last.verdict,'CORRECT');
  assert.equal(r.last.reasons.includes('invalid_product'),false);heads.push(r.last.audit.head);
 }
 const records=chain(tables);
 assert.equal(records.length,3);assert.equal(records[0].prevHash,audit.genesis);assert.equal(records[1].prevHash,heads[0]);assert.equal(records[2].prevHash,heads[1]);
 assert.equal(audit.verify(records,heads[2]).ok,true);
 // Dropping the newest acknowledgement leaves an older head than the stored chain.
 tables.rows.sourcecheck_queue.pop();
 rejected(await execute(tables,{id:'4'}),tables,3,'AUDIT_RETAINED_HEAD_MISMATCH');
});
test('simulated workflow reads stored products without multiplying or rejecting rows',async()=>{
 const r=await execute(createTables(),{id:'1',envelope:input()});
 assert.equal(r.outputs['Read synthetic product snapshot'].length,12);assert.equal(r.outputs['Read retained audit'].length,1);
 const s=r.last.statements[0];assert.equal(s.claimBindings[0].line.text,'Unit weight: 31.4 kg.');assert.equal(s.checks.contradictions.length,0);assert.equal(s.checks.matches.length,1);assert.equal(s.verdict,'NOT_SURE');assert.ok(s.reasons.includes('judge_not_trusted'));
});
for(const [name,mutate,reason]of [
 ['truncated chain',t=>t.rows.sourcecheck_runs.pop(),'AUDIT_RETAINED_HEAD_MISMATCH'],
 ['erased chain',t=>{t.rows.sourcecheck_runs=[];},'AUDIT_RETAINED_HEAD_MISMATCH'],
 ['removed middle record',t=>t.rows.sourcecheck_runs.splice(0,1),'AUDIT_FORK_OR_GAP'],
 ['repeated record',t=>t.rows.sourcecheck_runs.push(t.rows.sourcecheck_runs[0]),'AUDIT_FORK_OR_GAP'],
 ['edited event',t=>{const row=t.rows.sourcecheck_runs[1],data=JSON.parse(row.payloadJson);data.records[0].event.result.verdict='CORRECT';row.payloadJson=JSON.stringify(data);},'audit_restore_invalid'],
 ['unreadable head',t=>{t.rows.sourcecheck_queue.at(-1).payloadJson='{"run":{}}';},'AUDIT_HEAD_SCHEMA'],
 ['failed chain lookup',t=>t.fail.add('Read retained audit'),'AUDIT_LOOKUP_UNREADABLE'],
 ['failed head lookup',t=>t.fail.add('Read retained head'),'AUDIT_LOOKUP_UNREADABLE']
])test('simulated workflow rejects '+name,async()=>{
 const tables=createTables();await execute(tables,{id:'1'});await execute(tables,{id:'2'});mutate(tables);
 const runs=tables.rows.sourcecheck_runs.length;rejected(await execute(tables,{id:'3'}),tables,runs,reason);
});
test('simulated duplicate ref is held and its failure receipt does not break the chain',async()=>{
 const tables=createTables(),envelope=input({ref:'same'});await execute(tables,{id:'1',envelope});
 rejected(await execute(tables,{id:'2',envelope}),tables,1,'AUDIT_NOT_COMMITTED');
 const r=await execute(tables,{id:'3'});assert.deepEqual(r.errors,{});assert.equal(chain(tables).length,2);
});
for(const node of ['Append synthetic statements','Append synthetic run audit','Append synthetic human queue'])test('simulated storage failure never reaches the success summary: '+node,async()=>{
 const tables=createTables();tables.fail.add(node);const r=await execute(tables,{id:'1'});
 assert.equal(r.visited.includes('Held summary'),false);assert.equal(r.lastNode,'Failure summary');assert.equal(r.last.pagePass,false);
});
test('simulated run stored without its acknowledged head holds every later run',async()=>{
 const tables=createTables();tables.fail.add('Append synthetic human queue');await execute(tables,{id:'1'});tables.fail.clear();
 rejected(await execute(tables,{id:'2'}),tables,1,'AUDIT_RETAINED_HEAD_MISMATCH');
});
test('simulated paused workflow stays held',async()=>{for(const env of [{},{SOURCECHECK_PAUSED:'true'},{SOURCECHECK_PAUSED:'False'}]){const r=await execute(createTables(),{id:'1',env});assert.equal(r.last.pagePass,false);assert.equal(r.last.verdict,'NOT_SURE');assert.ok(r.last.reasons.includes('paused_before_summary'));}});
