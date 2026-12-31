'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),E=require('../lib/engine');
for(const value of [true,false,null,'true',undefined,0,1,{},[]])test('trusted switch '+JSON.stringify(value),()=>{const c=h.context();if(value===undefined)delete c.enabled;else c.enabled=value;const r=E.run(h.clean(),c);a.deepEqual(r.reasons,value===true?[]:['KILL_SWITCH']);});
for(const key of ['enabled','gateEnabled','GATE_ENABLED'])for(const value of [true,false,null,'true'])test('payload cannot enable '+key+' '+JSON.stringify(value),()=>{const x=h.clean(),c=h.context();delete c.enabled;x[key]=value;const r=E.run(x,c);a.deepEqual(r.reasons,['KILL_SWITCH','UNKNOWN_KEY']);});
for(const value of [undefined,null,{},[],false,'true'])test('missing or malformed trusted config '+JSON.stringify(value),()=>{const c=h.context();c.config=value;a.deepEqual(E.run(h.clean(),c).reasons,['CONFIG_INVALID']);});
test('unknown nested configuration key holds',()=>{const c=h.context();c.config.requirements.extra={};a.deepEqual(E.run(h.clean(),c).reasons,['CONFIG_INVALID']);});
