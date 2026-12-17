'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),s=require('../lib/score');
test('structured contributions and cap',()=>{const d=s.compute({contactCount:3,reopenings:1,assigneeTransitions:2,groupTransitions:1,channelSwitches:1,waitMs:50*3600000});a.equal(d.score,13);a.equal(d.tier,'ESCALATED');a.equal(d.contributions.wait_on_support,3);});
test('tier boundaries and add-only merge',()=>{for(const [score,tier]of [[0,'QUEUE'],[2,'QUEUE'],[3,'TRIAGE'],[5,'TRIAGE'],[6,'ESCALATED']])a.equal(s.tier(score),tier);a.equal(s.raise({score:8,tier:'ESCALATED',reasons:['x']},{score:0,tier:'QUEUE',reasons:[]}).score,8);});
