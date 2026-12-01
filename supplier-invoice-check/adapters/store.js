'use strict';
function createStore(suppliers,history){
 const supplierRows=structuredClone(suppliers.suppliers||suppliers);const historyRows=structuredClone(history.bills||history);const rows=[];let tail=Promise.resolve();
 return {rows,
  async transaction(fn){const previous=tail;let release;tail=new Promise(r=>{release=r;});await previous;try{return await fn();}finally{release();}},
  async read(clientId){return {suppliers:supplierRows.filter(s=>s.clientId===clientId),history:historyRows.filter(b=>b.clientId===clientId)};},
  async commit(row,supplierId,dedupeKey){rows.push(structuredClone(row));if(supplierId&&dedupeKey)historyRows.push({clientId:row.fields.client,supplierId,invoiceRef:dedupeKey});}
 };
}
module.exports={createStore};
