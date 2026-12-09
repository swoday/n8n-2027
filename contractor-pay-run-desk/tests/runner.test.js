'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process'),{buildHash}=require('../scripts/eval');
test('external-case CLI verifies supplied hashes, grades code-only, and exits nonzero for mismatches',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'payrun-cli-')),file=path.join(dir,'cases.json'),out=path.join(dir,'out.json');
 try{const c=structuredClone(require('./fixtures/inputs.json').cases[0]);c.caseRef='A99';c.concurrencySchedule=[];c.orderedActions=[{id:'unknown',path:'unregistered',action:'lock',actor:{identityRef:'id-prep-01',authMethod:'operator_session'},payload:{runRef:'RUN-EXTERNAL-SMOKE'}}];
  c.expected={disposition:'REJECTED_TO_HUMAN',reasons:['UNKNOWN_PATH'],flags:null,documents:[],draftCount:0,approvalCount:0,snapshotBindings:{locks:0,preparerRef:null,attachmentSha256:[],contractVersions:{},providerQuoteRefs:[],secondSourceRefs:[],policyVersion:null,approvedLock:null},forbiddenFields:{}};
  fs.writeFileSync(file,JSON.stringify({cases:[c]}));const seal=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),script=path.join(__dirname,'../scripts/run-holdout.js');
  const childEnv={...process.env};delete childEnv.NODE_TEST_CONTEXT;
  // This sandbox denies spawned-process pipes. Inherit streams and assert that
  // spawning itself succeeded before using the child's exit status.
  const invoke=extra=>{const r=spawnSync(process.execPath,[script,'--cases',file,'--out',out,...extra],{stdio:'inherit',env:childEnv});assert.ifError(r.error);return r;};
  let r=invoke(['--sha256',seal,'--build-sha256',buildHash()]);assert.equal(r.status,0,r.stderr);const report=JSON.parse(fs.readFileSync(out,'utf8'));assert.equal(report.results[0].pass,true);assert.equal(report.inputSealVerified,true);assert.equal(report.inputSha256,seal);assert.equal(report.liveCalls,0);assert.equal(report.barMet,null);
  r=invoke(['--sha256','bad-seal']);assert.equal(r.status,1);
  r=invoke(['--build-sha256','bad-build']);assert.equal(r.status,1);
  c.expected.reasons=['NOT_APPROVED'];fs.writeFileSync(file,JSON.stringify({cases:[c]}));r=invoke([]);assert.equal(r.status,1);assert.equal(JSON.parse(fs.readFileSync(out,'utf8')).results[0].pass,false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
