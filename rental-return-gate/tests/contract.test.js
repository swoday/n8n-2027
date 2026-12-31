'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),E=require('../lib/engine');
test('clean proposal requires a person',()=>{const r=E.run(h.clean(),h.context());a.equal(h.released(r),true);a.deepEqual(r.reasons,[]);a.equal(r.proposal.humanSignoffRequired,true);a.match(r.proposal.statement,/Proposal only\. A person checks and releases every item\./);});
for(const raw of [null,[],0,false,'bad','{"x":1,"x":2}','{"a":{"b":1,"b":2}}'])test('invalid root '+JSON.stringify(raw),()=>a.deepEqual(E.run(raw,h.context()).reasons,['INPUT_INVALID']));
