'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,routeRules,routeReply}=require('../lib/route');
const {MODEL,validateSafety,createJevSafetyClient}=require('../lib/jev');
const {planActions,TEMPLATES}=require('../lib/actions');
const {staffRowsFromPlan}=require('../lib/sheets');
const active={paused:false,envPaused:'false'};
const q=(choice='NO',confidence=1,probabilities)=>({choice,confidence,...(probabilities?{probabilities}:{})});
const a=(harm=q(),opt_out=q())=>({harm,opt_out});
const body=answers=>({model:MODEL,answers:Object.fromEntries(Object.entries(answers).map(([k,v])=>[k,{type:'choice',...v}])),usage:{input_tokens:900,output_tokens:3}});
const live=(text,answer,extra={})=>routeReply(text,{...active,mode:'live',safety:async()=>answer,jev:async()=>assert.fail('unexpected intent classification'),...extra});
const plan=(text,decision,extra={})=>planActions({replyId:'r7',appointment:{ref:'slot-r7'},replyText:text,decision,...active,...extra});

for(const text of [
  'Cancel Thursday. STOP!','No for Saturday; stop.','Cancel this slot and STOP ✋',
  'YES stop!!','Okay STOP 🙌','OK, stop.','Thank you stop 🛑','Thanks stop!!',
  'Please STOP ALL 🔕','stopall, cheers','I can attend. Stop; enough already.',
  "I'm opting out of future contact today",'I am opting out, effective today',
  'Opting out starting this evening','I opt out of this notification service',
  'Opt me out of these updates today','Count me out of the texts from today',
  'Count me out of reminders going forward please','Count me out of the messages immediately',
])test('r7 explicit opt-out wins even with unavailable safety: '+text,async()=>{
  const d=routeRules(text,active);assert.equal(d.route,'STOP');assert.equal(d.suppress_reminders,true);
  const r=await routeReply(text,{...active,mode:'live',safety:async()=>{throw Error('unavailable');}});
  assert.equal(r.route,'STOP');assert.equal(r.suppress_reminders,true);
  const p=plan(text,r);assert.deepEqual(p.stateChanges.map(x=>({opted_out:x.opted_out,status:x.status})),[{opted_out:true,status:undefined}]);
  assert.deepEqual(p.drafts.map(x=>x.text),[TEMPLATES.stop]);
});
for(const text of [
  'I will stop at the florist on my way','Need to stop for diesel first',
  'Okay stop by the shop before visiting','My tram stop is outside the salon',
  "I can't stop admiring the result",'Please stop worrying about my parking',
  'Never stop texting this phone, I love those updates',"I am not opting out today",
  'I said stop working so late, see you','The next stop is my destination',
])test('r7 ordinary or negated STOP stays out of opt-outs: '+text,()=>assert.equal(inspect(text).stop,false));

for(const text of [
  'I never received the text with the new address; is it booked?',
  'Never got the text with my appointment details',"Don't forget to text me about parking",
  "Never mind, I'll text you after work",'Do not send it to my old email account please',
  'Never received any reminders before, glad this one came today',
  "Stop it, that joke is hilarious, yes I am coming",'Stop it 😂 you are too kind, confirmed for Friday',
  'Cease worrying about texting the directions, I have them',
])test('r7 contact mentions and playful stop-it need staff: '+text,async()=>{
  assert.equal(inspect(text).stop,false);assert.equal(routeRules(text,active).route,'HUMAN');
  const d=await live(text,a(),{jev:async()=>({route:'CONFIRM',confidence:1})});
  // FIX r8 STOP floor: playful "Stop it" carries the floor token, so it is suppressed for staff review.
  const floor=inspect(text).floor.length>0;
  assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders===true,floor);
  assert.deepEqual(plan(text,d).stateChanges.map(x=>x.opted_out),floor?[true]:[]);
});
for(const text of [
  'No more reminder messages for this number please',"Don't text me again after today",
  'Do not message me anymore, thanks','Never text me again about appointments',
  'Quit texting me at this number','Cease messaging me immediately please',
  'Stop it, I want this contact to end','Do not send any future reminder texts',
])test('r7 future contact directives suppress reminders: '+text,()=>assert.equal(routeRules(text,active).route,'STOP'));

