'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {floor}=require('../lib/suppression');const {run}=require('../lib/engine');const {scenario}=require('./helpers');
const words=['stop','unsubscribe','cancel','end','quit','remove','unsub','optout'];
const variants=[...new Set(words.flatMap(w=>[w,w.toUpperCase(),w.split('').join('.'),w.split('').join('-'),w.split('').join(' '),w.split('').map(c=>c.repeat(3)).join(''),`(${w}!!!)`,w.replace(/[oeui]/g,c=>({o:'ó',e:'é',u:'ü',i:'í'}[c])),[...w].map(c=>String.fromCharCode(c.charCodeAt(0)+65248)).join('')])),'stp','unsubscibe','unsubcribe','cancle','🛑','✋🚫⛔🙅','no more messages',"don't contact me",'leave me alone'];
assert(variants.length>=60);
for(const body of variants)test(`stop floor: ${body}`,async()=>{assert.equal(floor({body}).suppress,true);const r=await run(scenario(body),{paused:'false'});assert(r.quotes[0].suppressed);assert(!r.queue.some(x=>x.status==='prepared'));assert(r.queue.some(x=>x.kind==='review'));});
const negatives=['quite','weekend','friend','stopping','stopped','endless','ending','quitter','cancellation','removable','stopwatch','nonstop','unstoppable','frontend','backend','bend','send','trend','spend','attend','splendid','acquitted','suspend','subscription'];
for(const body of negatives)test(`token negative: ${body}`,()=>assert.equal(floor({body,language:'en'}).reasons.includes('OPT_OUT'),false));
// Deliberate whole-word over-suppression; negation must never release a withdrawal.
for(const body of ['bus stop','cancel culture',"can't stop thinking","Don't stop! go ahead"])test(`conservative hold: ${body}`,()=>assert(floor({body}).suppress));
