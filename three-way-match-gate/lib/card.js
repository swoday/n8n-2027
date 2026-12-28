'use strict';
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(d){return '<p>Reference: '+escape(d.ref)+'</p><p>'+escape(d.status)+'</p><p>Reasons: '+escape(Array.isArray(d.reasons)?d.reasons.join(', '):'OUTPUT_INVALID')+'</p><p>READY means every pinned check passed on the data supplied; AP decides. READY is not approval to pay. Nothing was approved or paid. A person must check every bill, including READY bills.</p><p>Line descriptions are not read, so a description mismatch or hidden term is not caught. Words inside invoice numbers, supplier names and references are not read either.</p>';}
module.exports={render,escape};
