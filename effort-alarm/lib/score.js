'use strict';
const defaults=require('../config/policy.json');
const tier=score=>score>=defaults.escalateAt?'ESCALATED':score>=defaults.triageAt?'TRIAGE':'QUEUE';
const rank={QUEUE:0,TRIAGE:1,ESCALATED:2};
function compute(m,p=defaults){
 const contributions={extra_contact:Math.max(0,m.contactCount-1)*p.extraContact,reopening:m.reopenings*p.reopening,assignee_transition:m.assigneeTransitions*p.assigneeTransition,group_transition:m.groupTransitions*p.groupTransition,channel_switch:m.channelSwitches*p.channelSwitch,wait_on_support:Math.min(p.waitCap,Math.floor(m.waitMs/p.waitBlockMs))};
 const score=Object.values(contributions).reduce((a,b)=>a+b,0);
 return {score,tier:tier(score),reasons:Object.keys(contributions).filter(k=>contributions[k]>0),contributions};
}
function raise(base,addition={}){
 const score=base.score===null?(addition.score>0?addition.score:null):Math.max(base.score,addition.score||0);
 const numeric=tier(score||0),t=[base.tier,addition.tier||'QUEUE',numeric].sort((a,b)=>rank[b]-rank[a])[0];
 return {...base,score,tier:t,reasons:[...new Set([...base.reasons,...addition.reasons||[]])]};
}
module.exports={compute,raise,tier,rank};
