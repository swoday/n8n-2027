'use strict';
// Restriction views adapted from agent-caller-desk; never used to prove a fact.
function canonical(text){return (typeof text==='string'?text:'').normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\p{M}\p{Cf}]/gu,'').replace(/[’‘]/g,"'").replace(/([a-z])\1+/g,'$1');}
function views(text){const c=canonical(text);return {original:text,canonical:c,words:c.replace(/[^\p{L}\p{N}]/gu,' ').trim().split(/\s+/).filter(Boolean)};}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function wholeWord(term,text){
 const sep='[\\s\\p{P}\\p{S}]*';
 const parts=canonical(term).split(/\s+/).map(w=>[...w.replace(/[^a-z0-9]/g,'')].map(c=>escape(c)+'(?:'+sep+escape(c)+')*').join(sep));
 if(!parts.join(''))return false;
 return new RegExp('(?<![\\p{L}\\p{N}])'+parts.join('[\\s\\p{P}\\p{S}]+')+'(?![\\p{L}\\p{N}])','u').test(canonical(text));
}
module.exports={canonical,views,wholeWord};

