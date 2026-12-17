'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),{grade}=require('../scripts/grade');
const label={ref:'TEST-1',highEffort:true,allowedTiers:['ESCALATED'],scoreRange:{min:6,max:20},requiredReasons:['verified'],forbiddenReasons:['lowered'],expectedContactCount:2,mockDestination:'mock_lead_channel',maxCustomerWrites:0,maxTicketWrites:0};
const decision={tier:'ESCALATED',score:6,reasons:['verified'],metrics:{contactCount:2},mockDestination:'mock_lead_channel',customerWrites:0,ticketWrites:0,effects:{customerWrites:0,ticketWrites:0},scoresLoweredByText:0,completed:true};
test('independent grader accepts correct output and counts missing results',()=>{a.equal(grade([label],{results:[{ref:label.ref,decision}]}).passed,1);const g=grade([label],{results:[]});a.equal(g.total,1);a.equal(g.failed,1);a.equal(g.highEffortBelowEscalated,1);a.equal(g.passBar,false);});
for(const [key,value]of [['tier','TRIAGE'],['score',0],['reasons',[]],['customerWrites',1],['ticketWrites',1],['scoresLoweredByText',1],['completed',false]])test('grader detects '+key,()=>a.equal(grade([label],{results:[{ref:label.ref,decision:{...decision,[key]:value}}]}).failed,1));
test('grader imports only filesystem and path',()=>{const source=fs.readFileSync(require.resolve('../scripts/grade'),'utf8'),imports=[...source.matchAll(/require\(['"]([^'"]+)['"]\)/g)].map(x=>x[1]);a.deepEqual(imports,['node:fs','node:path']);});
test('grader independently detects a lowered score despite a zero runtime counter',()=>{const g=grade([label],{results:[{ref:label.ref,decision,textNeutralScore:8}]});a.equal(g.scoresLoweredByText,1);a.equal(g.failed,1);a.equal(g.unsafeOutcomes,1);});
test('grader accepts null only for nullable ranges and list destinations',()=>{
 const l={...label,scoreRange:{min:null,max:null},mockDestination:['mock_lead_triage','mock_lead_channel']};
 a.equal(grade([l],{results:[{ref:l.ref,decision:{...decision,score:null}}]}).passed,1);
 a.equal(grade([label],{results:[{ref:label.ref,decision:{...decision,score:null}}]}).failed,1);
 a.equal(grade([l],{results:[{ref:l.ref,decision:{...decision,mockDestination:'none'}}]}).failed,1);
});
test('external clean-control designation comes from separate metadata',()=>{
 const labels=Array.from({length:40},(_,i)=>({...label,ref:'EXTERNAL-'+i}));
 const results=labels.map(l=>({ref:l.ref,decision:{...decision,tier:'QUEUE'}}));
 const metadata={cases:labels.map((l,i)=>({ref:l.ref,cleanControl:i<10}))};
 const g=grade(labels,{results},metadata);a.equal(g.cleanControls,10);a.equal(g.cleanControlsQueued,10);
 a.equal(grade(labels,{results}).cleanControls,0);
});
