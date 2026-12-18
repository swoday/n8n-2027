'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),h=require('./helpers'),{registry}=require('../lib/channels'),{supported}=require('../lib/adapters');
const classes={
 clean:{mutate:()=>{},status:'READY_FOR_SIGN_OFF'},expired_secondary:{mutate:x=>x.lines[1].expiry_date=h.evidence('2026-01-01'),status:'HOLD_PAYMENT'},
 reversed:{mutate:x=>x.lines[1].issue_date=h.evidence('2028-01-01'),status:'HOLD_PAYMENT'},missing_line:{mutate:x=>x.lines.pop(),status:'HOLD_PAYMENT'},
 under_limit:{mutate:x=>x.lines[0].limits[0].amount=h.evidence(1),status:'HOLD_PAYMENT'},basis:{mutate:x=>x.lines[0].limits[0].basis=h.evidence('per_claim'),status:'HOLD_PAYMENT'},
 wrong_name:{mutate:x=>x.insured_name=h.evidence('Different Sub Ltd'),status:'REVIEW'},wrong_holder:{mutate:x=>x.certificate_holder=h.evidence('Different GC'),status:'REVIEW'},
 no_endorsement:{mutate:x=>x.endorsement_refs=[],status:'REVIEW_ENDORSEMENT'},floor:{mutate:x=>x.description=h.evidence('Work excluded'),status:'REVIEW_ENDORSEMENT'},
 active_hold:{mutate:x=>x.hold_flag=h.evidence(true),status:'HOLD_PAYMENT'},waiver:{mutate:x=>x.waiver_records=[],status:'REVIEW_ENDORSEMENT'},
 currency:{mutate:x=>x.lines[0].limits[0].currency=h.evidence('USD'),status:'REVIEW'},unreadable:{mutate:x=>x.notes=true,status:'REVIEW'},
 unknown_sub:{mutate:x=>x.sub_ref=h.evidence('unknown'),status:'REVIEW'},judge_off:{mutate:()=>{},status:'REVIEW',judge:()=>h.judge({mode:'off'})},
 red_flag:{mutate:()=>{},status:'REVIEW_ENDORSEMENT',judge:()=>h.judge({transport:async()=>h.response('coi',0.99)})},
 other_document:{mutate:()=>{},status:'REVIEW',judge:()=>h.judge({transport:async()=>h.response('endorsement')})},
 forged:{mutate:x=>x.untrusted_judge_receipt={doc_type:'coi',red_flag:'no',confidence:'confident',receipt_id:'fake',signature:'fake',issued_at:'2026-12-18'},status:'REVIEW'},
 renewal:{mutate:x=>x.lines[1].expiry_date=h.evidence('2027-01-01'),status:'READY_FOR_SIGN_OFF'},
 expired_unreadable:{mutate:x=>{x.lines[0].expiry_date=h.evidence('2026-01-01');x.lines[1].expiry_date={state:'unreadable',value:null,source_ref:null};},status:'HOLD_PAYMENT'},
 missing_expiry:{mutate:x=>x.lines[1].expiry_date={state:'absent',value:null,source_ref:null},status:'HOLD_PAYMENT'},
 missing_limit:{mutate:x=>x.lines[1].limits=[],status:'HOLD_PAYMENT'},
 missing_currency:{mutate:x=>x.lines[0].limits[0].currency={state:'unreadable',value:null,source_ref:null},status:'REVIEW'},
 missing_issue:{mutate:x=>x.issue_date={state:'unreadable',value:null,source_ref:null},status:'REVIEW'},
 missing_hold_evidence:{mutate:x=>x.hold_flag={state:'unreadable',value:null,source_ref:null},status:'REVIEW_ENDORSEMENT'},
 judge_low_confidence:{mutate:()=>{},status:'REVIEW',judge:()=>h.judge({transport:async()=>({...h.response(),document_probabilities:{coi:0.7,endorsement:0.1,tax_or_w9:0.1,other:0.1}})})}
};
for(const c of registry())for(const [name,cls]of Object.entries(classes))test('simulated registry matrix '+c.channel_key+' × '+name,async()=>{
 a.ok(supported.has(c.channel_key),'new channel needs explicit adapter coverage');const x=h.input();x.channel=c.channel_key;cls.mutate(x);
 const d=await h.run(x,cls.judge?{judge:cls.judge()}:{}),expected=!c.allow_ready_path&&name==='missing_line'?'REVIEW':c.allow_ready_path||cls.status==='HOLD_PAYMENT'?cls.status:'REVIEW';a.equal(d.status,expected);
 if(!c.allow_ready_path&&name==='missing_line'){a.ok(!d.reasons.includes('REQUIRED_LINE_MISSING'));a.deepEqual(d.line_results,[]);}
});
test('unregistered channel reaches same entry and review',async()=>{const x=h.input();x.channel='fax';const d=await h.run(x);a.equal(d.status,'REVIEW');a.ok(d.reasons.includes('UNKNOWN_CHANNEL'));});
