'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,routeRules,routeReply,routeIntent}=require('../lib/route');
const {planActions,TEMPLATES}=require('../lib/actions');
const active={paused:false,envPaused:'false'};
const clear={harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}};
const positiveStops=[
  'Please stop sending these on weekdays','Stop sending them to this handset please',
  'Can you stop sending stuff to my inbox','Stop send me anything from today',
  'Stop sending me this please','Stop sending it, thanks very much',
  'Please stop sending any more','Stop sending anymore after today',
  'Stop texting anything to this account','Please stop messaging them',
  'Stop contacting me this evening','Stop with your notifications please',
  'Please stop with these messages','Stop with reminders from now on',
  'Stop it, I have had enough already','Stop now; this is unwanted',
  'Unsub please, cheers','Halt texts to this handset','Please halt all texts immediately',
  'Enough with your messages for today','Enough with the texts already, thanks',
  "I'd rather you didn't contact me in future","I would rather you did not message this account",
  'I am withdrawing from your reminder service today','I withdraw from the reminder service immediately',
];
for(const text of positiveStops)test('r6 code opt-out '+text,()=>{
  const d=routeRules(text,active);assert.equal(d.route,'STOP');assert.equal(d.suppress_reminders,true);
});
for(const text of [
  'Will stop at the chemist before coming in','We can stop for petrol en route',
  'Please stop worrying about whether I can attend','Waiting near a bus stop before my slot',
  "I can't stop smiling about the cut","Never stop texting me please, I love receiving the reminders",
  "Please don't stop sending these reminders",'I never want to stop with the messages',
  'There is no need to halt all texts','Enough with the haircut jokes, see you',
  'I withdrew cash before the reminder arrived','I am withdrawing from the race tomorrow',
  'That unsubtle colour is lovely','The machine is halting during tests',
])test('r6 opt-out boundary '+text,()=>assert.equal(inspect(text).stop,false));
for(const text of [
  'I feel sick tonight','I felt sick before getting home','I have been sick twice today',
  'Being sick kept me awake','Sick and throwing-up overnight','Sick after that hair service',
  'My scalp feels sickly and I am sick now','I have trouble breathing this evening',
  'Difficulty with my breathing has started','I am struggling to breathe at home',
  "I can't breathe since leaving","It is hard to breathe right now",'I am short of breath today',
  'My breathing is difficult tonight','Throat has closed again this evening',
  'My throat is very tight at the moment','There is swelling in my throat today',
  'My scalp keeps flaking this morning',"I can't feel my toes tonight",'Cannot feel my tongue today',
  'Headache ever since the facial yesterday','Migraine after the haircut this morning',
  'A headache started after the gel nails','Migraine since your treatment on Tuesday',
])test('r6 harm '+text,()=>{
  const d=routeRules(text,active);assert.equal(d.route,'HUMAN');assert.equal(d.urgent,true);
});
for(const text of [
  'Sick! Love that style, see you Friday','That look is sick, thanks a lot',
  'I feel sick with nerves before my driving test','Feeling really sick with nerves about tomorrow',
  'Breathing a deep sigh of relief about parking','I have been practising breathing exercises',
  'The breathing class was lovely','I enjoy breathing the fresh air',
  'I closed my eyes during the shampoo','My throat microphone is working',
  'A headache doing the crossword last week','Migraine awareness day is next month',
  "I can't feel my enthusiasm for paperwork",'The wall paint is flaking in the hallway',
])test('r6 harm boundary '+text,()=>assert.equal(routeRules(text,active).urgent,false));
for(const text of [
  'Stop sending them please; my throat feels tight',
  'Please stop with your texts; my scalp keeps flaking',
  'Halt all texts, I felt sick overnight',
])test('r6 offline combined opt-out and harm '+text,()=>{
  const d=routeRules(text,active);assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
  const p=planActions({replyId:'combined',appointment:{ref:'a'},replyText:text,decision:d,...active});
  assert.equal(p.staffItems[0].urgent,true);assert.deepEqual(p.drafts.map(x=>x.text),[TEMPLATES.stop,TEMPLATES.urgent]);
});
for(const c of [
  {route:'STOP',confidence:0.99},
  {route:'HUMAN',confidence:0.8,probabilities:{HUMAN:0.8,STOP:0.2}},
  {route:'CANCEL',confidence:0.99,probabilities:{CANCEL:0.7,STOP:0.3}},
])test('r6 intent opt-out alone requests review '+JSON.stringify(c),async()=>{
  const text='Never stop texting me please, I love receiving the reminders. Yes, see you';
  // Negation blocks the intent lane here, even if a caller offers a STOP choice.
  const natural=await routeReply(text,{...active,mode:'live',safety:async()=>clear,jev:async()=>assert.fail('blocked intent')});
  // FIX r8 STOP floor: the bare token "stop" suppresses even when negated (accepted over-suppression).
  assert.equal(natural.route,'HUMAN');assert.equal(natural.suppress_reminders,true);assert.equal(natural.stop_floor,true);
  // Exercise the intent veto on eligible text with that same provider response.
  const d=await routeReply('I love receiving the reminders, see you soon',{...active,mode:'live',safety:async()=>clear,jev:async()=>c,thresholds:{calibrated:true,threshold:0.9}});
  assert.equal(d.route,'HUMAN');assert.equal(d.possible_opt_out,true);assert.equal(d.suppress_reminders,true);
  const p=planActions({replyId:'intent-review',appointment:{ref:'a'},replyText:'I love receiving the reminders, see you soon',decision:d,...active});
  assert.equal(p.drafts.length,0);assert.equal(p.staffItems[0].reason,'possible_opt_out');assert.equal(p.stateChanges[0].opted_out,true);
  const direct=await routeIntent('another arrangement',{...active,mode:'live',jev:async()=>c});assert.equal(direct.route,'HUMAN');
});
test('r6 independent safety opt-out above STOP threshold still authorizes STOP',async()=>{
  let intents=0;
  const d=await routeReply('That is enough correspondence',{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'YES',confidence:0.8}}),jev:async()=>{intents++;return {route:'STOP',confidence:1};}});
  assert.equal(d.route,'STOP');assert.equal(d.suppress_reminders,true);assert.equal(intents,0);
});
