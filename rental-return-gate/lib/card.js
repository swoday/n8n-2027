'use strict';
const N=require('./normalise'),messages=require('../config/reasons.json');
const notice='Proposal only. A person checks and releases every item. READY is not a safety inspection or approval to rehire.';
const escape=value=>String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function render(result){if(result.status!=='READY_FOR_STOCK_RELEASE_SIGNOFF')return null;return {batchId:result.batchId,targetRentalIds:result.targetRentalIds,assetIds:result.assetIds||[],releaserStaffId:result.releaserStaffId,humanSignoffRequired:true,statement:notice};}
function summary(result){const ids=(result.targetRentalIds||[]).filter(N.id).map(escape).join(', '),findings=result.status==='READY_FOR_STOCK_RELEASE_SIGNOFF'?escape(messages.statuses.READY_FOR_STOCK_RELEASE_SIGNOFF.message):(result.reasons||[]).filter(r=>N.own(messages.reasons,r)).map(r=>escape(messages.reasons[r].message)).join(' ');return '<p>'+escape(notice)+'</p><p>'+escape(result.status)+'</p><p>'+ids+'</p><p>'+findings+'</p><p>Nothing was released.</p>';}
module.exports={render,summary,escape,notice};
