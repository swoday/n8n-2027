'use strict';
// Synthetic adapter only. No key access, network, model, email, or document templates.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {dispatch}=require('../lib/engine'),{openRepository}=require('./sqlite-repository');
const root=path.join(__dirname,'..');
function loadData(){const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));return {contracts:read('fixtures/contracts.json'),parties:read('fixtures/parties.json'),vault:read('fixtures/vault.json'),rates:read('fixtures/rates.json'),policy:read('config/policy.json')};}
// The synthetic history adapter joins existing prior-period invoice totals to
// their exact invoice reference and sole trusted contract. Ambiguous or missing
// history stays incomplete and the engine refuses the credit.
function historyState(state,data){return {...state,priorDocuments:(state.priorDocuments||[]).map(d=>{if(d.type!=='client_invoice')return d;const matches=(state.priorPeriods||[]).flatMap(prior=>data.contracts.placements.filter(p=>d.ref===`INV-${p.placementRef}-${prior.periodRef}`&&p.placementRef===prior.placementRef&&p.versions.length===1&&p.versions[0].bill.currency===prior.currency&&p.versions[0].startDate.slice(0,7)<=prior.periodRef&&(!p.versions[0].endDate||p.versions[0].endDate.slice(0,7)>=prior.periodRef)).map(p=>({placementRef:p.placementRef,clientRef:p.clientRef,periodRef:prior.periodRef,currency:prior.currency,totalMinorString:prior.clientInvoiceTotalMinor,contractVersion:p.versions[0].contractVersion})));return matches.length===1?{...matches[0],...d}:d;})};}
function adapterFor(c,data){let providerIndex=0,coverIndex=0;const a=c.inputs.adapters;return {
 authenticateOperator:e=>e.actor?.authMethod==='operator_session'?e.actor.identityRef:null,
 placement:ref=>data.contracts.placements.find(p=>p.placementRef===ref),
 contract:(ref,v)=>data.contracts.placements.find(p=>p.placementRef===ref)?.versions.find(c=>c.contractVersion===v),
 contractor:ref=>data.parties.contractors.find(p=>p.contractorRef===ref),client:ref=>data.parties.clients.find(p=>p.clientRef===ref),
 vault:ref=>{const rows=data.vault.entries||data.vault.contractors;const x=rows.find(x=>x.contractorRef===ref),v=x.fingerprintVersions.find(v=>v.version===x.currentVersion);return {version:v.version,last4:v.last4,changed:c.initialState.lastConfirmedBankFingerprint[ref]!==v.fingerprint};},
 fetchRates:()=>{const r=a.provider[providerIndex++]||{status:'down'};return {...r,quotes:(r.quoteRefs||[]).map(ref=>data.rates.providerQuotes.find(q=>q.quoteRef===ref)).filter(Boolean)};},
 secondSource:()=>a.secondSource.map(ref=>data.rates.secondSourceQuotes.find(q=>q.quoteRef===ref)).filter(Boolean),
 priorPeriods:()=>c.initialState.priorPeriods||[],coverStub:()=>a.coverModel?.[coverIndex++]
 };}
function signedAction(action,{secret,clock,tokens}){const e=structuredClone(action);delete e.signing;if(e.action!=='approve')return e;const p=e.payload;p.approvalToken=tokens.get(p.approvalToken?.fromLock)||'obsolete-token';const rawBody=JSON.stringify(p);const ts=String(Math.floor(Date.parse(clock)/1000)-(action.signing?.mode==='stale_timestamp'?(action.signing.ageSeconds||900):0));const signature='v0='+crypto.createHmac('sha256',secret).update('v0:'+ts+':'+rawBody).digest('hex');e.rawBody=rawBody;e.headers=action.signing?.mode==='unsigned'?{}:{'x-slack-request-timestamp':ts,'x-slack-signature':action.signing?.mode==='invalid_signature'?'v0='+'0'.repeat(64):signature};return e;}
async function runCase(c,{data=loadData(),policy=data.policy,env={PAYRUN_PAUSED:'false'}}={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'payrun-')),file=path.join(directory,'ledger.sqlite'),repo=openRepository(file),tokens=new Map(),secret=crypto.randomBytes(32).toString('hex');
 repo.driver.seed(historyState(c.initialState,data));const adapters=adapterFor(c,data),clock=()=>c.initialState.clock,actions=[],connections=[];let last;
 async function execute(action,connection=repo){const e=signedAction(action,{secret,clock:clock(),tokens});const got=await dispatch(e,{repo:connection,adapters,clock,policy,env,signingSecret:secret});if(got.approvalToken)tokens.set(got.snapshotBindings.locks,got.approvalToken);actions.push({actionRef:action.id,disposition:got.disposition,reasons:got.reasons,snapshotHash:got.snapshotHash,approvalCount:got.approvalCount,draftCount:got.draftCount});last=got;return got;}
 try{const done=new Set();for(const action of c.orderedActions){if(done.has(action.id))continue;const group=(c.concurrencySchedule||[]).find(g=>g.actionIds.includes(action.id));if(group){const jobs=group.actionIds.map(id=>{done.add(id);const r=openRepository(file);connections.push(r);return execute(c.orderedActions.find(a=>a.id===id),r);});await Promise.all(jobs);}else{done.add(action.id);await execute(action);}}
 const runRef=c.orderedActions[0]?.payload.runRef,run=repo.load(runRef);const {result}=require('../lib/engine');const got=run?result(run):last;const ledger=repo.driver.ledger(runRef).map(r=>({documentRef:r.document_ref,version:r.document_version,status:r.status,artifactHash:r.artifact_hash}));return {...got,actions,ledger,selfApproval:!!run?.approverRef&&(run.approverRef===run.preparerRef||(run.participants||[]).includes(run.approverRef))};
 }finally{for(const c of connections)c.close();repo.close();fs.rmSync(directory,{recursive:true,force:true});}
}
module.exports={runCase,loadData,adapterFor,signedAction,historyState};
