'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {floor,hasNegation,refusalProximity}=require('../lib/suppression');
const {performance}=require('node:perf_hooks');
const {run}=require('../lib/engine');
const {MemoryRepository}=require('../lib/adapters');
const {scenario,quote}=require('./helpers');
const lexicon=require('../config/lexicon.json');

const noPreparedMessages=queue=>assert(!queue.some(row=>row.status==='prepared'&&['reply','chase'].includes(row.kind)));
async function savedRefusal(body,channel='email',subject='Re: Quote 1042'){
 const repository=new MemoryRepository();
 const second={...structuredClone(quote),quoteRef:'Q-1043',email:'second-quote@example.co.uk',phone:'07700 900143',altContacts:[]};
 const input=scenario(body);
 input.quotes.push(second);
 Object.assign(input.inbound[0],{channel,subject,from:channel==='email'?quote.email:quote.phone});
 assert(floor(input.inbound[0]).reasons.includes('OPT_OUT'),'The opt-out floor itself must match');
 let judgeCalls=0;
 const result=await run(input,{paused:'false',repository,judge:async()=>{judgeCalls++;return {suppress:false};}});
 assert.equal(result.ok,true);
 assert.equal(judgeCalls,0,'A judge cannot release a floor suppression');
 assert(result.quotes.every(q=>q.suppressed===true));
 assert(result.quotes.every(q=>q.halted===true));
 assert(result.quotes.every(q=>q.reasons.includes('OPT_OUT')));
 assert(result.quotes.every(q=>result.queue.some(row=>row.quoteRef===q.quoteRef&&row.kind==='review'&&row.status==='human')));
 noPreparedMessages(result.queue);
 assert.equal(result.draftGuards.length,0,'No reply or chase candidate is rendered');
 const saved=await repository.load();
 assert(saved.suppressions.some(row=>row.contactRef===quote.contactRef&&row.reasons.includes('OPT_OUT')),'Opt-out is saved by contact');
 assert(saved.halts.some(row=>row.contactRef===quote.contactRef));
 noPreparedMessages(saved.queue);
 // A fresh export includes a third quote never present during the refusal.
 const later=scenario(undefined,{quotes:[structuredClone(quote),second,{...second,quoteRef:'Q-1044'}]});
 const next=await run(later,{paused:'false',repository});
 assert.equal(next.ok,true);
 assert(next.quotes.every(q=>q.suppressed===true&&q.halted===true));
 noPreparedMessages(next.queue);
 noPreparedMessages((await repository.load()).queue);
 return result;
}

// Each requested phrase is embedded in independently checked wording.
const phrases=[
 'never contact','do not contact',"don't contact",'dont contact',
 'no further contact','no need to contact','do not want any more',
 "don't want any more",'dont want any more','not want any more',
 'do not send any more',"don't send any more",'dont send any more',
 'do not call',"don't call",'dont call','do not text',"don't text",
 'do not message',"don't message",'do not email',"don't email",
 'do not ring',"don't ring",'never message','never text','never call',
 'never email','no further messages','no further emails','no further calls'
];
for(const phrase of phrases)test(`C1 saves plain refusal phrase: ${phrase}`,async()=>{
 assert(lexicon.optOutPhrases.includes(phrase));
 await savedRefusal(`Regarding the quote: ${phrase}, please. Thank you.`);
});
for(const phrase of phrases.filter(p=>p.includes("don't")).map(p=>p.replace("don't",'don’t')))
 test(`C1 curly-apostrophe refusal: ${phrase}`,async()=>{
  assert(lexicon.optOutPhrases.includes(phrase));
  await savedRefusal(`Please ${phrase} us again about the kitchen.`,'whatsapp');
 });

for(const body of [
 'Never contact me again. What is the total price?',
 'I do not want any more messages, but when can you start?',
 'I do not want any more messages',
 'Please do not send any more messages',
 'No further contact please',
 'No need to contact us again',
 'Please do not call',
 'do not contact',
 'Please NeVeR CoNtAcT our office again. Is VAT included?',
 'Thanks for the quote; please do not text our phone again. What is the total?'
])test(`C1 refusal takes priority over any question: ${body}`,()=>savedRefusal(body));
for(const body of ['STOP2','stop9','Unsubscribe1','cancel123','quit8','end42','remove7','optout99','unsub5','stop 3'])
 test(`C1 stop word with digits on SMS: ${body}`,()=>savedRefusal(body,'sms'));
