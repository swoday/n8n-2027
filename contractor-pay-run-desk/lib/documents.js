'use strict';
const D=require('./decimal'),G=require('./guards'),{cross}=require('./rates');
function render(type,projection){if(projection.type!==type)throw Error('CROSS_DOCUMENT_LEAK');G.egress(type,projection);if(D.sumMinor(projection.lineMinorStrings).toString()!==projection.totalMinorString)throw Error('LINE_SUM_MISMATCH');return JSON.parse(JSON.stringify(projection));}
function project({timesheet:t,contract:c,placement:p,lines,quotes,policy,last4,version=1}){
 const units=currency=>policy.iso4217.minorUnits[currency],fx=cross(c.pay.rateCurrency,c.pay.payoutCurrency,quotes);
 const pay=lines.map(r=>D.quantize(D.mul(D.mul(r.quantityValue,D.parse(c.pay.rate)),fx),units(c.pay.payoutCurrency)).toString());
 const bill=lines.map(r=>D.quantize(D.mul(r.quantityValue,D.parse(c.bill.rate)),units(c.bill.currency)).toString());
 const descriptions=lines.map(r=>r.description);
 for(const a of t.adjustments||[])pay.push(D.quantize(D.mul(D.parse(a.amount),cross(a.currency,c.pay.payoutCurrency,quotes)),units(c.pay.payoutCurrency)).toString());
 const create=(type,prefix,currency,amounts,who,descs)=>render(type,{type,ref:`${prefix}-${p.placementRef}-${t.periodRef}`,version,currency,periodRef:t.periodRef,placementRef:p.placementRef,...who,lineMinorStrings:amounts,totalMinorString:D.sumMinor(amounts).toString(),descriptions:descs,cover:G.FALLBACK,...(type==='contractor_statement'?{last4}: {})});
 const docs=[create('contractor_statement','STM',c.pay.payoutCurrency,pay,{contractorRef:p.contractorRef},[...descriptions,...(t.adjustments||[]).map(a=>a.reasonCode)]),create('client_invoice','INV',c.bill.currency,bill,{clientRef:p.clientRef},descriptions)];
 for(const credit of t.creditNotes||[]){const amounts=credit.lines.map(l=>D.quantize(D.mul(D.parse(l.quantity),D.parse(l.rate)),units(c.bill.currency)).toString());docs.push(create('client_credit_note','CRN',c.bill.currency,amounts,{clientRef:p.clientRef},credit.lines.map(l=>l.description)));}
 if(new Set(docs.map(d=>d.ref+':'+d.version)).size!==docs.length)throw Error('SCHEMA_INVALID');
 return docs;
}
function slackCard(doc,client,clock){const date=new Date(clock);date.setUTCDate(date.getUTCDate()+30);return G.egress('slack_card',{client:client.displayName,amount:doc.totalMinorString,currency:doc.currency,dueDate:date.toISOString().slice(0,10)});}
module.exports={render,project,slackCard};
