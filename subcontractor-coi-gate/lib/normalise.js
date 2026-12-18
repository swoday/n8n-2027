'use strict';
// Restriction matching only. Entity equality never uses these lossy views.
function canonical(text){return (typeof text==='string'?text:'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu,'').replace(/[’‘]/g,"'").replace(/([\p{L}])\1+/gu,'$1');}
function views(text){const c=canonical(text);return {canonical:c,words:c.replace(/[^\p{L}\p{N}]/gu,' ').trim().split(/\s+/).filter(Boolean)};}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function wholeWord(term,text){
 const sep='[\\s\\p{P}\\p{S}]*';
 const words=canonical(term).split(/\s+/).map(w=>[...w.replace(/[^a-z0-9]/g,'')].map(c=>escape(c)+'(?:'+sep+escape(c)+')*').join(sep));
 if(!words.join(''))return false;
 return new RegExp('(?<![\\p{L}\\p{N}])'+words.join('[\\s\\p{P}\\p{S}]+')+'(?![\\p{L}\\p{N}])','u').test(canonical(text));
}
module.exports={canonical,views,wholeWord};
