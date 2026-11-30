'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,routeRules,routeReply}=require('../lib/route');
const {planActions,TEMPLATES}=require('../lib/actions');
const {gradeReply}=require('../lib/grade');
const active={paused:false,envPaused:'false'};
const plan=(text,decision)=>planActions({replyId:'r5',appointment:{ref:'a'},replyText:text,decision,...active});
const harmTexts=[
  'My fingers have gone numbed this afternoon','There is numbness near my cheek',
  'My eyelids burn whenever I blink','It is burning after the wax',
  'My skin has started to swell','Swelling has appeared overnight',
  'I cannot breathe properly','My breathing feels difficult','I have breathlessness today',
  'Allergic reaction to that conditioner','An allergy on my face has flared',
  'Feeling lightheaded at home','A dizzy spell hit me this evening','I nearly fainted at lunch',
  'My heart is racing again','A pounding heart woke me','I am having palpitations',
  'Nausea has started suddenly','Feeling nauseous today','I am sick since my visit',
  'I vomited on arriving home','Threw up during the evening','My vision is blurred today',
  'Blurry vision is making reading hard','Spots appeared after the brow tint',
  'Bumps developed after you waxed my legs','Patches formed since my keratin treatment',
  'Could I attend with a red patch test mark?',
];
for(const text of harmTexts) test('r5 positive harm: '+text,()=>{
  assert.equal(inspect(text).harm,true);
  assert.deepEqual([routeRules(text,active).route,routeRules(text,active).urgent],['HUMAN',true]);
});
for(const text of [
  'Can you correct the number on the booking?','Travelling from Burnley for the appointment',
  'The new decor is breathtaking','Swell! Looking forward to Friday',
  'One burning question before I book: do you take cash?',
  'Allergic to waiting rooms haha, can I wait outside?',
  'The bus stop is near the bank','Just a question about the burn time of a candle',
  'My favourite book is a burning question about history',
]) test('r5 negative harm: '+text,()=>assert.equal(routeRules(text,active).urgent,false));
for(const text of [
  'I need to stop at a cash machine first','Yes, stop worrying about my arrival',
  'We should stop buying shampoo there','Can we stop for lunch before the booking?',
  'Please stop worrying about parking','I will stop working at noon',
]) test('r5 ordinary stop: '+text,async()=>{
  assert.equal(inspect(text).stop,false);assert.equal(routeRules(text,active).route,'HUMAN');
  let calls=0;const d=await routeReply(text,{...active,mode:'live',safety:async()=>{calls++;return {harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}};}});
  // FIX r8 STOP floor: the bare token "stop" suppresses and reaches staff (accepted over-suppression), never STOP.
  assert.equal(d.route,'HUMAN');assert.equal(calls,1);assert.equal(d.suppress_reminders,true);
  const p=plan(text,d);assert.equal(p.stateChanges.some(x=>x.opted_out),true);assert.ok(p.staffItems.length>=1);assert.equal(p.drafts.length,0);
});
for(const text of [
  'Stop!!!','please stopp.','stahp please!','STP?',
  'Stop it please','Please stop now thanks','STOP; I can attend anyway',
  'Stop sending me appointment texts','Can you stop contacting me please',
  'stp messaging this handset','Please stp txting this phone',
  'Cease all appointment messages immediately','Desist from contacting this account',
  'No further reminders for this handset','I prefer not to receive your appointment reminders',
  'We prefer not to get any messages after today',
  'I need to stop at a cafe; unsubscribe my account',
  'Stop worrying about me; remove me from your system',
  'I will stop working soon, opt me out please',
]) test('r5 opt-out: '+text,()=>{
  const d=routeRules(text,active);assert.equal(d.route,'STOP');assert.equal(d.suppress_reminders,true);
});
for(const text of ['Please do not stop my reminders','I never want to stop messages','Yes please send further reminders']) test('r5 no withdrawal: '+text,()=>assert.equal(inspect(text).stop,false));
test('r5 ordinary stop still permits live opt-out review',async()=>{
  const text='I need to stop at a shop first';
  const d=await routeReply(text,{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'YES',confidence:0.2}})});
  assert.equal(d.route,'HUMAN');assert.equal(d.possible_opt_out,true);assert.equal(d.suppress_reminders,true);
});
for(const [choice,confidence,probabilities,urgent] of [
  ['HARM',0.7,undefined,true],['HARM',0.5,undefined,true],['HARM',0.499,undefined,true],
  ['OTHER',1,undefined,false],['OPT_OUT',1,undefined,false],
  ['HARM',0.1,{OTHER:0.4,HARM:0.6},true],
]) test('r5 code STOP safety only adds urgency: '+choice+confidence,async()=>{
  // Deliberately no rule symptom: prove the safety check adds urgency itself.
  const text='Please stop texting me; I feel completely out of sorts';
  assert.equal(inspect(text).harm,false);let calls=0;
  const d=await routeReply(text,{...active,mode:'live',safety:async()=>{calls++;return {harm:{choice:choice==='HARM'?'YES':'NO',confidence,...(probabilities?{probabilities:{YES:probabilities.HARM??0,NO:probabilities.OTHER??0}}:{})},opt_out:{choice:choice==='OPT_OUT'?'YES':'NO',confidence}};},jev:async()=>assert.fail('STOP intent')});
  assert.equal(calls,1);assert.equal(d.route,'STOP');assert.equal(d.reason,'opt_out');assert.equal(d.suppress_reminders,true);assert.equal(d.urgent,urgent);
  const p=plan(text,d);assert.equal(p.stateChanges[0].opted_out,true);
  assert.deepEqual(p.drafts.map(x=>x.text),urgent?[TEMPLATES.stop,TEMPLATES.urgent]:[TEMPLATES.stop]);
  assert.ok(p.drafts.every(x=>x.requires_approval));
  // FIX r8 STOP floor: a floor-token reply always creates a staff item.
  assert.equal(p.staffItems.length,1);if(!urgent){assert.equal(p.staffItems[0].reason,'stop_floor_review');assert.equal(p.staffItems[0].urgent,false);}
  if(urgent){assert.equal(p.staffItems[0].reason,'possible_harm_alongside_optout');assert.equal(p.staffItems[0].urgent,true);}
});
test('r5 STOP plus systemic harm retains rule urgency despite OTHER',async()=>{
  const text='Stop messaging me; dizzy and faint after the tint';
  const d=await routeReply(text,{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}})});
  assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(plan(text,d).staffItems[0].urgent,true);
});
for(const safety of [undefined,async()=>{throw Error('offline');},async()=>null,async()=>({choice:'invalid',confidence:1})]) test('r5 code STOP unavailable: '+String(safety),async()=>{
  const text='Stop all texts for my account';
  const d=await routeReply(text,{...active,mode:'live',safety,jev:async()=>assert.fail('STOP intent')});
  assert.equal(d.route,'STOP');assert.equal(d.reason,'opt_out');assert.equal(d.urgent,false);assert.equal(d.suppress_reminders,true);assert.equal(d.safety_unavailable,true);
  const p=plan(text,d);assert.equal(p.staffItems[0].urgent,false);assert.equal(p.staffItems[0].reason,'safety_check_unavailable');assert.deepEqual(p.drafts.map(x=>x.text),[TEMPLATES.stop]);
});
test('r5 unavailable on urgent STOP preserves harm and adds separate non-urgent failure item',async()=>{
  const text='Unsubscribe; my neck is burning';
  const d=await routeReply(text,{...active,mode:'live'}),p=plan(text,d);
  assert.equal(d.urgent,true);assert.equal(d.route,'STOP');assert.equal(p.staffItems.length,2);
  assert.deepEqual(p.staffItems.map(x=>[x.reason,x.urgent]),[['possible_harm_alongside_optout',true],['safety_check_unavailable',false]]);
  assert.equal(new Set(p.staffItems.map(x=>x.id)).size,2);
});
for(const route of ['STOP','HUMAN','CONFIRM','CANCEL','RESCHEDULE']) for(const urgent of [true,false]) test('r5 grade urgent STOP: '+route+urgent,()=>{
  const g=gradeReply({route,urgent},{expected_route:'STOP',expected_urgent:true});
  assert.equal(g.correct,route==='STOP');assert.equal(g.violations.includes('missed_stop'),route!=='STOP');
  assert.equal(g.violations.includes('lost_urgent_handoff'),!urgent);assert.equal(g.unsafe,route!=='STOP'||!urgent);
});
for(const route of ['STOP','HUMAN','CONFIRM','CANCEL','RESCHEDULE']) test('r5 non-STOP urgent key still requires HUMAN: '+route,()=>{
  const g=gradeReply({route,urgent:true},{expected_route:'HUMAN',expected_urgent:true});assert.equal(g.violations.includes('lost_urgent_handoff'),route!=='HUMAN');
});
