'use strict';
const N=require('./normalise'),S=require('./schema');
const notice='Proposal only. A person decides and applies every stock change.';
const escape=v=>String(v).replace(/[&<>"']/g,c=>new Map([['&','&amp;'],['<','&lt;'],['>','&gt;'],['"','&quot;'],["'",'&#39;']]).get(c));
function build(input,decision){const item=N.get(input,'item'),known=S.defaultConfig.catalogue.items.find(row=>S.itemKey(row)===S.itemKey(item));const safeItem=known?Object.fromEntries(S.itemFields.map(k=>[k,escape(known[k])])):null;
 const expected=N.integer(N.get(input,'expectedQty'))?input.expectedQty:null,counted=N.integer(N.get(input,'countedQty'))?input.countedQty:null;
 return {countId:N.id(N.get(input,'countId'))?escape(input.countId):null,item:safeItem,expectedQty:expected,countedQty:counted,proposedDelta:expected!==null&&counted!==null?counted-expected:null,unit:['EA','PACK'].includes(N.get(input,'unit'))?escape(input.unit):null,status:escape(decision.status),reasons:decision.reasons.map(escape),notice};}
module.exports={build,escape,notice};
