'use strict';
const N=require('./normalise');
const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(d){const t=d.totals;return '<p>'+escape(d.status)+'</p><p>Debit: '+escape(t&&Number.isSafeInteger(t.debit)?t.debit:'unavailable')+'; credit: '+escape(t&&Number.isSafeInteger(t.credit)?t.credit:'unavailable')+'; date: '+escape(N.date(d.posting_date)||'unavailable')+'; version: '+escape(N.positive(d.version)?d.version:'unavailable')+'</p><p>Reasons: '+escape(Array.isArray(d.reasons)?d.reasons.join(', '):'OUTPUT_INVALID')+'</p><p>Text held: '+(Array.isArray(d.reasons)&&d.reasons.includes('FREE_TEXT_PRESENT')?'yes':'no')+'</p><p>ATTACHED checks reference syntax only; it does not prove the document is genuine or supports the amount</p><p>READY means every pinned check passed on the data supplied; the controller decides. Nothing was posted. A person must check the journal.</p>';}
module.exports={render,escape};
