'use strict';
const desk=require('../config/desk.json'),lists=require('../config/checklists.json');
const tracking=t=>['pod_record','carrier_delivery_timestamp','matched_tracking_evidence'].includes(t);
const nonempty=x=>typeof x==='string'&&x.length>0;
function bound(p,v){return !!p&&nonempty(p.ref)&&p.status==='PRESENT_MATCHED'&&p.binding_status==='MATCH'&&nonempty(v.order_ref)&&nonempty(v.charge_ref)&&p.bound_order_ref===v.order_ref&&p.bound_charge_ref===v.charge_ref&&(!tracking(p.item_type)||(nonempty(v.carrier?.tracking_ref)&&p.bound_tracking_ref===v.carrier.tracking_ref));}
function date(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(s))return NaN;const n=Date.parse(s);const day=Number(s.slice(8,10)),month=Number(s.slice(5,7)),year=Number(s.slice(0,4));return day>new Date(Date.UTC(year,month,0)).getUTCDate()?NaN:n;}
function evaluate(e,{now,register,checklists=lists}={}){
 const v=e.value,r=[],add=x=>r.push(x),c=Object.hasOwn(checklists.reason_codes,v.reason_code)?checklists.reason_codes[v.reason_code]:undefined,charge=register?.charges&&Object.hasOwn(register.charges,v.charge_ref)?register.charges[v.charge_ref]:undefined;
 if(e.errors.length)add('SCHEMA_INVALID');if(!e.channelKnown)add('UNKNOWN_CHANNEL');if(!c)add('UNSUPPORTED_REASON');
 const due=date(v.due_by_utc),clock=typeof now==='number'?now:date(now);
 if(v.due_by_utc===null||v.due_by_utc===undefined||v.due_by_utc==='')add('DEADLINE_MISSING');else if(!Number.isFinite(due))add('DEADLINE_INVALID');else if(Number.isFinite(clock)){if(due<=clock)add('DEADLINE_EXPIRED');else if(due-clock<=desk.min_deadline_remaining_ms)add('DEADLINE_TOO_CLOSE');}else add('SCHEMA_INVALID');
 if(!Number.isSafeInteger(v.amount_minor)||v.amount_minor<0)add('SCHEMA_INVALID');else if(v.amount_minor<=desk.fee_threshold_minor)add('BELOW_FEE_THRESHOLD');
 if(!desk.supported_currencies.includes(v.currency))add('CURRENCY_UNSUPPORTED');
 if(register?.lookup_status!=='COMPLETE'||!charge)add('DUPLICATE_UNCLEAR');
 else {
  if(charge.duplicate_status==='DUPLICATE'||(Array.isArray(charge.dispute_refs)&&charge.dispute_refs.some(x=>x!==v.dispute_ref)))add('DUPLICATE_DISPUTE');
  else if(charge.duplicate_status!=='UNIQUE'||!Array.isArray(charge.dispute_refs)||!charge.dispute_refs.includes(v.dispute_ref))add('DUPLICATE_UNCLEAR');
  if(charge.order_ref!==v.order_ref||charge.charge_ref!==v.charge_ref||charge.tracking_ref!==v.carrier?.tracking_ref||charge.amount_minor!==v.amount_minor||charge.currency!==v.currency)add('PROOF_MISMATCH');
 }
 if(v.duplicate_status==='DUPLICATE')add('DUPLICATE_DISPUTE');else if(v.duplicate_status!=='UNIQUE')add('DUPLICATE_UNCLEAR');
 const entries=charge?.refund_ledger_entries;
 const ledgerOK=charge&&Number.isSafeInteger(v.refunded_minor)&&v.refunded_minor>=0&&charge.refund_ledger_minor===v.refunded_minor&&Array.isArray(entries)&&entries.every(x=>x.status==='SETTLED'&&Number.isSafeInteger(x.amount_minor)&&x.amount_minor>=0)&&entries.reduce((s,x)=>s+x.amount_minor,0)===v.refunded_minor;
 if(!ledgerOK)add('REFUND_UNCLEAR');
 else if(v.refund_status==='NONE'&&v.refunded_minor===0){}
 else if(v.refund_status==='FULL'&&v.refunded_minor===v.amount_minor&&v.refunded_minor>0)add('REFUND_FULL');
 else if(v.refund_status==='PARTIAL'&&v.refunded_minor>0&&v.refunded_minor<v.amount_minor)add('REFUND_PARTIAL');else add('REFUND_UNCLEAR');
 const gates={dispute_status:['NEEDS_RESPONSE','STATUS_NOT_APPROVED'],pod_status:['DELIVERED','POD_NOT_DELIVERED'],postcode_match:['MATCH','POSTCODE_MISMATCH'],proof_bound:['MATCH','PROOF_MISMATCH']};
 if(c?.required_gates.avs_result)gates.avs_result=['MATCH','AVS_NOT_MATCH'];if(c?.required_gates.cvv_result)gates.cvv_result=['MATCH','CVV_NOT_MATCH'];if(c?.required_gates.prior_order_verified)gates.prior_order_verified=['MATCH','PRIOR_ORDER_UNVERIFIED'];if(c?.required_gates.policy_acceptance)gates.policy_acceptance=['ACCEPTED','POLICY_NOT_ACCEPTED'];
 for(const [k,[clear,reason]]of Object.entries(gates))if(v[k]!==clear)add(reason);
 if(c?.required_gates.policy_acceptance&&(!nonempty(v.policy?.policy_version)||!Number.isFinite(date(v.policy?.accepted_at_utc))))add('POLICY_NOT_ACCEPTED');
 if(v.pod_status==='DELIVERED'&&(!Number.isFinite(date(v.carrier?.delivered_at_utc))||date(v.carrier?.delivered_at_utc)>clock))add('POD_NOT_DELIVERED');
 for(const type of c?.required_proof_items||checklists.common_required_proof_items){const items=Array.isArray(v.proof_items)?v.proof_items.filter(p=>p?.item_type===type):[];if(items.length===0||items.some(p=>p.status==='MISSING'))add('PROOF_MISSING');else if(items.length!==1||!bound(items[0],v))add('PROOF_MISMATCH');}
 const t=v.texts,b=desk.input_bounds,thread=t?.support_thread;
 const valid=t&&t.support_thread_complete===true&&Array.isArray(thread)&&thread.length>0&&thread.length<=b.max_support_messages&&thread.every(m=>m&&nonempty(m.author_ref)&&['customer','ops','carrier','system'].includes(m.author_role)&&nonempty(m.message_ref)&&typeof m.body==='string'&&m.body.length<=b.max_message_chars)&&typeof t.issuer_customer_message==='string'&&t.issuer_customer_message.length<=b.max_issuer_message_chars&&typeof t.delivery_notes==='string'&&t.delivery_notes.length<=b.max_delivery_notes_chars;
 const strings=require('./floor').strings(t);
 if(!valid||strings.reduce((s,x)=>s+x.length,0)>b.max_total_text_chars||strings.some(s=>/\b(?:\d[ -]?){13,19}\b/.test(s)))add('TEXT_UNCLEARED');
 return r;
}
module.exports={evaluate,bound,date};