test('C1 WhatsApp refusal and start-date question',()=>savedRefusal('Please do not call the office again; when can you start?','whatsapp'));
test('C1 email subject refusal overrides a price question in the body',()=>savedRefusal('What is the total price?','email','Please do not email again'));

// These deliberately avoid the phrase list, exercising the wider class in both orders.
for(const body of [
 'Nothing from this phone again, please.',
 'Email the office? Never again, thanks.',
 'I cannot have the team contacting us again.',
 "Please do not keep chasing us about this quote.",
 "I don't need the team to follow-up again.",
 'We must not hear from the office again.',
 "We can't have any calls again.",
 'No texts to the office, please.',
 'Please ring the office? No thank you.',
 'No need for our office to contact anyone.',
 'NÉVÉR phóné us again.'
])test(`C1 proximity refusal persists: ${body}`,()=>savedRefusal(body));

const safeOverSuppressions=[
 'No need to call before Monday.',
 'The email has no price included.',
 'Can you call if the quote is not ready?',
 'I cannot email until Monday.',
 'No questions; please phone tomorrow.',
 'The quote is not ready; follow up tomorrow.',
 'I never ask for email details.'
];
for(const body of safeOverSuppressions)test(`C1 over-suppresses (safe): ${body}`,async()=>{
 assert(!floor(body).reasons.includes('NON_ENGLISH_OR_UNCERTAIN'),'Ordinary English must demonstrate the new opt-out rule');
 await savedRefusal(body);
});

// Existing token boundaries and ordinary questions stay unchanged.
for(const body of ['stopwatch','stopping','friend','weekend','Can you start on Monday?','What is the total price?'])
 test(`C1 preserves non-refusal: ${body}`,async()=>{
  assert.equal(floor(body).suppress,false);
  const repository=new MemoryRepository();
  const result=await run(scenario(body),{paused:'false',repository});
  assert.equal(result.ok,true);
  assert.equal(result.quotes[0].suppressed,false);
  assert.equal(result.quotes[0].halted,true);
  assert.equal((await repository.load()).suppressions.length,0);
  if(body.includes('?'))assert(result.queue.some(row=>row.kind==='reply'&&row.status==='prepared'),'Ordinary question still prepares a guarded reply');
 });
test('C1 date question retains the existing English uncertainty hold without an opt-out reason',async()=>{
 const body='Can you start on the 14th?';
 // The unchanged English screen treats "th" as uncertain; do not loosen it.
 assert.deepEqual(floor(body).reasons,['NON_ENGLISH_OR_UNCERTAIN']);
 const repository=new MemoryRepository();
 const result=await run(scenario(body),{paused:'false',repository});
 assert.equal(result.ok,true);
 assert(result.quotes[0].halted&&result.quotes[0].suppressed);
 assert(!result.quotes[0].reasons.includes('OPT_OUT'));
 assert((await repository.load()).suppressions.some(row=>row.contactRef===quote.contactRef));
 noPreparedMessages(result.queue);
});
for(const body of ['stopwatch2','stopping2','STOP2watch','Unsubscribe1more'])
 test(`C1 digit suffix retains trailing letter boundary: ${body}`,()=>assert(!floor(body).reasons.includes('OPT_OUT')));

test('C1 suppression blocks explicit candidate at the final preparation gate',async()=>{
 const repository=new MemoryRepository();
 const candidate={kind:'reply',text:'Example Decorating: the quoted total is £1,500. Reply STOP to opt out.',offeredSlots:[]};
 const result=await run(scenario('Never contact the office again. What is the price?',{candidate}),{paused:'false',repository});
 assert.equal(result.ok,true);
 assert(result.quotes[0].suppressed&&result.quotes[0].halted);
 assert((await repository.load()).suppressions.some(row=>row.contactRef===quote.contactRef&&row.reasons.includes('OPT_OUT')));
 noPreparedMessages(result.queue);
 assert(result.queue.some(row=>row.kind==='review'&&row.reasons.includes('SUPPRESSED')));
});

