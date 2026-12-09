'use strict';
const {parentPort,workerData:w}=require('node:worker_threads'),{openRepository}=require('../scripts/sqlite-repository'),{dispatch}=require('../lib/engine'),{adapterFor,loadData}=require('../scripts/fixture-runner');
const repo=openRepository(w.file),data=loadData(),barrier=new Int32Array(w.barrier);
parentPort.postMessage('ready');Atomics.wait(barrier,0,0);
(async()=>{if(w.crash){repo.transaction(tx=>{const r=tx.getRun('crash');tx.reserveDocumentUnique(r,{ref:'INV-crash',version:1},'a'.repeat(64));process.exit(0);});}else{const g=await dispatch(w.envelope,{repo,adapters:adapterFor(w.scenario,data),clock:()=>w.scenario.initialState.clock,policy:data.policy,env:{PAYRUN_PAUSED:'false'},signingSecret:w.secret});parentPort.postMessage({disposition:g.disposition,reasons:g.reasons});repo.close();}})().catch(()=>{parentPort.postMessage({failure:'WORKER_FAILED'});process.exitCode=1;});
