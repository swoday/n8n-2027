'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),channels=require('../lib/channels'),{risks,scenario}=require('./risk-cases'),catalogue=Object.keys(require('../config/reasons.json').reasons);
test('every reason has an exact scenario from a clean base',()=>{a.deepEqual(Object.keys(risks).sort(),catalogue.sort());});
for(const code of Object.keys(risks))test('exact reason union '+code,()=>{const s=scenario(code);a.deepEqual(h.decide(s.input,s.options).reasons,s.expected);});
for(const channel of channels.list()){
 for(let i=0;i<12;i++)test('clean class '+i+' through '+channel,()=>{const v=h.clean(i);v.channel=channel;a.deepEqual(h.decide(v).reasons,[]);});
 for(const code of Object.keys(risks))test(code+' through '+channel,()=>{const s=scenario(code,channel);const d=h.decide(s.input,s.options);a.equal(d.status,'HOLD_CLOSEOUT_REVIEW');a.deepEqual(d.reasons,s.expected);});
}
test('registry equals pinned channels and returns an isolated copy',()=>{const x=channels.list();x.push('Other');a.deepEqual(channels.list(),require('../config/gate.json').channels);});
