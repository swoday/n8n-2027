'use strict';
const audit=require('./audit');
function createMock({records=[],head=audit.genesis,initialDecisions=[],failAppend=false}={}){
 if(!audit.verify(records,head))throw Error('audit_integrity');
 let chain=structuredClone(records),anchor=head;const decisions=new Map();
 for(const d of initialDecisions){if(typeof d.decisionHash!=='string')throw Error('decision_integrity');decisions.set(d.decisionHash,structuredClone(d));}
 return {
  async persist(decision,record){
   if(failAppend)throw Error('audit_persistence');
   if(!audit.verify(chain,anchor))throw Error('audit_integrity');
   if(decisions.has(decision.decisionHash)){
    const row=audit.append({...record,kind:'post_suppression',destination:'none',postHash:null,suppressedPostHash:record.postHash,postSuppression:'identical_decision'},anchor);
    chain.push(row);anchor=row.hash;return {duplicate:true,head:anchor};
   }
   const row=audit.append(record,anchor);
   const candidate=structuredClone(decision);
   chain.push(row);anchor=row.hash;decisions.set(decision.decisionHash,candidate);
   return {head:anchor};
  },
  async appendCorrection(record){if(failAppend)throw Error('audit_persistence');const row=audit.append(record,anchor);chain.push(row);anchor=row.hash;return row;},
  getDecision:digest=>structuredClone(decisions.get(digest)),
  snapshot:()=>({records:structuredClone(chain),head:anchor})
 };
}
module.exports={createMock};
