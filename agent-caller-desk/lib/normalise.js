'use strict';
// Adapted from the reference desks: these views only add restrictions.
function canonical(text) { return (typeof text === 'string' ? text : '').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '').replace(/[’‘]/g, "'").replace(/([a-z])\1+/g, '$1'); }
function views(text) { const c=canonical(text); return {canonical:c,words:c.replace(/[^\p{L}\p{N}']/gu,' ').replace(/\s+/g,' ').trim()}; }
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function matcher(term,flags='u') {
  const sep='[\\s\\p{P}\\p{S}]*';
  const parts=canonical(term).split(/\s+/).map(w=>[...w.replace(/[^a-z0-9]/g,'')].map(c=>escape(c)+'(?:'+sep+escape(c)+')*').join(sep));
  return new RegExp('(?<![\\p{L}\\p{N}])'+parts.join('[\\s\\p{P}\\p{S}]+')+'(?![\\p{L}\\p{N}])',flags);
}
function wholeWord(term,text){return matcher(term).test(canonical(text));
}
module.exports={canonical,views,matcher,wholeWord};