// Fresh wording, including questions that must never reopen automatic replies.
const newRefusals=[
 'I dont want you getting in touch with me again. What is the total price?',
 'Please do not get in touch with me again. When can you start?',
 'Please, no more of your team emailing me about this kitchen. What is the price?',
 'I do not want anyone messaging me about the hallway. When can you start?',
 'I never want to be contacted about this quote. What is the total price?',
 'We do not want to be called about the painting. When can you start?',
 'I do not want to be phoned about the room. What is the price?',
 'Please do not keep following up about our quote. When can you start?',
 'I dont want your office to get back in touch. What is the total price?',
 'You shouldnt have anyone contact our team. When can you start?',
 "You shouldn't have anyone contacting our team. What is the total price?",
 'You neednt email our office again. When can you start?',
 "You needn't keep emailing our office. What is the price?",
 'I wouldnt want another call from the team. When can you start?',
 "I wouldn't want anyone calling the office. What is the price?",
 'I wont have anyone phoning us about the quote. When can you start?',
 "I won't have your staff sending anything further. What is the total price?",
 'There shouldnt be any more sms to this phone. When can you start?',
 "There shouldn't be further whatsapp for the team. What is the total price?",
 'I neednt receive voicemail from your staff again. When can you start?',
 "I needn't be disturbed about the painting. What is the price?",
 'I wouldnt want the office writing to us again. When can you start?',
 "I wouldn't want to hear from your team again. What is the price?",
 'I wont accept further reminders about this quote. When can you start?',
 "I won't be wanting more letters from the office. What is the total price?",
 'I do not want any of your team to contact me again. When can you start?',
 'I do not want any of your team here today to contact me again. What is the price?',
 'Please never have anyone texting us about the room.',
 'Please never have your staff ringing the office again.',
 'No more chasers about the painting, please.',
 'We never want staff bothering the office about this job.',
 'Never reply to our office about this project again.',
 'I do not want mail from the decorating team again.',
 'Please never speak with our team about the kitchen.',
 'I never want anyone sending our staff another letter.',
 'We never want to be spoken to about this quote.',
 'Never write to our office about the hallway again.',
 'We do not want to be chased about this room.',
 'I do not want anyone hearing from the team again.',
 'We never want to be messaged about the kitchen.',
 'I do not want to be emailed about this quote.',
 'Please, no further phoned questions from the office.',
 'I do not want anyone who called us contacting our team.',
 'Never have the office getting back in touch about this job.',
 'Please do not have anyone who followed up contacting us again.'
];
for(const body of newRefusals)test(`C1 R1 invented refusal persists: ${body}`,()=>savedRefusal(body));

for(const body of ['STP2','cancle2','unsubscibe2','unsubcribe2','stopp2','STOP⓿','STOP➁','STOP𝟚','STOP²','2STOP','2STP','2cancle','2STOP2','⓿STOP➁'])
 test(`C1 R1 numeric-affix refusal persists with a question: ${body}`,()=>savedRefusal(`${body}. What is the total price?`,'sms'));
for(const body of ['2stopwatch','2stopping','2weekend','stopwatch⓿','⓿friend','2STOPwatch','2Unsubscribe1more','friend2','attend2','2splendid'])
 test(`C1 R1 numeric-affix boundaries preserve ordinary words: ${body}`,()=>assert(!floor(body).reasons.includes('OPT_OUT')));

