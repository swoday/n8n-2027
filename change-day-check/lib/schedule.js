'use strict';
const S=require('./schema');
function due(register,now,policy){
 if(!S.instant(now)||!Array.isArray(register))return [];
 const ms=Date.parse(now),cycle=(policy?.schedule?.cycleDays||7)*86400000;
 return register.filter(f=>!f.registerReviewOnly&&S.instant(f.startInstant)&&ms>=Date.parse(f.startInstant)&&(!f.retiredAt||ms-Date.parse(f.retiredAt)<=30*86400000)).map(f=>{
  const start=Date.parse(f.startInstant),follow=start+3600000;
  const dueAt=ms<follow?start:follow+Math.floor((ms-follow)/cycle)*cycle;
  return {factRef:f.ref,clientRef:f.clientRef,dueAt:new Date(dueAt).toISOString(),deadlineAt:new Date(dueAt+900000).toISOString(),nextDueAt:new Date(dueAt===start?follow:dueAt+cycle).toISOString()};
 });
}
function next(fact,now,policy){const row=due([fact],now,policy)[0];return row?.nextDueAt||fact.startInstant;}
function overdue(manifests,now){return manifests.filter(m=>S.instant(m.deadlineAt)&&Date.parse(now)>Date.parse(m.deadlineAt)&&m.completed!==true).map(m=>({...m,state:'pending_red',reasonCodes:['OVERDUE_MISSING_RUN'],stopFlag:true}));}
module.exports={due,next,overdue};
