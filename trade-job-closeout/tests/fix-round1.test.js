'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),channels=require('../lib/channels'),{cases}=require('./fix-cases');
for(const channel of channels.list())for(const row of cases(channel))test('fix library '+channel+' '+row.name,()=>{const result=h.decide(row.input);a.equal(result.status,row.reasons.length?'HOLD_CLOSEOUT_REVIEW':'READY_FOR_HANDOVER_SIGNOFF');a.deepEqual(result.reasons,row.reasons);});
test('READY card states the human decision boundary',()=>{a.ok(h.decide(h.clean()).proposal.summary.includes('READY is not approval to close a job, invoice or release retention.'));});
