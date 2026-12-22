'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{run}=require('../lib/engine'),{clean,reassign,sync,deps,iso}=require('./helpers'),{sourceDigest}=require('../lib/audit');
test('twelve independently authored varied text-free clean tickets',async()=>{
 const tickets=[];
 for(let n=0;n<12;n++){const kind=['SEAT','API_KEY','OAUTH_GRANT','MCP_TOKEN','AGENT','AUTOMATION','SHARED_LOGIN'][n%7],channel=['HR_FORM','EMAIL','IT_TICKET','CSV_IMPORT'][n%4],v=clean(kind,channel);v.ref='useful-'+(n+1);v.worker_type=n%2?'CONTRACTOR':'EMPLOYEE';v.registry[0].source_system=['DIRECTORY','APPS','CREDENTIALS','AUTOMATIONS'][n%4];v.readbacks[0].source_system=v.registry[0].source_system;
  if(n%3===1)reassign(v);
  if(kind==='SHARED_LOGIN'||n===8){v.registry[0].shared_known=true;v.readbacks[0].rotation_status='ROTATED';v.readbacks[0].rotated_at=iso(-180000);}
  if(n===5||n===9){v.registry[0].admin_role=n===5?'SOLE_ADMIN':'BILLING_OWNER';v.readbacks[0].replacement_admin={employee_id:'person-b',activity:'ACTIVE',source_system:v.registry[0].source_system,read_at:iso(-1000)};}
  if(n===10){v.registry.push({...v.registry[0],item_ref:'item-extra',kind:'SEAT'});v.readbacks.push({...v.readbacks[0],item_ref:'item-extra'});}
  if(n===11){v.requested_at=iso(-86400001);v.readbacks[0].read_at=iso(-86400000);v.exports.forEach(e=>{e.exported_at=iso(0);});}
  sync(v);tickets.push(v);
 }
 let calls=0;const results=[];for(const input of tickets){const result=await run(input,deps({mode:'simulated',transport:async()=>{calls++;throw Error('text-free must not call');}}));results.push({ref:input.ref,status:result.status,reasons:result.reasons});assert.equal(result.status,'READY_CLOSE_TICKET');assert.equal(result.judge_state,'NOT_NEEDED');}
 assert.equal(calls,0);assert.equal(results.filter(r=>r.status==='READY_CLOSE_TICKET').length,12);
});
