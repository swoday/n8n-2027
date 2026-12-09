'use strict';
// Trusted synthetic adapter boundary. Runtime inputs contain no expected verdicts.
const fs=require('node:fs'),path=require('node:path');
const {dispatch,verdict}=require('../lib/engine'),{Repository}=require('../lib/repository'),S=require('../lib/schema'),R=require('../lib/register');
const root=path.resolve(__dirname,'..');
const read=relative=>JSON.parse(fs.readFileSync(path.join(root,relative),'utf8'));
function loadData(){return {register:read('fixtures/register.json'),questions:read('config/questions.json'),policy:read('config/policy.json')};}
function allowedFile(file){const absolute=fs.realpathSync(path.resolve(file));const segments=absolute.split(path.sep);if(segments.includes('answer-key')||segments.includes('holdout-runs')||segments.includes('probes'))throw Error('Restricted runtime input');return absolute;}
async function runCase(runtimeCase,{data=loadData()}={}){
 const c=S.plain(runtimeCase)&&S.own(runtimeCase,'case')?runtimeCase.case:runtimeCase;
 if(!S.plain(c)||!S.plain(c.inputEnvelope)||!Array.isArray(c.orderedEvents))return verdict(c?.ref,'held',['UNPARSEABLE_ANSWER']);
 try{
  const repo=new Repository();
  const ctx={repo,...data,env:{CHANGE_DAY_ENABLED:'true'},judge:async(_request,event)=>event.mockJudgeReceipt,
   // An explicit synthetic authentication adapter, never used by live connectors.
   authenticatePerson:async event=>{if(event.authenticated!==true||event.actorType!=='person')return null;const ref=R.identity(event.actorRef,data.register.identities);return ref?{ref,role:data.register.identities[ref].role}:null;}};
  return await dispatch({...c.inputEnvelope,ref:c.ref,events:c.orderedEvents,initialState:c.initialState},ctx);
 }catch{return verdict(c.ref,'held',['UNPARSEABLE_ANSWER']);}
}
module.exports={runCase,loadData,allowedFile};
