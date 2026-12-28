'use strict';
const N=require('./normalise'),channels=require('./channels');
const shapes={envelope:{channel:0,po:'po',receipts:['receipt'],invoice:'invoice',prior_bills:['prior'],seen_invoices:['seen'],roles:'roles',tolerance_minor:0,notes:0,memo:0,Other:0},po:{ref:0,supplier:0,status:0,currency:0,line:'line'},line:{ref:0,item_code:0,description:0,qty_ordered:0,unit_price_minor:0,unit:0,tax_basis:0},receipt:{ref:0,po_ref:0,po_line_ref:0,item_code:0,supplier:0,currency:0,qty_received:0,unit:0,tax_basis:0,description:0},invoice:{number:0,date:0,supplier:0,currency:0,po_ref:0,po_line_ref:0,item_code:0,description:0,qty:0,unit_price_minor:0,amount_minor:0,unit:0,tax_basis:0},prior:{ref:0,po_ref:0,po_line_ref:0,item_code:0,qty_billed:0},seen:{supplier:0,number:0,date:0,amount_minor:0,currency:0},roles:{po_raiser:0,goods_receiver:0,invoice_logger:0,ap_approver:0}};
const reserved=new Set('status reasons approval approved paid pay result card audit'.split(' '));
function inspect(input){const reasons=new Set(),add=r=>reasons.add(r);if(!N.object(input))return {reasons:['INPUT_NOT_OBJECT'],validity:{object:false}};
 let visited=0;
 function scan(v,type,path,depth){if(depth>32||++visited>50000){add('UNKNOWN_KEY');return;}if(v===null||typeof v!=='object')return;
  if(Array.isArray(v)){for(const k of Object.keys(v)){if(!/^(0|[1-9]\d*)$/.test(k)){add(reserved.has(k)?'SUBMISSION_ASSERTION':'UNKNOWN_KEY');scan(v[k],null,path+'.'+k,depth+1);}else scan(v[k],Array.isArray(type)?type[0]:null,path+'.'+k,depth+1);}return;}
  const shape=typeof type==='string'&&N.own(shapes,type)?shapes[type]:null;
  for(const k of Object.keys(v)){const known=shape&&N.own(shape,k);if(reserved.has(k)&&!(path==='po'&&k==='status'&&type==='po'))add('SUBMISSION_ASSERTION');else if(!known)add('UNKNOWN_KEY');scan(v[k],known?shape[k]:null,path?path+'.'+k:k,depth+1);}
 }
 scan(input,'envelope','',0);
 function leaf(v,k,type,kind){const x=N.get(v,k);let valid=false,value=x,reason='FIELD_INVALID';
  if(k==='status'){valid=x==='APPROVED';reason='PO_NOT_APPROVED';}
  else if(k==='channel'){valid=channels.list().includes(x);reason='UNKNOWN_CHANNEL';}
  else if(k==='currency'){valid=x==='GBP';reason='CURRENCY_INVALID';}
  else if(k==='unit'){valid=x==='EACH'||x==='BOX';reason='UNIT_INVALID';}
  else if(k==='tax_basis'){valid=x==='NET'||x==='GROSS';reason='TAX_BASIS_INVALID';}
  else if(k==='tolerance_minor'){valid=N.integer(x);reason='TOLERANCE_INVALID';}
  else if(k==='item_code'){value=N.token(x);valid=value!==null;reason='ITEM_CODE_INVALID';}
  else if(k==='po_ref'||k==='po_line_ref'){value=N.token(x);valid=value!==null;reason=type==='receipt'?'RECEIPT_LINK_INVALID':type==='invoice'?'PO_LINK_INVALID':'FIELD_INVALID';}
  else if(k==='ref'){value=N.token(x);valid=value!==null;}
  else if(k==='supplier'){value=N.supplier(x);valid=value!==null;}
  else if(k==='number'){value=N.number(x);valid=value!==null;}
  else if(k==='date'){value=N.date(x);valid=value!==null;}
  else if(k==='description'){valid=typeof x==='string';value=valid?true:null;}
  else if(type==='roles'){value=N.role(x);valid=value!==null;reason='ROLE_INVALID';}
  else if(k==='notes'||k==='memo'||k==='Other'){valid=x===null||typeof x==='string';if(valid&&!N.blank(x))add('FREE_TEXT_PRESENT');value=valid?true:null;}
  else if(k==='qty_billed'){valid=N.integer(x);reason='PRIOR_BILLED_INVALID';}
  else if(k==='qty'||k==='qty_received'||k==='qty_ordered'){valid=N.integer(x);reason='QTY_INVALID';if(valid&&x===0)add('ZERO_QUANTITY');}
  else if(k==='unit_price_minor'||k==='amount_minor'){valid=N.integer(x);reason='MONEY_INVALID';if(valid&&k==='unit_price_minor'&&x===0)add('ZERO_PRICE');}
  if(!valid)add(reason);return valid?value:null;
 }
 function read(v,type,missing){if(!N.object(v)){add(missing);return null;}const out={};for(const k of Object.keys(shapes[type])){const next=shapes[type][k];if(Array.isArray(next)){const rows=N.get(v,k),reason=k==='receipts'?'RECEIPT_MISSING':k==='prior_bills'?'PRIOR_BILLED_INVALID':'SEEN_REGISTER_INVALID';if(!Array.isArray(rows)){add(reason);out[k]=null;}else{out[k]=[];for(let i=0;i<rows.length;i++)out[k].push(read(N.get(rows,String(i)),next[0],'FIELD_INVALID'));if(k==='receipts'&&rows.length===0)add('RECEIPT_MISSING');}}
   else if(next)out[k]=read(N.get(v,k),next,k==='po'?'PO_MISSING':'FIELD_INVALID');else out[k]=leaf(v,k,type,next);}
  return out;}
 const validity=read(input,'envelope','INPUT_NOT_OBJECT');validity.object=true;return {reasons:[...reasons].sort(),validity};
}
// Bounded JSON parser checks member names before native parsing can discard duplicates.
function parse(raw){if(typeof raw!=='string')throw Error('JSON text required');let i=0;function ws(){while(i<raw.length&&/[\t\n\r ]/.test(raw[i]))i++;}function str(){const start=i++;while(i<raw.length){if(raw[i]==='\\'){i+=2;continue;}if(raw[i++]==='"')return JSON.parse(raw.slice(start,i));}throw Error('string');}function value(d){if(d>32)throw Error('depth');ws();if(raw[i]==='{'){i++;ws();const keys=new Set();if(raw[i]==='}'){i++;return;}while(true){ws();if(raw[i]!=='"')throw Error('key');const k=str();if(keys.has(k))throw Error('duplicate key');keys.add(k);ws();if(raw[i++]!==':')throw Error('colon');value(d+1);ws();const c=raw[i++];if(c==='}')return;if(c!==',')throw Error('object');}}else if(raw[i]==='['){i++;ws();if(raw[i]===']'){i++;return;}while(true){value(d+1);ws();const c=raw[i++];if(c===']')return;if(c!==',')throw Error('array');}}else if(raw[i]==='"')str();else{const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(raw.slice(i));if(!m)throw Error('value');i+=m[0].length;}}value(0);ws();if(i!==raw.length)throw Error('trailing');return JSON.parse(raw);}
module.exports={inspect,parse};
