'use strict';
const {paused}=require('./jev');
function card(decision,env){
 if(paused(env)||decision.reasons.includes('KILL_SWITCH'))return null;
 return {ref:decision.ref,mock:true,title:decision.status==='READY_FOR_SIGN_OFF'?'ready for sign-off':'Document Control review',status:decision.status,reasons:decision.reasons,chase_flag:decision.chase_flag,text:'A person must review the evidence and approve any next action.'};
}
module.exports={card};
