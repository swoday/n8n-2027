'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),{card}=require('../lib/templates');
for(const key of h.policy.switches)for(const moment of ['before','judge','audit','card'])test('simulated kill switch '+key+' '+moment,async()=>{
 const env=h.switches(),cards=[];
 if(moment==='before')env[key]='true';
 const judge=h.judge({transport:async()=>{if(moment==='judge')env[key]='true';return h.response();}});
 const store={append:async()=>{if(moment==='audit')env[key]='true';},card:async c=>{if(moment==='card')env[key]='true';if(env[key]==='false')cards.push(c);}};
 const d=await h.run(h.input(),{env,judge,store});a.equal(d.status,'REVIEW');a.ok(d.reasons.includes('KILL_SWITCH'));a.equal(card(d,env),null);a.equal(cards.length,0);
});
test('missing/invalid switch fails paused; stronger hold survives pause',async()=>{const env=h.switches();delete env.COI_GATE_PAUSED;const x=h.input();x.lines[1].expiry_date=h.evidence('2026-01-01');const d=await h.run(x,{env});a.equal(d.status,'HOLD_PAYMENT');a.ok(d.reasons.includes('KILL_SWITCH'));});
test('audit failure prevents ready',async()=>{const d=await h.run(h.input(),{store:{append:async()=>{throw Error('store down');}}});a.equal(d.status,'REVIEW');a.ok(d.reasons.includes('REGISTER_UNAVAILABLE'));});
test('pause during audit appends the final restrictive decision',async()=>{const env=h.switches(),records=[];let head=require('../lib/audit').genesis;const store={get head(){return head;},append:async e=>{records.push(e);head=e.hash;env.COI_GATE_PAUSED='true';}};const d=await h.run(h.input(),{env,store});a.equal(d.status,'REVIEW');a.equal(records.at(-1).record.decision.status,'REVIEW');a.equal(require('../lib/audit').verify(records,head),true);});
