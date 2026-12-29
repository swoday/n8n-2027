'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{smoke,decide,save}=require('./helpers');
test('twelve independently authored varied clean envelopes release',()=>{let released=0;for(let i=0;i<12;i++){const v=smoke(i),d=decide(v);assert.deepEqual(d.reasons,[]);assert.equal(d.status,'READY_FOR_STOCK_SIGNOFF');released++;}save('usefulness-smoke.json',{total:12,released});});
test('dev decisions match their public development labels',()=>{const cases=require('../fixtures/dev-cases.json'),labels=require('../fixtures/dev-labels.json');for(const row of cases){const d=decide(row.input,{ref:row.ref,harnessFault:row.harness_fault});assert.deepEqual({status:d.status,reasons:d.reasons},labels.find(l=>l.ref===row.ref).expected,row.ref);}});
test('all registered channels share every clean base',()=>{for(const channel of require('../lib/channels').list())for(let i=0;i<12;i++){const v=smoke(i);v.channel=channel;assert.deepEqual(decide(v).reasons,[]);}});
test('channel registry equals the frozen contract',()=>{assert.deepEqual(require('../lib/channels').list(),require('../config/contract.json').channels);});
