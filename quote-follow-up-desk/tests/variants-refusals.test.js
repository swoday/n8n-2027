'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {floor}=require('../lib/suppression');const {run}=require('../lib/engine');
const {MemoryRepository}=require('../lib/adapters');const {scenario,quote}=require('./helpers');
const phrases=['no more',...['texts','messages','calls','emails','contact','mail','chasers'].map(c=>`No more ${c}`),...['message','text','call','contact','ring','email'].flatMap(c=>[`Don't ${c} me`,`Do not ${c} me`]),'Leave me alone','Not interested, thanks','NOT INTERESTED — THANK YOU','nOoO mOoOre texts','D.O. N.O.T. T.E.X.T. M.E.'];
for(const phrase of phrases)test(`short refusal has an opt-out reason: ${phrase}`,()=>{assert(floor(phrase).reasons.includes('OPT_OUT'));});
for(const symbol of ['❌','❎','✖','✘','👎','🔇','🔕','📵','🚫','⛔','🙅','🛑','✋','🖐','🤚','🚷','×','⊗','⊘','⊖','¬','⛌','⛝','✕','✗','☓','🗙','🗴','🗶','╳'])for(const channel of ['sms','whatsapp'])test(`symbol refusal persists on ${channel}: ${symbol}`,async()=>{
 const repository=new MemoryRepository();const s=scenario(`${symbol}\uFE0F Nooo, thanks. Is the price £1,500?`);s.inbound[0].channel=channel;s.inbound[0].from=quote.phone;s.quotes.push({...quote,quoteRef:'Q-1043'});
 const r=await run(s,{paused:'false',repository});assert(r.quotes.every(q=>q.halted&&q.suppressed));assert(r.quotes.every(q=>q.reasons.includes('OPT_OUT')));assert(!r.queue.some(row=>row.status==='prepared'));
 const saved=await repository.load();assert(saved.suppressions.some(row=>row.contactRef===quote.contactRef));assert(saved.halts.some(row=>row.contactRef===quote.contactRef));
 const next=scenario();next.quotes.push({...quote,quoteRef:'Q-1043'});const again=await run(next,{paused:'false',repository});assert(again.quotes.every(q=>q.halted&&q.suppressed));assert(!again.queue.some(row=>row.status==='prepared'));
});
for(const symbol of ['❌','✖','👎','🔇','🔕'])for(const suffix of ['', '\uFE0E','\uFE0F'])test(`strong refusal symbol alone ${symbol}${suffix}`,()=>assert(floor(symbol+suffix).reasons.includes('OPT_OUT')));
for(const channel of ['email','sms','whatsapp','facebook','web_form','staff_note'])for(const question of ['When can you start?','What is the total?'])test(`normalised STOP with ${question} on ${channel}`,async()=>{
 const repository=new MemoryRepository();const s=scenario(`S.T.O.O.P! ${question}`);s.inbound[0].channel=channel;const r=await run(s,{paused:'false',repository});assert(r.quotes[0].halted&&r.quotes[0].suppressed);assert(!r.queue.some(row=>row.status==='prepared'));assert((await repository.load()).suppressions.length>0);
});
