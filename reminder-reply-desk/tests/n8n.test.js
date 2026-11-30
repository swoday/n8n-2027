'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {build}=require('../scripts/build-workflow');
const sdkFile=path.join(__dirname,'../n8n/workflow.sdk.ts');
function load(source=fs.readFileSync(sdkFile,'utf8')) {
  const nodes=[];const handle=definition=>{nodes.push(definition);return {to(){return this;},onTrue(){return this;},onFalse(){return this;}};};
  const graph={add(){return this;},to(){return this;},group(){return this;}};
  vm.runInNewContext(source.replace(/^import .*;\n/,'').replace('export default ','globalThis.result = '),{node:handle,trigger:handle,ifElse:handle,expr:s=>s,workflow:()=>graph});
  return Object.fromEntries(nodes.map(n=>[n.config.name,n]));
}
const nodes=load();
async function run(name,items,{state={},env={REMINDER_DESK_PAUSED:'false',JEV_VERIFIED_MAX_INPUT_TOKENS:'16000'},previous={},itemMatching,now='2027-02-09T15:00:00Z'}={}) {
  const code=nodes[name].config.parameters.jsCode;assert.equal(typeof code,'string');
  class Clock extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return Date.parse(now);}}
  const sandbox={Buffer,Date:Clock,$input:{all:()=>items,first:()=>items[0]},$env:env,$getWorkflowStaticData:()=>state,$:node=>({itemMatching:i=>itemMatching?itemMatching(node,items[i]):previous[node][i],all:()=>previous[node],first:()=>previous[node][0]})};
  return vm.runInNewContext('(async()=>{'+code+'})()',sandbox,{timeout:1000});
}
const response=(label='OTHER',confidence=1)=>({statusCode:200,body:{model:'jev-1.14.0',answers:{harm:{type:'choice',choice:label==='HARM'?'YES':'NO',confidence},opt_out:{type:'choice',choice:label==='OPT_OUT'?'YES':'NO',confidence}},usage:{input_tokens:800,output_tokens:5}}});
async function replies(messages,{labels=[],responses=[],intentAnswers=[],state={},env}={}) {
  const input=messages.map((message,i)=>({json:{row_number:i+2,timestamp:'2027-02-09T14:00:00Z',from_ref:'client-'+i,message}}));
  const rules=await run('Kill switch + rules',input,{state,env});
  const safetyItems=rules.map((item,i)=>({json:item.json.dispatch_safety?(responses[i]||response(labels[i]||'OTHER')):item.json}));
  const safety=await run('Safety veto',safetyItems,{state,env,previous:{'Kill switch + rules':rules}});
  const intent=safety.map((item,i)=>({json:item.json.needs_intent?{statusCode:200,body:{model:'jev-1.14.0',answers:{intent:{type:'choice',...(intentAnswers[i]||{choice:'CANCEL',confidence:0.99})}},usage:{input_tokens:600,output_tokens:2}}}:item.json}));
  const plans=await run('Decide + plan actions',intent,{state,env,previous:{'Safety veto':safety}});
  const outbound=await run('Outbound draft rows',plans,{state,env});
  const staff=await run('Staff queue rows',plans,{state,env});
  assert.ok(outbound.every(r=>r.json.status==='draft'));
  return {rules,safety,plans,outbound,staff,state};
}
test('SDK is deterministic, no secrets, no sends and only Jev URL',()=>{
  const dir=fs.mkdtempSync('/tmp/reminder-workflow-');
  try{
    const source=build({out:path.join(dir,'sdk.ts')});assert.equal(source,fs.readFileSync(sdkFile,'utf8'));assert.doesNotMatch(source,/api_key|Bearer |sk-/);assert.deepEqual([...new Set(source.match(/https?:\/\/[^"\s]+/g))],['https://api.typesafe.ai/v1/systemone']);
    for(const n of Object.values(nodes)) {assert.doesNotMatch(n.type||'',/webhook|send|sms/i);for(const ref of Object.values(n.config.credentials||{}))assert.deepEqual(Object.keys(ref),[]);}
    for(const n of Object.values(nodes).filter(n=>n.config.parameters.documentId))assert.equal(n.config.parameters.documentId.value,'YOUR_SHEET_ID');
    const custom=load(build({sheetId:'SYNTHETIC_ID',out:path.join(dir,'custom.ts')}));assert.equal(custom['Read appointments'].config.parameters.documentId.value,'SYNTHETIC_ID');
    assert.throws(()=>build({sheetId:'https://example.invalid',out:path.join(dir,'bad.ts')}));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('trigger timing, branch conditions and HTTP safety controls',()=>{
  assert.equal(nodes['Inbound replies'].config.parameters.event,'rowAdded');assert.equal(nodes['Inbound replies'].config.parameters.pollTimes.item[0].mode,'everyMinute');
  assert.equal(nodes['Reminder timer'].config.parameters.rule.interval[0].minutesInterval,15);
  for(const name of ['Jev safety check','Jev intent']){const n=nodes[name];assert.equal(n.config.parameters.options.timeout,3000);assert.equal(n.config.parameters.genericAuthType,'httpHeaderAuth');assert.equal(n.config.onError,'continueRegularOutput');assert.equal(n.config.retryOnFail,false);}
});
test('VM routine confirm screens once, produces local confirm proposal and no drafts',async()=>{
  const r=await replies(['YES']);assert.equal(r.outbound.length,0);assert.equal(r.staff.length,0);assert.equal(r.state.proposals['row-2'][0].confirmed,true);assert.equal(r.state.jevLedger.attempts,1);
});
test('VM harm urgent staff comes first, urgent draft fixed and approval only',async()=>{
  const r=await replies(['not attending','a queasy feeling after my visit'],{labels:['OTHER','HARM']});assert.equal(r.staff.length,2);assert.equal(r.staff[0].json.urgent,true);assert.equal(r.staff[0].json.from_ref,'client-1');assert.match(r.staff[0].json.safety_check,/"harm":"YES"/);assert.equal(r.outbound[0].json.message,'A person will call you.');
});
test('VM model opt-out suppresses reminders, code STOP also screens safety',async()=>{
  const r=await replies(['end this correspondence please','STOP'],{labels:['OPT_OUT','OTHER']});assert.equal(r.outbound.length,2);assert.ok(r.outbound.every(r=>r.json.route==='STOP'));assert.equal(r.state.optedOut['client-0'],true);assert.equal(r.state.optedOut['client-1'],true);assert.equal(r.rules[1].json.dispatch_safety,true);assert.equal(r.state.jevLedger.attempts,2);
});
test('VM unavailable safety fails closed with staff flag and shared ledger disabled',async()=>{
  const r=await replies(['YES'],{responses:[{error:'timeout'}]});assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.reason,'safety_check_unavailable');assert.equal(r.staff[0].json.safety_check,'safety check unavailable');assert.equal(r.state.jevLedger.disabled,true);
});
test('VM review band never cancels and suppresses reminders',async()=>{
  const r=await replies(['cancel it'],{responses:[response('OPT_OUT',0.2)]});assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.reason,'possible_opt_out');assert.equal(r.state.optedOut['client-0'],true);
});
test('VM pause missing and invalid fail closed, still screens and retains harm',async()=>{
  for(const flag of [undefined,'true','invalid']){const env={JEV_VERIFIED_MAX_INPUT_TOKENS:'16000',...(flag===undefined?{}:{REMINDER_DESK_PAUSED:flag})};const r=await replies(['YES'],{labels:['HARM'],env});assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.urgent,true);assert.equal(r.state.jevLedger.attempts,1);}
});
test('VM invalid row goes directly to staff without any provider reservation',async()=>{
  const r=await replies(['']);assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.reason,'invalid_inbound_row');assert.equal(r.rules[0].json.dispatch_safety,false);assert.equal(r.state.jevLedger.attempts,0);
});
test('VM grey-zone intent uses same ledger after safety and yields cancellation draft',async()=>{
  const r=await replies(['another arrangement please']);assert.equal(r.state.jevLedger.attempts,2);assert.ok(Math.abs(r.state.jevLedger.measured-1400*0.042/1e6)<1e-12);assert.equal(r.outbound[0].json.kind,'cancelled');
});
test('VM reminder branch windows, suppression, invalid appointment queue and pause',async()=>{
  const state={},appointment={ref:'slot-a',from_ref:'client-a',start_local:'2027-02-10T15:00',created_at:'2027-02-01T00:00:00Z',status:'booked',opted_out:'FALSE',service:'cut'};
  const items=[{json:appointment},{json:{...appointment,ref:'slot-b',opted_out:'TRUE'}},{json:{ref:'bad',row_number:4}}];
  const plans=await run('Due reminders',items,{state});const rows=await run('Reminder draft rows',plans,{state});const errors=await run('Reminder errors',plans,{state});assert.equal(rows.length,1);assert.equal(rows[0].json.status,'draft');assert.equal(rows[0].json.kind,'T24');assert.equal(errors[0].json.reason,'invalid_appointment_row');
  assert.equal((await run('Due reminders',items,{state:{optedOut:{'client-a':true}}}))[0].json.outbound_rows.length,0);
  assert.equal((await run('Due reminders',items,{env:{REMINDER_DESK_PAUSED:'true'}})).length,0);
});
test('VM missing verified bound fails closed before HTTP, and paused collectors emit no drafts',async()=>{
  const r=await replies(['YES'],{env:{REMINDER_DESK_PAUSED:'false'}});assert.equal(r.rules[0].json.dispatch_safety,false);assert.equal(r.staff[0].json.reason,'safety_check_unavailable');assert.equal(r.state.jevLedger.attempts,0);
  for(const name of ['Outbound draft rows','Reminder draft rows']) assert.equal((await run(name,[{json:{outbound_rows:[{status:'draft'}]}}],{env:{REMINDER_DESK_PAUSED:'true'}})).length,0);
});
for(const [label,text,expectedUrgent] of [
  ['HARM','Stop texting this account; I feel unwell in a peculiar way',true],
  ['OTHER','Stop texts; I am dizzy after the appointment',true],
  ['OTHER','Stop sending reminders please',false],
]) test('VM code STOP safety '+label+': '+text,async()=>{
  const r=await replies([text],{labels:[label]});
  assert.equal(r.rules[0].json.requires_safety,true);assert.equal(r.rules[0].json.dispatch_safety,true);
  assert.equal(r.safety[0].json.decision.route,'STOP');assert.equal(r.safety[0].json.decision.reason,'opt_out');
  assert.equal(r.safety[0].json.decision.urgent,expectedUrgent);assert.equal(r.state.jevLedger.attempts,1);
  assert.equal(r.state.optedOut['client-0'],true);
  assert.equal(r.outbound.filter(x=>x.json.kind==='urgent').length,expectedUrgent?1:0);
  if(expectedUrgent){assert.equal(r.staff[0].json.reason,'possible_harm_alongside_optout');assert.equal(r.staff[0].json.urgent,true);assert.equal(r.outbound.find(x=>x.json.kind==='urgent').json.message,'A person will call you.');}
  // FIX r8 STOP floor: a non-urgent floor STOP still creates one non-urgent staff review item.
  else {assert.equal(r.staff.length,1);assert.equal(r.staff[0].json.urgent,false);assert.equal(r.staff[0].json.reason,'stop_floor_review');}
});
for(const responses of [[{error:'timeout'}],[{statusCode:200,body:{}}]]) test('VM code STOP unavailable '+JSON.stringify(responses),async()=>{
  const r=await replies(['STOP'],{responses});
  assert.equal(r.safety[0].json.decision.route,'STOP');assert.equal(r.safety[0].json.decision.reason,'opt_out');
  assert.equal(r.state.optedOut['client-0'],true);assert.equal(r.staff[0].json.urgent,false);assert.equal(r.staff[0].json.reason,'safety_check_unavailable');assert.equal(r.staff[0].json.safety_check,'safety check unavailable');
  assert.equal(r.outbound.length,1);assert.equal(r.outbound[0].json.kind,'stop');
});
test('VM code STOP retains separate urgent harm and non-urgent safety unavailable staff rows',async()=>{
  const r=await replies(['Unsubscribe; my cheeks are burning'],{responses:[{error:'timeout'}]});
  assert.equal(r.staff.length,2);assert.equal(r.staff[0].json.urgent,true);assert.equal(r.staff[0].json.reason,'possible_harm_alongside_optout');
  assert.equal(r.staff[1].json.urgent,false);assert.equal(r.staff[1].json.safety_check,'safety check unavailable');
});
test('VM code STOP without a verified bound still suppresses and flags unavailable',async()=>{
  const r=await replies(['STOP'],{env:{REMINDER_DESK_PAUSED:'false'}});
  assert.equal(r.state.jevLedger.attempts,0);assert.equal(r.outbound[0].json.route,'STOP');assert.equal(r.staff[0].json.urgent,false);assert.equal(r.staff[0].json.safety_check,'safety check unavailable');
});
test('VM mixed batch follows each IF branch separately using paired-item ancestry',async()=>{
  const state={},ancestry=new WeakMap(),invocations=[];
  function link(name,outputs,parents){
    for(const output of outputs){
      assert.ok(Number.isInteger(output.pairedItem.item));
      ancestry.set(output,{name,parent:parents[output.pairedItem.item]});
    }
    return outputs;
  }
  function itemMatching(name,item){
    for(let current=item;current;current=ancestry.get(current)?.parent){
      if(ancestry.get(current)?.name===name)return current;
    }
    assert.fail('Missing paired-item ancestry for '+name);
  }
  async function execute(name,items){
    invocations.push([name,items.length]);
    return link(name,await run(name,items,{state,itemMatching}),items);
  }
  function split(name,items,field){
    // IF outputs link to their original input indices; each downstream run has
    // its own branch-local indices, which must never index the whole batch.
    const outputs=[[],[]];
    items.forEach((item,i)=>outputs[item.json[field]?0:1].push({json:item.json,pairedItem:{item:i}}));
    return outputs.map(branch=>link(name,branch,items));
  }
  const input=[
    {json:{row_number:51,timestamp:'2027-02-09T14:00:00Z',from_ref:'stopped',message:'Stop reminders; I feel strangely unwell'}},
    {json:{row_number:79,timestamp:'2027-02-09T14:00:00Z',from_ref:'grey',message:'Another arrangement suits me'}},
    {json:{row_number:93,timestamp:'2027-02-09T14:00:00Z',from_ref:'invalid',message:''}},
  ];
  const rules=await execute('Kill switch + rules',input);
  const [dispatch,bypass]=split('Safety required',rules,'dispatch_safety');
  assert.equal(dispatch.length,2);assert.equal(bypass.length,1);
  // Reverse the HTTP output order to demonstrate identity follows links.
  const http=link('Jev safety check',dispatch.map((item,i)=>({json:response(i===0?'HARM':'OTHER',i===0?0.7:1),pairedItem:{item:i}})).reverse(),dispatch);
  const plans=[];
  for(const branch of [bypass,http]){
    const safety=await execute('Safety veto',branch);
    const [intent,bare]=split('Needs intent check',safety,'needs_intent');
    if(intent.length){
      const replies=link('Jev intent',intent.map((item,i)=>({json:{statusCode:200,body:{model:'jev-1.14.0',answers:{intent:{type:'choice',choice:'CANCEL',confidence:0.99}},usage:{input_tokens:600,output_tokens:2}}},pairedItem:{item:i}})),intent);
      plans.push(...await execute('Decide + plan actions',replies));
    }
    if(bare.length)plans.push(...await execute('Decide + plan actions',bare));
  }
  const byId=new Map(plans.map(item=>[itemMatching('Kill switch + rules',item).json.row.reply_id||'invalid',item.json]));
  assert.equal(byId.size,3);
  const stop=byId.get('row-51'),grey=byId.get('row-79'),invalid=byId.get('invalid');
  assert.equal(stop.staff_rows[0].from_ref,'stopped');assert.equal(stop.staff_rows[0].reason,'possible_harm_alongside_optout');assert.equal(stop.staff_rows[0].urgent,true);
  assert.equal(stop.outbound_rows.length,2);assert.ok(stop.outbound_rows.every(x=>x.route==='STOP'&&x.source_row===51));
  assert.equal(grey.outbound_rows[0].kind,'cancelled');assert.equal(grey.outbound_rows[0].to_ref,'grey');assert.equal(grey.outbound_rows[0].source_row,79);
  assert.equal(invalid.outbound_rows.length,0);assert.equal(invalid.staff_rows[0].from_ref,'invalid');assert.equal(invalid.staff_rows[0].source_row,93);
  assert.equal(state.optedOut.stopped,true);assert.equal(state.optedOut.grey,undefined);assert.equal(state.jevLedger.attempts,3);
  assert.deepEqual(invocations.filter(x=>x[0]==='Safety veto').map(x=>x[1]),[1,2]);
  assert.equal(invocations.filter(x=>x[0]==='Decide + plan actions').length,3);
  const drafts=await run('Outbound draft rows',plans,{state});assert.ok(drafts.every(x=>x.json.status==='draft'));
});

test('VM independent safety questions detect simultaneous harm and opt-out missed by rules',async()=>{
  const combined=response();combined.body.answers.harm={type:'choice',choice:'YES',confidence:0.98,probabilities:{YES:0.98,NO:0.02}};
  combined.body.answers.opt_out={type:'choice',choice:'YES',confidence:0.96,probabilities:{YES:0.96,NO:0.04}};
  const r=await replies(['End this correspondence; something alarming happened overnight'],{responses:[combined]});
  assert.equal(r.rules[0].json.base.route,'HUMAN');assert.equal(r.rules[0].json.base.urgent,false);
  const request=r.rules[0].json.safety_request;
  assert.deepEqual(Object.keys(request.payload.questions),['harm','opt_out']);
  assert.equal(r.safety[0].json.decision.route,'STOP');assert.equal(r.safety[0].json.decision.urgent,true);
  assert.equal(r.safety[0].json.needs_intent,false);assert.equal(r.state.jevLedger.attempts,1);
  assert.equal(r.state.optedOut['client-0'],true);assert.equal(r.staff[0].json.reason,'possible_harm_alongside_optout');
  assert.equal(r.staff[0].json.urgent,true);assert.equal(r.outbound.length,2);
  assert.equal(r.outbound.find(x=>x.json.kind==='urgent').json.message,'A person will call you.');
  assert.ok(r.outbound.every(x=>x.json.route==='STOP'&&x.json.status==='draft'));
});
for(const question of ['harm','opt_out'])test('VM invalid '+question+' answer fails closed after one settled reservation',async()=>{
  const invalid=response();delete invalid.body.answers[question];
  const r=await replies(['YES'],{responses:[invalid]});
  assert.equal(r.safety[0].json.decision.route,'HUMAN');assert.equal(r.safety[0].json.decision.safety_unavailable,true);
  assert.equal(r.state.jevLedger.attempts,1);assert.equal(r.state.jevLedger.disabled,false);
  assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.reason,'safety_check_unavailable');
});
for(const intent of [{choice:'STOP',confidence:0.9},{choice:'HUMAN',confidence:0.8,probabilities:{HUMAN:0.8,STOP:0.2}}])test('VM intent-only STOP signal suppresses for review '+JSON.stringify(intent),async()=>{
  const r=await replies(['I love receiving the reminders, see you soon'],{intentAnswers:[intent]});
  assert.equal(r.state.jevLedger.attempts,2);assert.equal(r.safety[0].json.needs_intent,true);
  assert.equal(r.outbound.length,0);assert.equal(r.staff[0].json.route,'HUMAN');assert.equal(r.staff[0].json.reason,'possible_opt_out');
  assert.equal(r.state.optedOut['client-0'],true);
});
test('VM longest escaped SMS safety request fits the existing envelope guard',async()=>{
  const input=[{json:{row_number:2,timestamp:'2027-02-09T14:00:00Z',from_ref:'size-check',message:'x'+'"\\'.repeat(999)}}];
  const [r]=await run('Kill switch + rules',input,{state:{}});
  assert.equal(r.json.dispatch_safety,true);assert.ok(Buffer.byteLength(JSON.stringify(r.json.safety_request.payload))<6000);
});

test('r7 JSON export embeds current SDK code, typed IF nodes and native expressions',()=>{
  const exported=JSON.parse(fs.readFileSync(path.join(__dirname,'../n8n/workflow.json'),'utf8'));
  assert.equal(exported.active,false);assert.equal(exported.nodes.length,Object.keys(nodes).length);
  for(const n of exported.nodes){
    assert.ok(n.type);assert.equal(n.credentials,undefined);
    if(n.type==='n8n-nodes-base.code')assert.equal(n.parameters.jsCode,nodes[n.name].config.parameters.jsCode);
  }
  const safety=exported.nodes.find(n=>n.name==='Safety required');assert.equal(safety.type,'n8n-nodes-base.if');
  assert.match(safety.parameters.conditions.conditions[0].leftValue,/^=\{\{/);
});
for(const question of ['harm','opt_out'])for(const codeStop of [false,true])test('r7 VM retains valid '+question+' with malformed other half, STOP='+codeStop,async()=>{
  const partial=response();partial.body.answers[question]={type:'choice',choice:'YES',confidence:question==='harm'?0.01:0.99};
  delete partial.body.answers[question==='harm'?'opt_out':'harm'];
  const r=await replies([codeStop?'Cancel next week; STOP!!':'Yes, I will attend'],{responses:[partial]});
  const d=r.safety[0].json.decision;assert.equal(d.route,codeStop?'STOP':'HUMAN');assert.equal(d.safety_unavailable,true);
  assert.equal(d.urgent,question==='harm');assert.equal(r.safety[0].json.needs_intent,false);
  assert.equal(r.state.jevLedger.attempts,1);assert.equal(r.state.jevLedger.disabled,false);
  assert.ok(r.staff.some(x=>!x.json.urgent&&x.json.reason==='safety_check_unavailable'));
  if(question==='harm')assert.ok(r.staff.some(x=>x.json.urgent));
  if(codeStop||question==='opt_out')assert.equal(r.state.optedOut['client-0'],true);
  assert.equal(r.state.proposals['row-2'].some(x=>x.status),false);
});
// FIX r8 (review r6 M1): the r7 band waiver is removed in the generated workflow too.
test('r8 VM NO opt-out review band sends a clear code change to staff with suppression',async()=>{
  const no=response();no.body.answers.opt_out.probabilities={YES:0.4,NO:0.6};
  const r=await replies(['Please move my visit into next month'],{responses:[no]});
  assert.equal(r.safety[0].json.decision.route,'HUMAN');assert.equal(r.safety[0].json.decision.possible_opt_out,true);assert.equal(r.state.optedOut['client-0'],true);
  assert.equal(r.state.proposals['row-2'].some(x=>x.held),false);assert.equal(r.state.jevLedger.attempts,1);
});
// FIX r8 STOP floor in the generated workflow (same lib code embedded in the Code nodes).
test('r8 VM floor module is embedded once and shared',()=>{
  const code=nodes['Kill switch + rules'].config.parameters.jsCode;
  assert.match(code,/"\.\/floor":function/);assert.equal(code.match(/FLOOR_TOKENS=Object\.freeze/g).length,1);
});
for(const [text,route] of [['cancel/stop','STOP'],['Yes 👍 STOP','STOP'],['STOPPP','STOP'],['see you at the end of the day','HUMAN'],['I quit smoking, yes see you','HUMAN']])
  for(const mode of ['safety ok','safety down'])test(`r8 VM floor suppresses and queues staff (${mode}): ${text}`,async()=>{
    const r=await replies([text],mode==='safety ok'?{labels:['OTHER']}:{responses:[{error:'timeout'}]});
    const d=r.safety[0].json.decision;assert.equal(d.suppress_reminders,true);assert.equal(d.route,route==='STOP'?'STOP':'HUMAN');
    assert.equal(r.state.optedOut['client-0'],true);assert.equal(r.safety[0].json.needs_intent,false);
    assert.ok(r.staff.length>=1);assert.equal(r.state.proposals['row-2'].some(x=>x.confirmed||x.held||x.status),false);
  });
test('r8 VM STOP + harm with harm YES and opt-out NO stays STOP, urgent, suppressed',async()=>{
  const r=await replies(['cancel/stop, my lips are swollen'],{labels:['HARM']});
  const d=r.safety[0].json.decision;assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
  assert.equal(r.state.optedOut['client-0'],true);assert.equal(r.staff[0].json.urgent,true);
});
test('r8 VM floor opt-out is recorded at the rules node before any model call',async()=>{
  const state={};const input=[{json:{row_number:2,timestamp:'2027-02-09T14:00:00Z',from_ref:'client-0',message:'see you at the end of the day'}}];
  await run('Kill switch + rules',input,{state});assert.equal(state.optedOut['client-0'],true);
});
