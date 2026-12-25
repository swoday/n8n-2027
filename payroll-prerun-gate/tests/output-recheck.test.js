'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const E=require('../lib/engine'),A=require('../lib/audit'),D=require('../scripts/source-digest');
const wf=require('../workflow.json'),{exec,runGraph,loaded}=require('./workflow-harness'),{clean,clone,bank}=require('./helpers');
const gate='Single Entry Gate',validate='Validate Result and Prepare Card',audit='Audit Receipt',loader='Synthetic Fixture Loader',failure='Person Review Failure';
const steps=[gate,validate,audit],sets=Array.from({length:7},(_,i)=>steps.filter((_,j)=>(i+1)&(1<<j)));
const row=(input=clean(),fault='NONE',ref='ORIGINAL')=>({json:loaded({ref,input,harness_fault:fault})});
const risky=()=>{const x=clean();x.row.notes='Synthetic risky original requiring a person';return x;};
const forged=()=>{
  const decision=E.finish([],{runRef:'FORGED',decision_at:clean().decision_at,gateEnabled:true,sourceDigest:'forged-source',configDigest:'forged-config'});
  return {...decision,receipt:A.append(decision)};
};
function shapes() {
  const d=forged();assert.equal(A.verify(d.receipt),true);
  return {gated:{stage:'gated',result:d},validated:{stage:'validated',result:d},audited:{stage:'audited',result:E.validate(d),receipt:d.receipt},bare:d};
}
function visibleHold(result,reasons) {
  assert.equal(result.status,'HOLD_PAYROLL_REVIEW');assert.ok(result.card);
  if(reasons)assert.deepEqual(result.reasons,reasons);
  for(const key of ['input','row','employee_register','bank_change'])assert.ok(!Object.prototype.hasOwnProperty.call(result,key));
  assert.ok(!JSON.stringify(result).includes('Synthetic risky original requiring a person'));
}
for(const limited of [false,true]) {
  const mode=limited?'restricted':'normal';
  for(const name of [loader,validate,audit])for(const [shape,value]of Object.entries(shapes()))test(mode+' forged '+shape+' directly at passthrough '+name+' with risky original',()=>{
    // A Loader pass-through has no earlier stored output: carry its risky input
    // on the forged item. Later nodes use the genuine risky Loader snapshot.
    const injected=name===loader?{...value,input:risky(),harnessFault:'NONE',runRef:'ORIGINAL'}:value;
    const run=runGraph({limited,fixture:'RISKY',inputs:{[name]:[{json:injected}]},codes:{[name]:'return $input.all();'}});
    assert.equal(run.node,'Output');visibleHold(run.items[0].json);
  });
  for(const [shape,value]of Object.entries(shapes()))for(const bypassed of sets)test(mode+' risky original, forged '+shape+', passthrough '+bypassed.join(' + '),()=>{
    const codes=Object.fromEntries(bypassed.map(n=>[n,'return $input.all();']));
    const run=runGraph({limited,fixture:'RISKY',codes,inputs:{[gate]:[{json:value}]}});
    assert.equal(run.node,'Output');visibleHold(run.items[0].json);
    // These shapes previously escaped. Their exact reasons prove a fresh check.
    if((shape==='gated'&&bypassed.length===1&&bypassed[0]===gate)||(shape==='validated'&&bypassed.length===2&&bypassed.includes(gate)&&bypassed.includes(validate))||(['audited','bare'].includes(shape)&&bypassed.length===3))
      assert.deepEqual(run.items[0].json.reasons,['FREE_TEXT_PRESENT','OUTPUT_INVALID']);
  });
  for(const [shape,value]of Object.entries(shapes()))test(mode+' Gate throws, failure node passes forged '+shape+' with risky original',()=>{
    const run=runGraph({limited,fixture:'RISKY',inputs:{[gate]:[{json:value}]},codes:{[gate]:'throw Error("synthetic Gate throw");',[failure]:'return $input.all();'}});
    assert.ok(run.visited.includes(failure));assert.equal(run.node,'Output');visibleHold(run.items[0].json);
    if(['audited','bare'].includes(shape))assert.deepEqual(run.items[0].json.reasons,['FREE_TEXT_PRESENT','OUTPUT_INVALID']);
  });
  for(const [name,codes,fixture,reasons,terminal]of [
    ['clean',{},'CLEAN',[],'Output'],['forced failure',{},'FORCED_FAILURE',['ENGINE_ERROR'],'Output'],
    ...[loader,gate,validate,audit].map(n=>[n+' throws',{[n]:'throw Error("synthetic node throw");'},'CLEAN',['ENGINE_ERROR'],'Output']),
    ['Output throws',{Output:'throw Error("synthetic Output throw");'},'CLEAN',['OUTPUT_INVALID'],'Last Resort Hold'],
    ['disabled gate',{},'CLEAN',['KILL_SWITCH'],'Output']
  ])test(mode+' whole graph: '+name,()=>{
    const graph=name==='disabled gate'?JSON.parse(require('../scripts/build-workflow').render(false)['workflow.json']):wf;
    const run=runGraph({limited,graph,codes,fixture});assert.equal(run.node,terminal);
    const result=run.items[0].json;assert.deepEqual(result.reasons,reasons);assert.ok(result.card);
    assert.equal(result.status,reasons.length?'HOLD_PAYROLL_REVIEW':'READY_FOR_PAYROLL_SUBMIT');
    if(name===loader+' throws')assert.deepEqual(run.history.get(loader)[0],[]);
  });
  test(mode+' n8n branch selection: omitted index fails clean release, explicit branch 0 passes',()=>{
    const input=[row()],history=new Map([[loader,[input,[]]]]);
    for(const name of ['Output',failure]) {
      const values=exec(name,[],limited,'return [{json:{implicit:$("Synthetic Fixture Loader").all().length,explicit:$("Synthetic Fixture Loader").all(0).length,firstMissing:$("Synthetic Fixture Loader").first()===undefined,firstPresent:!!$("Synthetic Fixture Loader").first(0)}}];',{history})[0].json;
      assert.deepEqual(values,{implicit:0,explicit:1,firstMissing:true,firstPresent:true});
    }
    const code=wf.nodes.find(n=>n.name==='Output').parameters.jsCode;
    assert.ok(code.includes('.all(0)'),'Output must explicitly select branch 0');
    const mutant=code.replace('.all(0)','.all()');assert.notEqual(mutant,code);
    const bad=runGraph({limited,codes:{Output:mutant}}).items[0].json;
    visibleHold(bad,['OUTPUT_INVALID']);
    assert.throws(()=>assert.deepEqual(bad.reasons,[]),assert.AssertionError);
    assert.deepEqual(runGraph({limited}).items[0].json.reasons,[]);
  });
  test(mode+' Output rejects missing, unavailable, wrong-position and count-mismatched originals',()=>{
    const value=shapes().audited;
    for(const options of [{originals:[]},{originals:[{json:{}}]},{originals:[row(),row()]},{lookupError:true},{history:new Map()}, {originals:[{json:{stage:'loaded',runRef:'X',harnessFault:'NONE'}}]}])
      visibleHold(exec('Output',[{json:value}],limited,undefined,options)[0].json,['OUTPUT_INVALID']);
    const originals=[row(clean(),'NONE','CLEAN'),row(risky(),'NONE','RISKY')];
    const result=exec('Output',[{json:value},{json:value}],limited,undefined,{originals});
    assert.deepEqual(result[0].json.reasons,[]);visibleHold(result[1].json,['FREE_TEXT_PRESENT','OUTPUT_INVALID']);
    const swapped=exec('Output',[{json:value},{json:value}],limited,undefined,{originals:originals.slice().reverse()});
    visibleHold(swapped[0].json,['FREE_TEXT_PRESENT','OUTPUT_INVALID']);assert.deepEqual(swapped[1].json.reasons,[]);
  });
  test(mode+' Output rerun uses trusted switch, metadata and every harness fault',()=>{
    const value=shapes().audited;
    for(const [fault,reason]of [['ENGINE_THROW','ENGINE_ERROR'],['OUTPUT_RAW','OUTPUT_INVALID'],['AUDIT_FAIL','AUDIT_FAILED']])
      visibleHold(exec('Output',[{json:value}],limited,undefined,{originals:[row(clean(),fault)]})[0].json,[...new Set([reason,'OUTPUT_INVALID'])].sort());
    const disabled=JSON.parse(require('../scripts/build-workflow').render(false)['workflow.json']);
    visibleHold(exec('Output',[{json:value}],limited,undefined,{graph:disabled,originals:[row()]})[0].json,['KILL_SWITCH','OUTPUT_INVALID']);
    const result=exec('Output',[{json:value}],limited,undefined,{originals:[row()]})[0].json;
    assert.deepEqual(result.reasons,[]);assert.equal(result.sourceDigest,D.sourceDigest());assert.equal(result.configDigest,D.configDigest());assert.equal(result.runRef,'ORIGINAL');
  });
  test(mode+' incoming holds retain every reason even with missing or risky originals',()=>{
    const held=E.run({...clean(),payroll_system:{...clean().payroll_system,tax_code_valid:false}},{gateEnabled:true});
    const receipt=A.append(held),value={stage:'audited',result:E.validate(held),receipt};
    for(const options of [{originals:[]},{originals:[row(risky())]},{lookupError:true}])visibleHold(exec('Output',[{json:value}],limited,undefined,options)[0].json,['TAX_CODE_NOT_VALID']);
  });
  test(mode+' forged receipt with genuinely clean original is rechecked and may release',()=>{
    const run=runGraph({limited,codes:Object.fromEntries(steps.map(n=>[n,'return $input.all();'])),inputs:{[gate]:[{json:shapes().audited}]}});
    const result=run.items[0].json;assert.equal(result.status,'READY_FOR_PAYROLL_SUBMIT');assert.deepEqual(result.reasons,[]);assert.equal(result.sourceDigest,D.sourceDigest());assert.equal(result.runRef,'DEMO_RUN');
  });
}
test('sealed contract limit: verified bank change with null IBAN stays READY',()=>{
  const input=bank(clean());input.bank_change.iban=null;
  assert.deepEqual(E.run(input,{gateEnabled:true}).reasons,[]);
});