// Isolate the proximity matcher so the uncertainty floor cannot mask missing forms.
const inflectedContactForms=[
 'contact','contacts','contacting','contacted','message','messages','messaging','messaged',
 'text','texts','texting','texted','email','emails','emailing','emailed',
 'call','calls','calling','called','ring','rings','ringing','rang','rung',
 'phone','phones','phoning','phoned','chase','chases','chasing','chased','chaser','chasers',
 'follow up','follows up','following up','followed up','follow-up','follow-ups',
 'hear from','hears from','hearing from','heard from',
 'get in touch','gets in touch','getting in touch','got in touch','gotten in touch',
 'get back in touch','gets back in touch','getting back in touch','got back in touch','gotten back in touch',
 'speak','speaks','speaking','spoke','spoken','write','writes','writing','wrote','written',
 'send','sends','sending','sent','reply','replies','replying','replied',
 'bother','bothers','bothering','bothered','disturb','disturbs','disturbing','disturbed',
 'sms','whatsapp','voicemail','voicemails','mail','mails','mailed','mailing','letter','letters','reminder','reminders'
];
test('C1 R1 every requested contact inflection matches independently of language screening',()=>{
 for(const form of inflectedContactForms){
  assert(refusalProximity(`Never again: ${form}.`),`negation first: ${form}`);
  assert(refusalProximity(`${form}? Never again.`),`contact first: ${form}`);
 }
});
test('C1 R1 eight intervening words match in both orders; nine remain a structural hold',()=>{
 const middle='one two three four five six seven eight';
 assert(refusalProximity(`not ${middle} contacted`));
 assert(refusalProximity(`following up ${middle} never`));
 assert(!refusalProximity(`not ${middle} nine contacted`));
 assert(!refusalProximity(`getting in touch ${middle} nine never`));
});
test('C1 R1 all structural negations use the shared normalisation',()=>{
 for(const word of ['no','not','never','nothing','dont',"don't",'do not','cannot',"can't",'cant','wont',"won't",'shouldnt',"shouldn't",'neednt',"needn't",'wouldnt',"wouldn't",'didnt',"didn't",'isnt',"isn't",'hasnt',"hasn't",'nor','without']){
  assert(hasNegation(`The quote: ${word}.`),word);
  assert(hasNegation({subject:word.toUpperCase().replaceAll("'",'’'),body:'What is the total price?'}),word);
 }
 assert(hasNegation('NÉVÉR'));
 assert(hasNegation('ｎｏｔ'));
 assert(hasNegation('nnnooo'));
 assert(!hasNegation('noteworthy nothingness normal cannotary'));
});