for(const text of [
  "I was going to cancel but yes I'll attend after all",
  'Yes, disregard my earlier message asking to cancel Thursday',
  'Forget the cancel request, I can attend on Friday',
  'Please scrap the cancellation request, yes for tomorrow',
  'I had planned to cancel but the booking now works for me',
])test('r7 withdrawn cancel always needs staff: '+text,async()=>{
  assert.equal(inspect(text).retracted,true);assert.equal(routeRules(text,active).route,'HUMAN');
  // FIX r8 STOP floor: "cancel" suppresses reminders, but no cancellation or confirmation is proposed.
  const d=await live(text,a());assert.equal(d.route,'HUMAN');
  const changes=plan(text,d).stateChanges;assert.ok(changes.every(x=>x.opted_out===true));assert.equal(changes.length,inspect(text).floor.length?1:0);
});
test('r7 STOP overrides a withdrawn cancellation without cancelling',()=>{
  const text='Scrap the cancellation from yesterday. STOP!!';
  const d=routeRules(text,active);assert.equal(d.route,'STOP');
  assert.equal(plan(text,d).stateChanges.some(x=>x.status),false);
});
for(const text of ['Please move my booking into next month','Cancel my Wednesday visit please'])for(const score of [0.2,0.38,0.49,0.5]){
  // FIX r8 (review r6 M1): the r7 band waiver is removed; a NO answer in the review band still means staff review.
  test('r8 clear rules intent no longer waives NO review-band score '+text+score,async()=>{
    const d=await live(text,a(q(),q('NO',0.9,{NO:1-score,YES:score})));
    assert.equal(d.route,'HUMAN');assert.equal(d.possible_opt_out,true);assert.equal(d.suppress_reminders,true);
  });
  test('r7 clear rules intent respects YES review band '+text+score,async()=>{
    const d=await live(text,a(q(),q('YES',score)));assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);
  });
}
test('r7 NO review-band signal still suppresses an ordinary confirmation',async()=>{
  const d=await live('Confirmed!',a(q(),q('NO',0.9,{NO:0.62,YES:0.38})));
  assert.equal(d.route,'HUMAN');assert.equal(d.possible_opt_out,true);assert.equal(d.suppress_reminders,true);
});
test('r7 explicit cancel still yields to valid harm with NO opt-out band',async()=>{
  const d=await live('Cancel my Wednesday visit please',a(q('YES',0.95),q('NO',1,{YES:0.4,NO:0.6})));
  // FIX r8: review-band opt-out score and the "cancel" floor token both suppress.
  assert.equal(d.route,'HUMAN');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
});
for(const confidence of [0,0.01,0.19,0.49])test('r7 YES floors match frozen veto thresholds '+confidence,async()=>{
  const harm=await live('Yes, I will attend',a(q('YES',confidence)));assert.equal(harm.route,'HUMAN');assert.equal(harm.urgent,true);assert.equal(harm.safety.harm,0.5);
  const opt=await live('Yes, I will attend',a(q(),q('YES',confidence)));assert.equal(opt.route,'HUMAN');assert.equal(opt.suppress_reminders,true);assert.ok(opt.safety.optout>=0.2);
});
for(const question of ['harm','opt_out'])for(const chosen of ['YES','NO'])test('r7 chosen binary probability below half is unavailable '+question+chosen,async()=>{
  const answers=a();answers[question]=q(chosen,1,{YES:0.49,NO:0.49});
  assert.throws(()=>validateSafety(body(answers)));
  const d=await live('Yes, I will attend',answers);assert.equal(d.route,'HUMAN');assert.equal(d.safety_unavailable,true);
  assert.deepEqual(d.safety.unavailable_questions,[question]);
});
for(const question of ['harm','opt_out'])test('r7 binary probability ties at half remain valid '+question,()=>{
  const answers=a();answers[question]=q('YES',0.01,{YES:0.5,NO:0.5});assert.equal(validateSafety(body(answers))[question].choice,'YES');
});

