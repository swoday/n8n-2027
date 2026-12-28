'use strict';
const N=require('./normalise');
const defaults=Object.freeze({schema_version:1,base_currency:'GBP',tolerance_minor:2,audit_retention_rows:200});
function configValid(c){return N.object(c)&&Object.keys(c).sort().join(',')==='audit_retention_rows,base_currency,schema_version,tolerance_minor'&&Object.keys(defaults).every(k=>N.own(c,k)&&c[k]===defaults[k]);}
function evaluate(input,config,validity){const v=validity,reasons=new Set(),add=r=>reasons.add(r),totals={ordered:null,received:null,prior:null,billed:null,amount:null};if(!v.object)return {reasons:[],totals};
 const cfg=configValid(config);if(!cfg)add('CONFIG_INVALID');if(v.tolerance_minor===null||cfg&&v.tolerance_minor!==config.tolerance_minor)add('TOLERANCE_INVALID');
 const po=v.po,line=po&&po.line,inv=v.invoice,receipts=v.receipts;
 const safe=(x)=>{if(!Number.isSafeInteger(x)){add('ARITHMETIC_OVERFLOW');return null;}return x;};
 const present=(...xs)=>xs.every(x=>x!==null&&x!==undefined);
 const docs=[po&&{supplier:po.supplier},...(receipts||[]),inv].filter(Boolean);
 for(const [key,reason]of [['supplier','SUPPLIER_MISMATCH'],['unit','UNIT_MISMATCH'],['tax_basis','TAX_BASIS_MISMATCH']]){const rows=key==='supplier'?docs:[line,...(receipts||[]),inv].filter(Boolean),values=rows.map(r=>N.get(r,key)).filter(x=>x!==null&&x!==undefined);if(new Set(values).size>1)add(reason);}
 if(line&&inv){if(present(line.unit_price_minor,inv.unit_price_minor)&&cfg&&v.tolerance_minor===config.tolerance_minor){const diff=safe(Math.abs(inv.unit_price_minor-line.unit_price_minor));if(diff!==null&&diff>v.tolerance_minor)add('PRICE_VARIANCE');}if(present(line.item_code,inv.item_code)&&line.item_code!==inv.item_code)add('ITEM_MISMATCH');}
 if(inv&&present(inv.qty,inv.unit_price_minor,inv.amount_minor)){totals.amount=safe(inv.qty*inv.unit_price_minor);if(totals.amount!==null&&totals.amount!==inv.amount_minor)add('AMOUNT_MISMATCH');}
 let invoiceLinked=!!(po&&line&&inv&&present(po.ref,line.ref,inv.po_ref,inv.po_line_ref));if(inv&&((po&&present(po.ref,inv.po_ref)&&po.ref!==inv.po_ref)||(line&&present(line.ref,inv.po_line_ref)&&line.ref!==inv.po_line_ref))){add('PO_LINK_INVALID');invoiceLinked=false;}if(line&&inv&&(!present(line.item_code,inv.item_code)||line.item_code!==inv.item_code))invoiceLinked=false;
 for(const r of receipts||[]){if(!r)continue;if((po&&present(po.ref,r.po_ref)&&po.ref!==r.po_ref)||(line&&present(line.ref,r.po_line_ref)&&line.ref!==r.po_line_ref))add('RECEIPT_LINK_INVALID');if(line&&present(line.item_code,r.item_code)&&line.item_code!==r.item_code)add('ITEM_MISMATCH');}
 const scope=!!(po&&line&&present(po.ref,line.ref,line.item_code));
 if(scope&&receipts){let sum=0,complete=true,absence=true,matched=0;const refs=new Set();for(const r of receipts){if(!r){complete=false;absence=false;continue;}if(!present(r.po_ref,r.po_line_ref,r.item_code)){complete=false;absence=false;continue;}const link=r.po_ref===po.ref&&r.po_line_ref===line.ref,item=r.item_code===line.item_code;if(!link)add('RECEIPT_LINK_INVALID');if(!item)add('ITEM_MISMATCH');if(!link||!item)continue;matched++;if(r.ref===null){complete=false;continue;}if(refs.has(r.ref)){add('FIELD_INVALID');complete=false;continue;}refs.add(r.ref);if(r.qty_received===null){complete=false;continue;}if(sum!==null)sum=safe(sum+r.qty_received);}
  if(absence&&matched===0)add('RECEIPT_MISSING');if(complete&&matched>0)totals.received=sum;}
 if(scope&&v.prior_bills){let sum=0,complete=true;for(const r of v.prior_bills){if(r&&present(r.po_ref,r.po_line_ref,r.item_code)&&r.po_ref===po.ref&&r.po_line_ref===line.ref&&r.item_code!==line.item_code)add('ITEM_MISMATCH');if(!r||Object.values(r).some(x=>x===null)){complete=false;continue;}if(r.po_ref===po.ref&&r.po_line_ref===line.ref&&r.item_code===line.item_code&&sum!==null)sum=safe(sum+r.qty_billed);}if(complete)totals.prior=sum;}
 if(line)totals.ordered=line.qty_ordered;
 if(invoiceLinked&&inv&&present(totals.prior,inv.qty)){totals.billed=safe(totals.prior+inv.qty);if(totals.billed!==null){if(totals.ordered!==null&&totals.billed>totals.ordered)add('QTY_OVER_ORDERED');if(totals.received!==null&&totals.billed>totals.received)add('QTY_OVER_RECEIVED');}}
 if(v.roles){const roles=Object.values(v.roles).filter(x=>x!==null);if(new Set(roles).size<roles.length)add('ROLE_NOT_DISTINCT');}
 if(inv&&v.seen_invoices)for(const row of v.seen_invoices){if(!row||!present(row.supplier,inv.supplier)||row.supplier!==inv.supplier)continue;if(present(row.number,inv.number)&&row.number===inv.number)add('DUPLICATE_NUMBER');if(present(row.amount_minor,inv.amount_minor,row.date,inv.date,row.currency,inv.currency)&&row.amount_minor===inv.amount_minor&&row.date===inv.date&&row.currency==='GBP'&&inv.currency==='GBP')add('DUPLICATE_AMOUNT_DATE');}
 return {reasons:[...reasons].sort(),totals};
}
module.exports={evaluate,configValid,defaults};
