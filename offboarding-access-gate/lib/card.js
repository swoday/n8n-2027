'use strict';
const rules=require('../config/rules.json'),sentence=rules['OAG-v1/READY'].sentence;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(decision,originalText){let original;try{original=typeof originalText==='string'?originalText:JSON.stringify(originalText);}catch{original='Unreadable request; person review required.';}return '<article><h1>'+escape(decision.status)+'</h1><p>'+escape((decision.status==='READY_CLOSE_TICKET'?'':'READY would mean: ')+sentence)+'</p><p>Read and report only. Blank means null, empty or whitespace after NFKC and removal of U+180E, U+200B–U+200D, U+2060, U+FEFF.</p><p>'+decision.reasons.map(reason=>escape(reason+': '+rules['OAG-v1/'+reason].sentence)).join('</p><p>')+'</p><pre>'+escape(original)+'</pre></article>';}
module.exports={render,escape};
