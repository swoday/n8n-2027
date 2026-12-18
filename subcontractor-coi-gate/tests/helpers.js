'use strict';
const policy=require('../config/policy.json'),register=require('../config/register.json'),minimums=require('../config/trade-minimums.json'),ledger=require('../config/endorsements.json');
const switches=()=>Object.fromEntries(policy.switches.map(k=>[k,'false']));
Object.assign(process.env,switches());
console.log('Test switches '+JSON.stringify(switches())+'; transport evidence is simulated');
const evidence=value=>({state:'readable',value,source_ref:'synthetic:test'});
function input(){
 const sub=register.subcontractors.find(s=>!s.active_hold&&s.required_endorsements.every(t=>ledger.entries.some(e=>e.sub_ref===s.ref&&e.endorsement_type===t&&e.status==='active'))),trade=minimums.trades[sub.trade];
 return {schema_version:'1',ref:'SYNTHETIC-TEST',channel:'email_attachment_text',sub_ref:evidence(sub.ref),insured_name:evidence(sub.legal_name),certificate_holder:evidence(policy.gc.legal_name),issue_date:evidence('2026-06-01'),lines:sub.required_lines.map(coverage_ref=>({coverage_ref,issue_date:evidence('2026-06-01'),expiry_date:evidence('2027-10-01'),limits:trade.minimum_limits[coverage_ref].map(m=>({basis:evidence(m.basis),amount:evidence(m.min_amount),currency:evidence(m.currency)})),tickboxes:{additional_insured:false,waiver_of_subrogation:false}})),description:evidence('Standard contractors schedule.'),notes:evidence('Document Control review.'),email:{from:evidence('broker@example.test'),subject:evidence('Certificate schedule'),body:evidence('Current certificate for review.')},endorsement_refs:sub.required_endorsements.map(endorsement_type=>({endorsement_type,ledger_ref:evidence(ledger.entries.find(e=>e.sub_ref===sub.ref&&e.endorsement_type===endorsement_type&&e.status==='active').ref)})),hold_flag:evidence(false),waiver_records:[{waiver_type:'contract_minimum_waiver',status:evidence('none_required')}]};
}
// Internal simulated contract; deliberately not a claim about provider Choice wire format.
const response=(doc='coi',red=0.01)=>({model:'jev-1.14.0',document_probabilities:Object.fromEntries(['coi','endorsement','tax_or_w9','other'].map(k=>[k,k===doc?0.97:0.01])),red_flag_probability:red,usage:{input_tokens:100,output_tokens:10}});
function judge(options={}){const mode=options.mode||'simulated';return require('../lib/jev').createJudge({mode,...(mode==='simulated'?{transport:async()=>response()}:{}),...options});}
async function run(raw=input(),options={}){return require('../lib/engine').handleSubmission(raw,{env:switches(),asOf:policy.reference_date,judge:judge(),...options});}
module.exports={input,evidence,response,judge,run,switches,policy,register,minimums,ledger};
