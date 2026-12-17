'use strict';
const accounts=require('../fixtures/dev-events.json').cases[0].accounts;
const templates=require('../fixtures/dev-judge.json').templates;
const {createJudge}=require('../lib/jev');
function event(overrides={}){return {ref:'EV-1',ticketRef:'TKT-1',accountRef:'ACC-CAF2',requesterRef:'REQ-1',issueRef:'ISS-1',at:'2026-12-07T10:00:00Z',channel:'chat',authorType:'customer',origin:'customer_direct',body:'Where is the report?',status:'open',assigneeRef:null,groupRef:null,waitingOn:'support',...overrides};}
function snapshot(events=[event()]){return {events,historyState:{complete:true,readable:true,issueLinkTrusted:true,linkedIssueRef:'ISS-1'}};}
const env=()=>({EFFORT_ALARM_PAUSED:'false',EFFORT_ALARM_JUDGE_PAUSED:'false'});
function judge(name='confident_no',options={}){return createJudge({simulated:true,transport:async()=>structuredClone(templates[name]),...options});}
async function run(events=[event()],options={}){const {handleEvent}=require('../lib/engine'),{createMock}=require('../lib/adapters');return handleEvent(events.at(-1),{history:snapshot(events),accounts,now:'2026-12-07T10:05:00Z',judge:judge(),env:env(),store:createMock(),...options});}
module.exports={accounts,templates,event,snapshot,env,judge,run};
