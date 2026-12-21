'use strict';
function canonical(t){return (typeof t==='string'?t:'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu,'').replace(/([\p{L}])\1+/gu,'$1');}
function views(t){const c=canonical(t);return {canonical:c,words:c.replace(/[^\p{L}\p{N}]/gu,' ').split(/\s+/).filter(Boolean)};}
function wholeWord(term,text){const sep='[\\s\\p{P}\\p{S}]*';const p=canonical(term).split(/\s+/).map(w=>[...w].map(c=>c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join(sep)).join('[\\s\\p{P}\\p{S}]+');return new RegExp('(?<![\\p{L}\\p{N}])'+p+'(?![\\p{L}\\p{N}])','u').test(canonical(text));}
module.exports={canonical,views,wholeWord};
