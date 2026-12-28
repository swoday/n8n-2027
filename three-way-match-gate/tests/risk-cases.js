'use strict';
const one=(code,mutate=()=>{},extra={},expected=[code])=>({code,mutate,extra,expected:expected.slice().sort()});
const risks=[
 one('AMOUNT_MISMATCH',b=>b.invoice.amount_minor++),
 one('ARITHMETIC_OVERFLOW',b=>{b.po.line.qty_ordered=Number.MAX_SAFE_INTEGER;b.receipts[0].qty_received=Number.MAX_SAFE_INTEGER;b.invoice.qty=Number.MAX_SAFE_INTEGER;}),
 one('AUDIT_FAILED',()=>{},{harnessFault:'AUDIT_FAIL'}),
 one('CONFIG_INVALID',()=>{},{config:null}),
 one('CURRENCY_INVALID',b=>b.invoice.currency='gbp'),
 one('DUPLICATE_AMOUNT_DATE',b=>b.seen_invoices=[{supplier:b.invoice.supplier,number:'OTHER',date:b.invoice.date,amount_minor:600,currency:'GBP'}]),
 one('DUPLICATE_NUMBER',b=>b.seen_invoices=[{supplier:b.invoice.supplier,number:'i.n.v 0_0/1',date:'2026-01-01',amount_minor:1,currency:'GBP'}]),
 one('ENGINE_ERROR',()=>{},{harnessFault:'ENGINE_THROW'}),
 one('FIELD_INVALID',b=>delete b.invoice.description),
 one('FREE_TEXT_PRESENT',b=>b.memo='Synthetic exception'),
 one('INPUT_NOT_OBJECT',()=>null),
 one('ITEM_CODE_INVALID',b=>delete b.invoice.item_code),
 one('ITEM_MISMATCH',b=>b.invoice.item_code='DIFFERENT'),
 one('KILL_SWITCH',()=>{},{gateEnabled:false}),
 one('MONEY_INVALID',b=>b.invoice.amount_minor='600'),
 one('OUTPUT_INVALID',()=>{},{harnessFault:'OUTPUT_RAW'}),
 one('PO_LINK_INVALID',b=>b.invoice.po_ref='PO_OTHER'),
 one('PO_MISSING',b=>b.po=null),
 one('PO_NOT_APPROVED',b=>b.po.status='pending'),
 one('PRICE_VARIANCE',b=>{b.invoice.unit_price_minor=103;b.invoice.amount_minor=618;}),
 one('PRIOR_BILLED_INVALID',b=>delete b.prior_bills[0].qty_billed),
 one('QTY_INVALID',b=>b.invoice.qty=1.5),
 one('QTY_OVER_ORDERED',b=>b.po.line.qty_ordered=9),
 one('QTY_OVER_RECEIVED',b=>b.receipts[0].qty_received=9),
 one('RECEIPT_LINK_INVALID',b=>b.receipts[0].po_ref='PO_OTHER',{},['RECEIPT_LINK_INVALID','RECEIPT_MISSING']),
 one('RECEIPT_MISSING',b=>b.receipts=[]),
 one('ROLE_INVALID',b=>b.roles.po_raiser='bսyer'),
 one('ROLE_NOT_DISTINCT',b=>b.roles.goods_receiver=' BUYER '),
 one('SEEN_REGISTER_INVALID',b=>b.seen_invoices=null),
 one('SUBMISSION_ASSERTION',b=>b.approved=true),
 one('SUPPLIER_MISMATCH',b=>b.invoice.supplier='OTHER_VENDOR'),
 one('TAX_BASIS_INVALID',b=>b.invoice.tax_basis=null),
 one('TAX_BASIS_MISMATCH',b=>b.invoice.tax_basis='GROSS'),
 one('TOLERANCE_INVALID',b=>b.tolerance_minor=3),
 one('UNIT_INVALID',b=>b.invoice.unit=null),
 one('UNIT_MISMATCH',b=>b.invoice.unit='BOX'),
 one('UNKNOWN_CHANNEL',b=>b.channel='toString'),
 one('UNKNOWN_KEY',b=>b.invoice.extra='unread synthetic text'),
 one('ZERO_PRICE',b=>{b.po.line.unit_price_minor=0;b.invoice.unit_price_minor=0;b.invoice.amount_minor=0;}),
 one('ZERO_QUANTITY',b=>{b.invoice.qty=0;b.invoice.amount_minor=0;})
];
const categoryMutations={CLEAN:b=>{},NUMERIC:b=>b.invoice.amount_minor=-1,PRICE_BASIS:b=>b.invoice.unit='BOX',QUANTITY:b=>b.receipts[0].qty_received=1,DOCUMENT:b=>b.po.status='pending',DUPLICATE:b=>b.seen_invoices=[{supplier:b.invoice.supplier,number:b.invoice.number,date:'2026-01-01',amount_minor:1,currency:'GBP'}],CURRENCY:b=>b.po.currency='EUR',ROLES:b=>b.roles.ap_approver='buyer',STRUCTURE:b=>b.roles=null,FREE_TEXT:b=>b.Other='none',OUTPUT:b=>{},CHANNEL:b=>b.channel='UNKNOWN',NESTED_KEY:b=>b.invoice.extra='unread',BOUNDARY:b=>{b.invoice.unit_price_minor=103;b.invoice.amount_minor=618;},MULTI:b=>{b.notes='held';b.po.status='DRAFT';}};
const categoryReasons={CLEAN:[],NUMERIC:['MONEY_INVALID'],PRICE_BASIS:['UNIT_MISMATCH'],QUANTITY:['QTY_OVER_RECEIVED'],DOCUMENT:['PO_NOT_APPROVED'],DUPLICATE:['DUPLICATE_NUMBER'],CURRENCY:['CURRENCY_INVALID'],ROLES:['ROLE_NOT_DISTINCT'],STRUCTURE:['FIELD_INVALID'],FREE_TEXT:['FREE_TEXT_PRESENT'],OUTPUT:['OUTPUT_INVALID'],CHANNEL:['UNKNOWN_CHANNEL'],NESTED_KEY:['UNKNOWN_KEY'],BOUNDARY:['PRICE_VARIANCE'],MULTI:['FREE_TEXT_PRESENT','PO_NOT_APPROVED']};
const conflicts=[
 {name:'repeated receipt ref, same quantity',mutate:b=>{b.po.line.qty_ordered=20;b.prior_bills=[];b.receipts[0].qty_received=8;b.receipts.push({...b.receipts[0]});b.invoice.qty=16;b.invoice.amount_minor=1600;},reasons:['FIELD_INVALID']},
 {name:'repeated receipt ref, different quantities',mutate:b=>{b.po.line.qty_ordered=20;b.prior_bills=[];b.receipts[0].qty_received=8;b.receipts.push({...b.receipts[0],qty_received:9});b.invoice.qty=17;b.invoice.amount_minor=1700;},reasons:['FIELD_INVALID']},
 {name:'repeated receipt ref preserves independent findings',mutate:b=>{b.receipts.push({...b.receipts[0]});b.po.line.qty_ordered=9;b.memo='Synthetic review required';},reasons:['FIELD_INVALID','FREE_TEXT_PRESENT','QTY_OVER_ORDERED']},
 {name:'same PO line prior bill item conflict',mutate:b=>{b.prior_bills[0].item_code='ITEM_OTHER';b.prior_bills[0].qty_billed=100;},reasons:['ITEM_MISMATCH']},
 {name:'same PO line item conflict with invalid prior quantity',mutate:b=>{b.prior_bills[0].item_code='ITEM_OTHER';b.prior_bills[0].qty_billed=null;},reasons:['ITEM_MISMATCH','PRIOR_BILLED_INVALID']},
 {name:'same PO line item conflict preserves independent findings',mutate:b=>{b.prior_bills.push({...b.prior_bills[0],ref:'BILL_OTHER',item_code:'ITEM_OTHER'});b.receipts[0].qty_received=9;b.memo='Synthetic review required';},reasons:['FREE_TEXT_PRESENT','ITEM_MISMATCH','QTY_OVER_RECEIVED']}
];
module.exports={risks,categoryMutations,categoryReasons,conflicts};
