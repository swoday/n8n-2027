'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),E=require('../lib/engine'),channels=require('../lib/channels'),h=require('./helpers'),risks=require('./risk-cases');
for(const channel of channels.list()){
 for(let i=1;i<=12;i++)test('clean '+i+' channel '+channel,()=>{const x=h.clean(i);x.channel=channel;const types=['generator','drill','gazebo'],t=types[(i-1)%3];x.assets[0].type=t;x.returns[0].accessoriesReturned={generator:2,drill:1,gazebo:4}[t]+i-1;x.returns[0].usageHours=i;x.rentals[0].rentalVersion=i;x.returns[0].rentalVersion=i;x.inspections[0].rentalVersion=i;const r=E.run(x,h.context());a.equal(h.released(r),true);a.deepEqual(r.reasons,[]);});
 for(const row of risks.cases(channel))test(row.name+' channel '+channel,()=>{const r=E.run(row.input,row.context);a.equal(r.status,'HOLD_RETURN_REVIEW');a.deepEqual(r.reasons,row.reasons);});
}
test('channel registry is pinned and every channel is covered',()=>a.deepEqual(channels.list(),require('../config/gate.json').channels));
