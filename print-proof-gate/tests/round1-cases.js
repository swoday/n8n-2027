'use strict';
const {clean,pin,event,release}=require('./helpers');
const {list}=require('../lib/channels');
const limit='This is not customer approval and not a preflight pass: bleed, colour, resolution and fonts were not checked.';
const cases=[];
const add=(name,mutate,reasons)=>cases.push({name,mutate,reasons:reasons.slice().sort()});
const self=(c,extra={})=>{const at=c.input.approvals[0].approvedAt;return event(c,{kind:'approval',recordId:' a1 ',status:'active',startedAt:at,createdTime:at,modifiedTime:at,...extra});};
add('voided self with later start and creation',c=>self(c,{status:'voided',startedAt:'2027-01-01T11:00:00Z',createdTime:'2027-01-01T11:00:00Z'}),['SUPERSEDED_OR_UNORDERED']);
for(const later of [false,true])add('second '+(later?'later':'tied')+' approval event',c=>{self(c);self(c,{eventId:'EV2',status:'voided',...(later?{startedAt:'2027-01-01T11:00:00Z',createdTime:'2027-01-01T11:00:00Z'}:{})});},['SUPERSEDED_OR_UNORDERED']);
for(const status of ['voided','cancelled','draft','completed','unknown'])add('self status '+status,c=>self(c,{status}),status==='unknown'?['FIELD_INVALID','SUPERSEDED_OR_UNORDERED']:['SUPERSEDED_OR_UNORDERED']);
for(const key of ['startedAt','createdTime','modifiedTime']){
 for(const value of [undefined,'unreadable'])add('self '+key+' '+String(value),c=>{const e=self(c);if(value===undefined)delete e[key];else e[key]=value;pin(c);},['SUPERSEDED_OR_UNORDERED',value===undefined?'TIME_MISSING':'TIME_INVALID']);
 for(const approvedAt of [undefined,'unreadable'])add('missing cutoff and event '+key+' '+String(approvedAt),c=>{event(c,{[key]:null});if(approvedAt===undefined)delete c.input.approvals[0].approvedAt;else c.input.approvals[0].approvedAt=approvedAt;},['SUPERSEDED_OR_UNORDERED','TIME_MISSING',...(approvedAt===undefined?[]:['TIME_INVALID'])]);
 add('active self with later '+key,c=>self(c,{[key]:'2027-01-01T11:00:00Z'}),['SUPERSEDED_OR_UNORDERED',...(key==='modifiedTime'?['CONFLICTING_HISTORY']:[])]);
}
add('two active tied self events',c=>{self(c);self(c,{eventId:'EV2'});},['SUPERSEDED_OR_UNORDERED']);
for(const feed of ['jobs','files','approvals','releases','staff','laterEventsManifest']){
 add('missing feed '+feed,c=>{delete c.input[feed];},['FEED_MISSING']);
 add('wrong type feed '+feed,c=>{c.input[feed]=feed==='laterEventsManifest'?[]:{};},['FEED_INVALID']);
}
add('missing input manifest and incomplete trusted pin',c=>{delete c.input.laterEventsManifest;delete c.runtime.expectedManifest.feeds.jobs;},['FEED_MISSING','MANIFEST_INCOMPLETE']);
add('two approvals and earlier release',c=>{c.input.approvals.push({...c.input.approvals[0],approvalId:'A2'});release(c);},['APPROVAL_COUNT','CONFLICTING_HISTORY']);
for(const value of [false,undefined,'true',null,1,[],{}])add('runtime gate '+JSON.stringify(value),c=>{if(value===undefined)delete c.runtime.gateEnabled;else c.runtime.gateEnabled=value;},['GATE_DISABLED']);
for(const value of [false,undefined,'true'])add('payload cannot enable '+String(value),c=>{if(value===undefined)delete c.runtime.gateEnabled;else c.runtime.gateEnabled=value;c.input.gateEnabled=true;},['GATE_DISABLED','SUBMITTED_DECISION']);
for(const feed of ['jobs','approvals'])for(const key of ['quantity','orderVersion'])for(const token of ['500.00000000000000001','5e2','1.0','1e0'])add('raw '+feed+'.'+key+' '+token,c=>{c.input[feed][0][key]='RAW_INTEGER';c.input=JSON.stringify(c.input).replace('"RAW_INTEGER"',token);},['INTEGER_INVALID']);
for(const feed of ['jobs','files','approvals','releases','staff','events'])for(const token of ['1.00000000000000001','1e0'])add('raw count '+feed+' '+token,c=>{c.input.laterEventsManifest.feeds[feed].count='RAW_INTEGER';c.input=JSON.stringify(c.input).replace('"RAW_INTEGER"',token);},['INTEGER_INVALID','MANIFEST_INCOMPLETE']);
add('raw integer preserves independent holds',c=>{c.input.jobs[0].quantity='RAW_INTEGER';c.input.approvals[0].decision='conditional';c.input=JSON.stringify(c.input).replace('"RAW_INTEGER"','5e2');},['DECISION_UNAPPROVED','INTEGER_INVALID']);
const controls=[
 {name:'single active tied self',mutate:c=>self(c)},
 {name:'single active earlier self times',mutate:c=>self(c,{startedAt:'2027-01-01T09:30:00Z',createdTime:'2027-01-01T09:30:00Z'})},
 {name:'other job journal',mutate:c=>{c.input.jobs.push({...c.input.jobs[0],jobId:'J2'});event(c,{jobId:'J2',recordId:'J2'});}},
 {name:'ignored name number tokens',mutate:c=>{c.input.files[0].name={quantity:1.5,count:5e2};c.input=JSON.stringify(c.input);}}
];
function eachCase(fn){for(const channel of list())for(const row of cases){const c=clean();c.input.channel=channel;row.mutate(c);fn(c,row.reasons,channel+' '+row.name);}}
function eachControl(fn){for(const channel of list())for(const row of controls){const c=clean();c.input.channel=channel;row.mutate(c);fn(c,[],channel+' '+row.name);}}
module.exports={cases,eachCase,eachControl,limit};
