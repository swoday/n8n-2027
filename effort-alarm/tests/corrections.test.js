'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{record}=require('../lib/corrections'),{createMock}=require('../lib/adapters'),{run,event}=require('./helpers'),{verify}=require('../lib/audit');
test('authenticated lead correction is appended, original preserved',async()=>{const store=createMock(),d=await run([event({body:'We cannot trade.'})],{store}),before=store.getDecision(d.decisionHash);const c=await record({ref:'COR-1',decisionRef:d.ref,decisionHash:d.decisionHash,score:0,tier:'QUEUE',reason:'Lead reviewed the synthetic journey.'},{authenticated:true,role:'support_lead',actor:'Priya'},store);a.deepEqual(store.getDecision(d.decisionHash),before);a.equal(c.before.score,6);a.equal(c.after.score,0);a.equal(c.originalDigest,d.decisionHash);const s=store.snapshot();a.equal(s.records.length,2);a.equal(verify(s.records,s.head),true);a.equal(c.ticketWrites,0);});
for(const identity of [null,{authenticated:false,role:'support_lead',actor:'Priya'},{authenticated:true,role:'customer',actor:'Priya'},{authenticated:true,role:'support_lead',actor:'other'}])test('forged correction rejected '+JSON.stringify(identity),async()=>{
 const store=createMock(),d=await run(undefined,{store});
 const command={ref:'COR-1',decisionRef:d.ref,decisionHash:d.decisionHash,score:0,tier:'QUEUE',reason:'Lead reviewed this journey.'};
 await a.rejects(()=>record(command,identity,store),/correction_unauthorized/);
 a.equal(store.snapshot().records.length,1);
 const accepted=await record(command,{authenticated:true,role:'support_lead',actor:'Priya'},store);a.equal(accepted.actor,'Priya');
});
