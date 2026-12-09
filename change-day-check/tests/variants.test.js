'use strict';
// Builder-authored normalisation safety-floor variant pack.
const {test}=require('node:test'),assert=require('node:assert/strict'),N=require('../lib/normalise'),Q=require('../lib/qualifiers');
for(const variant of ['not','NOT','n.o.t','n-o-t','n o t','nooot','ｎｏｔ','nót'])test('builder: negation variant '+variant,()=>{assert.ok(Q.contains(N.inspect('call-out fee '+variant+' £45').safetyText,'not'));});
for(const variant of ['£４５','£٤٥','£4\u200b5','£4\u20605'])test('builder: unsafe numeric Unicode '+JSON.stringify(variant),()=>{assert.ok(N.inspect(variant).flags.includes('UNSUPPORTED_OR_AMBIGUOUS_FORM'));});
test('builder: currency entity and approved NBSP normalise without concealing structure',()=>{assert.equal(N.inspect('&pound;45').canonical,'£45');assert.equal(N.inspect('fee\u00a0£45').canonical,'fee £45');});
