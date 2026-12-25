'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {exec,loaded}=require('./workflow-harness');
const E=require('../lib/engine'),N=require('../lib/normalise'),D=require('../scripts/source-digest'),wf=require('../workflow.json'),dev=require('../fixtures/dev/cases.json');
const nodes=wf.nodes.filter(n=>n.type.endsWith('.code')),pipe=['Synthetic Fixture Loader','Single Entry Gate','Validate Result and Prepare Card','Audit Receipt','Output'];
const bare=d=>E.validate(d);
function audited(d){const r=E.auditDecision(d);return {stage:'audited',result:bare(r),receipt:r.receipt};}
const label=value=>({status:value.status,reasons:value.reasons});
for(const limited of [false,true])test('all Code nodes on dev cases: '+(limited?"approximation of n8n's Code runner":"normal VM"),()=>{
  let count=0;
  for(const row of dev){
    const expected=E.run(row.input,{gateEnabled:true,sourceDigest:D.sourceDigest(),configDigest:D.configDigest(),runRef:row.ref});
    for(const node of nodes){
      let input,expectedLabel;
      if(node.name==='Synthetic Fixture Loader'){const output=exec(node.name,[{json:row.input}],limited);const result=exec('Output',exec('Audit Receipt',exec('Validate Result and Prepare Card',exec('Single Entry Gate',output,limited),limited),limited),limited,undefined,{originals:output})[0].json;const actual=E.run(output[0].json.input,{gateEnabled:true});assert.deepEqual(label(result),label(actual));count++;continue;}
      if(node.name==='Last Resort Hold'){const r=exec(node.name,[{json:row.input}],limited)[0].json;assert.deepEqual(label(r),{status:'HOLD_PAYROLL_REVIEW',reasons:['OUTPUT_INVALID']});assert.ok(r.card);count++;continue;}
      if(node.name==='Single Entry Gate')input=loaded(row);
      if(node.name==='Validate Result and Prepare Card')input={stage:'gated',result:expected};
      if(node.name==='Audit Receipt')input={stage:'validated',result:bare(expected)};
      if(node.name==='Output')input=audited(expected);
      if(node.name==='Person Review Failure'){input={stage:'validated',result:bare(expected)};expectedLabel=label(E.failure('ENGINE_ERROR',expected));}
      const got=exec(node.name,[{json:input}],limited,undefined,{originals:[{json:loaded(row)}]})[0].json;assert.deepEqual(label(got.result||got),expectedLabel||label(expected));assert.ok((got.result||got).card);count++;
    }
  }
  const report={mode:limited?'approximation-of-n8n-Code-runner':'normal-Code-runner',PAYROLL_GATE_ENABLED:true,sourceDigest:D.sourceDigest(),configDigest:D.configDigest(),dev_cases:dev.length,code_nodes:nodes.length,comparisons:count,passed:count,failed:0,timeout_ms:1500,require_available:false};
  D.write(path.join(D.root,'evidence/code-nodes-'+(limited?'limited':'normal')+'.json'),report);assert.equal(count,dev.length*nodes.length);
});
test('full loader fixtures CLEAN RISKY FORCED_FAILURE in both runners',()=>{
  for(const limited of [false,true])for(const [fixture,expected]of [['CLEAN',[]],['RISKY',['FREE_TEXT_PRESENT']],['FORCED_FAILURE',['ENGINE_ERROR']]]){
    let items=[{json:{}}];for(const name of pipe){const node=nodes.find(n=>n.name===name),code=name==='Synthetic Fixture Loader'?node.parameters.jsCode.replace('const FIXTURE = "CLEAN";','const FIXTURE = '+JSON.stringify(fixture)+';'):undefined;items=exec(name,items,limited,code);}assert.deepEqual(items[0].json.reasons,expected);assert.ok(items[0].json.card);assert.ok(items[0].json.receipt);
  }
});
test('nonterminal Code-node input passthrough cannot escape as READY or raw input',()=>{
  const covered=[];
  for(const limited of [false,true])for(const name of pipe.filter(n=>n!=='Output')){
    let items=[{json:{}}];for(const step of pipe)items=exec(step,items,limited,step===name?'return $input.all();':undefined);
    const result=items[0].json;assert.equal(result.status,'HOLD_PAYROLL_REVIEW',name);assert.ok(result.card,name);assert.ok(!Object.prototype.hasOwnProperty.call(result,'row'));covered.push(name);
  }
  for(const limited of [false,true])for(const stage of ['loaded','gated','validated']){
    const d=E.run(dev[0].input,{gateEnabled:true}),input=stage==='loaded'?loaded(dev[0]):{stage,result:d};
    const passthrough=exec('Person Review Failure',[{json:input}],limited,'return $input.all();');const result=exec('Output',passthrough,limited)[0].json;assert.equal(result.status,'HOLD_PAYROLL_REVIEW');assert.ok(result.card);
  }
  D.write(path.join(D.root,'evidence/passthrough.json'),{mode:'offline-passthrough',PAYROLL_GATE_ENABLED:true,sourceDigest:D.sourceDigest(),configDigest:D.configDigest(),requested_code_nodes:nodes.length,covered_nodes:[...new Set([...covered,'Person Review Failure'])],nonterminal_cases:covered.length+6,passed:covered.length+6,failed:0,complete:false,terminal_nodes_uncovered:['Output','Last Resort Hold'],limitations:['Output has no subsequent guard on its main output.','Last Resort Hold is also terminal; replacement of its literal code cannot be guarded downstream.']});
});
test('terminal passthrough limits are observable; last-resort literal is dependency-free',()=>{
  const d=E.run(dev[0].input,{gateEnabled:true});const finalInput=audited(d);
  for(const name of ['Output','Last Resort Hold']){
    const bypass=exec(name,[{json:finalInput}],false,'return $input.all();')[0].json;
    // This explicitly demonstrates the uncovered terminal failure, instead of claiming a successful guard.
    assert.equal(bypass.stage,'audited');assert.equal(bypass.card,undefined);assert.equal(bypass.result.status,'READY_FOR_PAYROLL_SUBMIT');
  }
  const code=nodes.find(n=>n.name==='Last Resort Hold').parameters.jsCode;
  assert.equal(code,'return [{json:{status:"HOLD_PAYROLL_REVIEW",reasons:["OUTPUT_INVALID"],card:"Nothing was submitted or paid. A person must check the pay line and decide whether to submit it; this applies to every row, READY included."}}];');
});
test('raw missing malformed Output, audit bypass, receipt tampering and failed audit write',()=>{
  for(const limited of [false,true]){
    for(const raw of [null,{},dev[0].input,{status:'READY_FOR_PAYROLL_SUBMIT',reasons:[]},undefined]){
      const r=exec('Output',[{json:raw}],limited)[0].json;assert.deepEqual(r.reasons,['AUDIT_FAILED','OUTPUT_INVALID']);assert.ok(r.card);
    }
    assert.deepEqual(exec('Output',[],limited)[0].json.reasons,['AUDIT_FAILED','OUTPUT_INVALID']);
    const d=E.run(dev[2].input,{gateEnabled:true}),value=audited(d);value.receipt.reasons=[];
    assert.deepEqual(exec('Output',[{json:value}],limited)[0].json.reasons,['AUDIT_FAILED','MISSING_PUNCHES']);
    const auditNode=nodes.find(n=>n.name==='Audit Receipt'),code=auditNode.parameters.jsCode.replace('receipts.push(receipt);return true;','return false;');
    const held=exec('Output',exec('Audit Receipt',[{json:{stage:'validated',result:E.validate(d)}}],limited,code),limited)[0].json;
    assert.deepEqual(held.reasons,['AUDIT_FAILED','MISSING_PUNCHES']);assert.ok(held.card);
  }
});
test('London conversion in normal and approximate n8n bundles across BST',()=>{
  const bundle=require('../scripts/build-workflow').bundle();
  for(const limited of [false,true])for(const [time,expected]of [['2026-03-29T00:59:59Z','2026-03-29'],['2026-03-29T01:00:00Z','2026-03-29'],['2026-03-29T23:00:00Z','2026-03-30'],['2026-10-25T00:59:59Z','2026-10-25'],['2026-10-25T01:00:00Z','2026-10-25']]){
    const code=bundle+'const N=load("lib/normalise.js");return [{json:{date:N.londonDate(N.timestamp('+JSON.stringify(time)+'))}}];';assert.equal(exec('Output',[],limited,code)[0].json.date,expected);
  }
});
test('VM timeout fails a hung Code node',()=>assert.throws(()=>exec('Output',[],true,'while(true){}'),/timed out/));
test('acyclic graph, every Code error routed, no terminal onward edge',()=>{
  const visited=new Set(),stack=new Set(),all=new Set(wf.nodes.map(n=>n.name));
  function walk(name){assert.ok(!stack.has(name),'cycle at '+name);if(visited.has(name))return;stack.add(name);for(const outputs of Object.values(wf.connections[name]||{}))for(const edges of outputs)for(const e of edges){assert.ok(all.has(e.node));walk(e.node);}stack.delete(name);visited.add(name);}
  for(const n of wf.nodes){walk(n.name);if(n.type.endsWith('.code')&&n.name!=='Last Resort Hold'){assert.equal(n.onError,'continueErrorOutput');assert.ok(wf.connections[n.name].main[1].length);const expected=['Output','Person Review Failure'].includes(n.name)?'Last Resort Hold':'Person Review Failure';assert.equal(wf.connections[n.name].main[1][0].node,expected);}}
  assert.equal(wf.connections['Last Resort Hold'],undefined);assert.equal(wf.connections.Output.main[0].length,0);
});
module.exports={exec};
