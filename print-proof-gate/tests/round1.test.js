'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const E=require('../lib/engine'),P=require('../lib/card'),A=require('../lib/audit'),D=require('../scripts/source-digest'),W=require('./workflow-harness');
const {clean,clone}=require('./helpers'),{list}=require('../lib/channels'),{eachCase,eachControl,limit}=require('./round1-cases');
const decision=(result,reasons,label)=>assert.deepEqual({status:result.status,reasons:result.reasons},{status:reasons.length?'HOLD_PROOF_REVIEW':'READY_FOR_PRINT_RELEASE_SIGNOFF',reasons},label);
test('round one library safety cases have exact sorted reasons on every registered channel',()=>{eachCase((c,reasons,label)=>decision(E.run(c.input,c.runtime),reasons,label));eachControl((c,reasons,label)=>decision(E.run(c.input,c.runtime),reasons,label));});
for(const limited of [false,true])test('round one exported Code safety cases on every channel, limited='+limited,t=>{
 const wf=W.read(t);if(!wf)return;
 const verify=(c,reasons,label)=>{const runtime=Object.fromEntries(['gateEnabled','trustedNow','fileBytes','expectedManifest'].filter(k=>Object.hasOwn(c.runtime,k)).map(k=>[k,c.runtime[k]]));decision(W.pipeline(wf,{ref:'ROUND1',input:c.input,runtime,harness_fault:'NONE'},{limited})[0].json,reasons,label);};
 eachCase(verify);eachControl(verify);
});
function configCopies(fn){
 const variants=[];for(const value of [false,undefined,'true']){
  variants.push({name:'gate '+String(value),mutate:config=>{if(value===undefined)delete config.gate.gateEnabled;else config.gate.gateEnabled=value;},disabled:()=>true});
  for(const channel of list())variants.push({name:channel+' '+String(value),mutate:config=>{const row=config.channels.intakeChannels.find(x=>x.id===channel);if(value===undefined)delete row.allowedForReady;else row.allowedForReady=value;},disabled:id=>id===channel});
 }
 for(const variant of variants){const base=fs.mkdtempSync(path.join(os.tmpdir(),'proof-config-'));try{
  for(const file of D.SOURCE_FILES){const target=path.join(base,file);try{fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(D.root,file),target);}catch(e){if(e.code!=='ENOENT'||!D.WITHHELD_PATHS.includes(file))throw e;}}
  fs.mkdirSync(path.join(base,'fixtures'),{recursive:true});fs.copyFileSync(path.join(D.root,'fixtures/dev-cases.json'),path.join(base,'fixtures/dev-cases.json'));
  const config=D.config();variant.mutate(config);for(const file of ['gate','channels'])fs.writeFileSync(path.join(base,'config',file+'.json'),JSON.stringify(config[file]));
  const digest=require(path.join(base,'scripts/source-digest.js')).configDigest();assert.notEqual(digest,D.configDigest());fn(base,digest,variant);
 }finally{for(const key of Object.keys(require.cache))if(key.startsWith(base+path.sep))delete require.cache[key];fs.rmSync(base,{recursive:true,force:true});}}
}
test('trusted gate and channel flags fail closed in temporary configuration copies',()=>configCopies((base,digest,variant)=>{
 const engine=require(path.join(base,'lib/engine.js'));
 for(const channel of list())for(const payload of [false,true]){const c=clean();c.input.channel=channel;c.runtime.configDigest=digest;if(payload)c.input.gateEnabled=true;const reasons=[...(variant.disabled(channel)?['GATE_DISABLED']:[]),...(payload?['SUBMITTED_DECISION']:[])].sort();decision(engine.run(c.input,c.runtime),reasons,variant.name+' '+channel+' payload='+payload);}
}));
test('exported Code enforces temporary config flags with a recomputed digest',t=>{
 if(!W.artifact('scripts/build-workflow.js',t))return;
 configCopies((base,digest,variant)=>{const wf=JSON.parse(require(path.join(base,'scripts/build-workflow.js')).render(true)['workflow.json']);
  for(const limited of [false,true])for(const channel of list()){
   const c=clean();c.input.channel=channel;
   const runtime={...c.runtime,configDigest:digest};let items=[{json:{stage:'synthetic',input:c.input,runtime,findings:[]}}];
   for(const node of wf.nodes.slice(2,9))items=W.execute(node,items,{limited});
   decision(items[0].json,variant.disabled(channel)?['GATE_DISABLED']:[],variant.name+' '+channel+' limited='+limited);
  }
 });
});
test('library READY card and proposal show status, pinned notice and fixed scope sentence',()=>{
 for(const channel of list()){const c=clean();c.input.channel=channel;const result=E.run(c.input,c.runtime);decision(result,[],channel);assert.equal(result.proposal.notice,P.notice+' '+limit);const card=P.render(result);assert(card.includes(result.status));assert(card.includes(P.notice));assert(card.includes(limit));}
});
for(const limited of [false,true])test('Code READY and Last Resort Hold cards disclose scope, limited='+limited,t=>{
 const wf=W.read(t);if(!wf)return;for(const channel of list()){
  const c=clean();c.input.channel=channel;const result=W.pipeline(wf,{ref:'CARD',input:c.input,runtime:c.runtime,harness_fault:'NONE'},{limited})[0].json;decision(result,[],channel);assert.equal(result.proposal.notice,P.notice+' '+limit);assert(result.card.includes(result.status));assert(result.card.includes(P.notice));assert(result.card.includes(limit));
  const last=W.execute(wf.nodes.find(n=>n.name==='Last Resort Hold'),[{json:{channel}}],{limited})[0].json;decision(last,['OUTPUT_INVALID'],channel);assert(last.card.includes(last.status));assert(last.card.includes(P.notice));assert(last.card.includes(limit));
 }
});
for(const limited of [false,true])test('two offline audit runs share a store and link verified receipts, limited='+limited,t=>{
 const wf=W.read(t);if(!wf)return;const store={};const first=W.pipeline(wf,null,{limited,store})[0].json,second=W.pipeline(wf,null,{limited,store})[0].json;decision(first,[],'first');decision(second,[],'second');assert(A.verify(first.audit));assert(A.verify(second.audit));assert.equal(first.audit.previousHash,null);assert.equal(second.audit.previousHash,first.audit.receiptHash);assert.equal(store.proofReceipts.receipts.length,2);assert(A.verifyStore(store.proofReceipts));const changed=clone(store);changed.proofReceipts.receipts[1].previousHash=null;assert(!A.verifyStore(changed.proofReceipts));
});