const withheldOrdinaryMessages=[
 'No questions; what is the total price?',
 'The quote is not ready. When can you start?',
 'I never ask about the total. What is the price?',
 'I dont have the quote ready; when can you start?',
 'I cannot start on Monday; what is the total price?',
 'We shouldnt start on Monday; what is the total price?',
 'I neednt ask about price; when can you start?',
 'I wouldnt start on Monday; what is the price?',
 'The quote is ready without VAT; what is the total price?',
 'No details about the quote are ready for our team today; email the office tomorrow. What is the total price?'
];
for(const body of withheldOrdinaryMessages)test(`C1 R1 over-suppresses (safe): ordinary reply withheld: ${body}`,async()=>{
 assert.equal(floor(body).suppress,false,'The structural guard must work independently of suppression');
 const repository=new MemoryRepository();
 const otherQuote={...structuredClone(quote),quoteRef:'Q-1043'};
 const result=await run(scenario(body,{quotes:[structuredClone(quote),otherQuote]}),{paused:'false',repository,judge:async()=>({suppress:false})});
 assert.equal(result.ok,true);
 assert(result.quotes.every(q=>q.halted&&!q.suppressed&&q.reasons.includes('NEGATION_REVIEW_REQUIRED')));
 assert(result.quotes.every(q=>result.queue.some(r=>r.quoteRef===q.quoteRef&&r.kind==='review'&&r.status==='human')));
 assert.equal(result.draftGuards.length,0,'No automatic reply template is rendered');
 noPreparedMessages(result.queue);
 const stored=await repository.load();
 assert(stored.halts.some(h=>h.contactRef===quote.contactRef&&h.reasons.includes('NEGATION_REVIEW_REQUIRED')));
 noPreparedMessages(stored.queue);
 // A persisted hold also blocks supplied candidates on newly exported quotes.
 const freshQuote={...otherQuote,quoteRef:'Q-1044'};
 const candidate={kind:'reply',text:'Example Decorating: the quoted total is £1,500. Reply STOP to opt out.',offeredSlots:[]};
 const next=await run(scenario(undefined,{quotes:[structuredClone(quote),otherQuote,freshQuote],candidate}),{paused:'false',repository});
 assert.equal(next.ok,true);
 assert(next.quotes.every(q=>q.halted&&!q.suppressed));
 noPreparedMessages(next.queue);
 noPreparedMessages((await repository.load()).queue);
 assert(next.queue.some(r=>r.kind==='review'&&r.reasons.includes('NEGATION_REVIEW_REQUIRED')));
});
test('C1 R1 apostrophised negation retains the existing uncertainty hold and structural guard',async()=>{
 const body="I don't have the quote ready; when can you start?";
 assert.deepEqual(floor(body).reasons,['NON_ENGLISH_OR_UNCERTAIN']);
 const repository=new MemoryRepository();
 const result=await run(scenario(body),{paused:'false',repository});
 assert.equal(result.ok,true);
 assert(result.quotes[0].suppressed&&result.quotes[0].halted);
 assert(result.quotes[0].reasons.includes('NEGATION_REVIEW_REQUIRED'));
 assert((await repository.load()).halts.some(h=>h.reasons.includes('NEGATION_REVIEW_REQUIRED')));
 noPreparedMessages(result.queue);
});
test('C1 R1 structural guard blocks an explicit candidate on the same inbound',async()=>{
 const candidate={kind:'reply',text:'Example Decorating: the quoted total is £1,500. Reply STOP to opt out.',offeredSlots:[]};
 const result=await run(scenario('No questions; what is the total price?',{candidate}),{paused:'false'});
 assert.equal(result.ok,true);
 assert(!result.quotes[0].suppressed&&result.quotes[0].halted);
 noPreparedMessages(result.queue);
 assert(result.queue.some(r=>r.reasons.includes('NEGATION_REVIEW_REQUIRED')));
});
test('C1 R1 structural guard checks the subject as well as the body',async()=>{
 const input=scenario('What is the total price?');
 input.inbound[0].subject='The quote is not ready';
 assert.equal(floor(input.inbound[0]).suppress,false);
 const result=await run(input,{paused:'false'});
 assert.equal(result.ok,true);
 assert(result.quotes[0].reasons.includes('NEGATION_REVIEW_REQUIRED'));
 noPreparedMessages(result.queue);
});
for(const body of [
 'We neednt have a phone question before Monday.',
 'There shouldnt be an email before the quote is ready.',
 'No questions about the quote today; please speak with the office tomorrow.',
 'The quote is not ready; please send the details tomorrow.',
 'The quote is ready without a reply from our office.',
 'NÓ questions; please PHÓNE tomorrow.'
])test(`C1 R1 over-suppresses (safe): expanded contact vocabulary: ${body}`,()=>savedRefusal(body));

test('C1 R1 proximity scan and warmed floor stay well under 50 ms on adversarial 8KB messages',t=>{
 const messages=[
  {body:'no '.repeat(1300)+'call '.repeat(800),expected:true},
  {body:'no '.repeat(1300)+'ready '.repeat(10)+'call '.repeat(800),expected:false},
  {body:'call '.repeat(800)+'ready '.repeat(10)+'no '.repeat(1300),expected:false}
 ];
 for(const {body,expected} of messages){
  assert(Buffer.byteLength(body)>=7900&&Buffer.byteLength(body)<=8192);
  for(let i=0;i<3;i++){assert.equal(refusalProximity(body),expected);floor(body);}
  const proximityTimes=[],floorTimes=[];
  for(let i=0;i<12;i++){
   let start=performance.now();assert.equal(refusalProximity(body),expected);proximityTimes.push(performance.now()-start);
   start=performance.now();floor(body);floorTimes.push(performance.now()-start);
  }
  const maxProximityMs=Math.max(...proximityTimes),maxFloorMs=Math.max(...floorTimes);
  t.diagnostic(JSON.stringify({bytes:Buffer.byteLength(body),expected,maxProximityMs,maxFloorMs}));
  assert(maxProximityMs<25,`proximity: ${maxProximityMs} ms`);
  assert(maxFloorMs<25,`warmed floor: ${maxFloorMs} ms`);
 }
});
