'use strict';
const quote={quoteRef:'Q-1042',contactRef:'C1',contactName:'Example Customer',email:'customer@example.co.uk',phone:'07700 900142',altContacts:[{kind:'phone',value:'07700 900242'}],status:'open',amountPence:150000,vatIncluded:true,sentAt:'2026-12-07T09:00:00Z',expiresAt:null,stagesSent:[],halted:false};
const slot={slotRef:'s1',start:'2026-12-14T09:00:00Z',end:'2026-12-14T11:00:00Z',label:'Mon 14 Dec, 09:00-11:00'};
const scenario=(body,extra={})=>({quotes:[structuredClone(quote)],inbound:body===undefined?[]:[{channel:'email',from:quote.email,body,subject:'Re: Quote 1042'}],now:'2026-12-09T10:30:00Z',calendar:{freeSlots:[slot]},suppression:{suppressions:[],halts:[]},...extra});
module.exports={quote,slot,scenario};
