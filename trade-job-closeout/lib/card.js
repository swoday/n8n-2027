'use strict';
const notice='Proposal only. A person decides and closes every job.';
const escapes=new Map([['&','&amp;'],['<','&lt;'],['>','&gt;'],['"','&quot;'],["'",'&#39;']]);
const escape=v=>String(v).replace(/[&<>"']/g,c=>escapes.get(c));
function render(result){return {title:escape('Job closeout proposal'),status:escape(result.status),summary:escape(result.reasons.length?'Nothing was closed. A person must check the missing or held checks.':'Every pinned check passed on the data supplied; a person decides. Nothing was closed. READY is not approval to close a job, invoice or release retention.'),reasons:result.reasons.map(escape),humanAction:escape(notice)};}
module.exports={render,escape,notice};
