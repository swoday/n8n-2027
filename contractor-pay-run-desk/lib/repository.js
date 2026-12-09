'use strict';
// Storage contract only. The Node 24 reference driver is outside the embedded library.
class Repository{
 constructor(driver){if(!driver||driver.transactional!==true||typeof driver.transaction!=='function')throw Error('TRANSACTIONAL_REPOSITORY_REQUIRED');this.driver=driver;}
 transaction(fn){return this.driver.transaction(fn);}
 load(ref){return this.driver.load(ref);}
 close(){return this.driver.close();}
}
function initial(runRef){return {runRef,version:0,state:'OPEN',reasons:[],flags:[],sheets:{},contracts:{},participants:[],contractRateMismatch:false,quotes:[],rateStatus:'ok',documents:[],locks:0,preparerRef:null,snapshotHash:null,approvalToken:null,approvalSnapshot:null,approvedLock:null,approvalCount:0,approverRef:null,bindings:[],draftCount:0,slackCards:[],drafts:[],audit:[],amendments:{}};}
module.exports={Repository,initial};
