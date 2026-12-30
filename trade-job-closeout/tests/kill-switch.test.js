'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),{risks,scenario}=require('./risk-cases');
for(const value of [true,false,null,'true',undefined])test('exact library kill switch '+String(value),()=>{a.deepEqual(h.decide(h.clean(),{killSwitch:value}).reasons,value===false?[]:['KILL_SWITCH']);});
for(const code of Object.keys(risks))test('kill switch retains '+code,()=>{const s=scenario(code);const d=h.decide(s.input,{...s.options,killSwitch:true});a.equal(d.status,'HOLD_CLOSEOUT_REVIEW');a.deepEqual(d.reasons,code==='INPUT_INVALID'?['INPUT_INVALID']:[...new Set([...s.expected,'KILL_SWITCH'])].sort());});
for(const config of [undefined,null,{},[],true,false,'', {gate:{}}])test('config fault '+JSON.stringify(config),()=>{a.deepEqual(h.decide(h.clean(),{config}).reasons,['CONFIG_INVALID']);});
for(const branch of ['gate','requirements','reasons','free-text'])test('config digest pins '+branch,()=>{const config=h.clone(require('../lib/schema').defaultConfig);config[branch].extra=true;a.deepEqual(h.decide(h.clean(),{config}).reasons,['CONFIG_INVALID']);});
for(const trustedNow of [undefined,null,{},false,'','2026-02-29T12:00:00Z'])test('trusted clock fault '+JSON.stringify(trustedNow),()=>{a.deepEqual(h.decide(h.clean(),{trustedNow}).reasons,['CONFIG_INVALID']);});
