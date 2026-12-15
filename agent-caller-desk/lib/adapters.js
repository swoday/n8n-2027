'use strict';
const {Store}=require('./ledger'),{hash}=require('./audit'),retention=require('../config/retention.json');
const mockStore=(seed,options)=>new Store(seed,options);
function persistMirror(state){return {ref:hash(state),mode:'mock-only',audit:state.audit.map(x=>({...x}))};}
function purge(state,now){state.audit=state.audit.filter(a=>Date.parse(a.at)>now-retention.auditTtlMs);for(const h of state.holds)if(h.status==='ACTIVE'&&now>=Date.parse(h.expiresAt))h.status='EXPIRED';for(const o of state.outbox)if(o.status==='PREPARED'&&!state.holds.some(h=>h.ref===o.holdRef&&h.status==='ACTIVE'))o.status='CANCELLED';}
module.exports={mockStore,persistMirror,purge};
