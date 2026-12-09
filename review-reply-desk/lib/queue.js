'use strict';
exports.persist=(result,store,paused)=>{
 if(paused!=='false')return {...result,route:'held',reasons:[...new Set([...(result.reasons||[]),'PAUSED'])],draft:null,body:undefined,status:'paused'};
 const old=store.get(result.ref);if(old&&old.profileId!==result.profileId)throw Error('PROFILE_COLLISION');
 const row={...result,status:'pending_approval',requiresHuman:true};store.set(row.ref,row);return row;
};