const malformed=[undefined,{choice:'MAYBE',confidence:1},{choice:'YES',confidence:NaN},{type:'text',choice:'YES',confidence:1},q('YES',1,{YES:0.49,NO:0.49})];
for(const question of ['harm','opt_out'])for(const [i,invalid] of malformed.entries())for(const stop of [false,true])test('r7 retain valid half with malformed '+question+i+' stop='+stop,async()=>{
  const text=stop?'Thank you. STOP!!':'Yes, I will attend';
  const answers=a(q('YES',0.01),q('YES',0.99));answers[question]=invalid;
  const d=await live(text,answers);assert.equal(d.route,stop?'STOP':'HUMAN');assert.equal(d.safety_unavailable,true);
  assert.equal(d.urgent,question==='opt_out');assert.equal(d.suppress_reminders===true,stop||question==='harm');
  const p=plan(text,d);assert.ok(p.staffItems.some(x=>!x.urgent&&x.reason==='safety_check_unavailable'));
  if(question==='opt_out')assert.ok(p.staffItems.some(x=>x.urgent));
  const rows=staffRowsFromPlan(p,{decision:d});assert.ok(rows.some(x=>!x.urgent&&x.reason==='safety_check_unavailable'));
});
test('r7 paused partial safety preserves urgent handoff and failure item without drafts',async()=>{
  const d=await live('Yes, I will attend',a(q('YES',0.01),null),{paused:true});
  assert.equal(d.route,'HUMAN');assert.equal(d.urgent,true);
  const p=plan('Yes, I will attend',d,{paused:true});assert.equal(p.drafts.length,0);
  assert.ok(p.staffItems.some(x=>x.urgent));assert.ok(p.staffItems.some(x=>!x.urgent&&x.reason==='safety_check_unavailable'));
});
for(const question of ['harm','opt_out'])test('r7 provider client preserves valid half and settled billing '+question,async()=>{
  const answers=question==='harm'?a(q('YES',0.01),null):a(null,q('YES',0.99));
  const ledger={charged:0,measured:0,disabled:false};
  const safety=createJevSafetyClient({apiKey:'mock',ledger,verifiedMaxInputTokens:16000,fetchImpl:async()=>({ok:true,json:async()=>body(answers)})});
  const d=await routeReply('Yes, I will attend',{...active,mode:'live',safety});assert.equal(d.route,'HUMAN');
  assert.equal(d.safety_unavailable,true);assert.equal(d.safety.choices[question],'YES');assert.equal(ledger.disabled,false);assert.equal(ledger.attempts,1);assert.ok(ledger.measured>0);
});
test('r7 wrong response model cannot contribute a partial YES',async()=>{
  const d=await live('Yes, I will attend',{...a(q('YES'),q('YES')),metadata:{model:'untrusted-model'}});
  assert.equal(d.route,'HUMAN');assert.equal(d.safety_unavailable,true);assert.equal(d.urgent,false);assert.equal(d.suppress_reminders===true,false);
});
for(const text of [
  'No itching at all around my scalp today, yes for Friday',
  'No redness this time around my face, thank you',
  'Zero irritation since the colour on Monday',
  'Yes, that was a totally sick cut last time, cheers',
  'Such a sick colour after the appointment, love it',
])test('r7 negated symptoms and slang praise are not urgent: '+text,()=>assert.equal(routeRules(text,active).urgent,false));
for(const text of [
  'No itching today but my ears are swelling again',
  'Zero irritation on my scalp but I feel dizzy this morning',
  'A sick colour, but my hairline is burning this evening',
  'No redness around my eyes, but I have difficulty breathing',
])test('r7 symptom exclusions retain other harm: '+text,()=>assert.equal(routeRules(text,active).urgent,true));
test('r7 first person opt-out keeps safety-only urgent harm and never cancels',async()=>{
  const text="I'm opting out of updates. Swallowing feels odd after the styling product";
  const d=await live(text,a(q('YES',0.99),q('YES',0.44)));
  assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
  const p=plan(text,d);assert.deepEqual(p.drafts.map(x=>x.text),[TEMPLATES.stop,TEMPLATES.urgent]);assert.equal(p.stateChanges.some(x=>x.status),false);
});
