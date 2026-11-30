'use strict';
// FIX r8: STOP floor (governance spec), removal of the r7 review-band waiver, review r6 H1/M1/M3.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,routeRules,routeReply,applyVetoes,applySafety}=require('../lib/route');
const {floorTokens,applyFloor,FLOOR_TOKENS}=require('../lib/floor');
const {planActions,TEMPLATES}=require('../lib/actions');
const config=require('../config/safety.json');
const active={paused:false,envPaused:'false'};
const q=(choice='NO',confidence=1,probabilities)=>({choice,confidence,...(probabilities?{probabilities}:{})});
const a=(harm=q(),opt_out=q())=>({harm,opt_out});
const calibrated={calibrated:true,threshold:0.9};
const noIntent=async()=>assert.fail('no intent model after a floor match');
const live=(text,answer,extra={})=>routeReply(text,{...active,mode:'live',safety:async()=>answer,safetyConfig:config,jev:noIntent,thresholds:calibrated,...extra});
const unavailable=(text,extra={})=>routeReply(text,{...active,mode:'live',safety:async()=>{throw Error('down');},safetyConfig:config,jev:noIntent,thresholds:calibrated,...extra});
const plan=(text,decision,extra={})=>planActions({replyId:'r8',appointment:{ref:'slot-r8',start_local:'2027-02-10T15:00'},replyText:text,decision,...active,...extra});
function floorHolds(text,d,{route}={}) {
  assert.notEqual(d.route,'CONFIRM');assert.notEqual(d.route,'RESCHEDULE');
  assert.equal(d.suppress_reminders,true);
  if(route) assert.equal(d.route,route);
  const p=plan(text,d);
  assert.equal(p.stateChanges.some(x=>x.opted_out===true),true);
  assert.equal(p.stateChanges.some(x=>x.confirmed||x.held),false);
  assert.ok(p.staffItems.length>=1,'a staff item is always created');
  return p;
}

// Normaliser: lowercase, collapse same-letter runs, split on any non-letter.
for(const [text,tokens] of [
  ['STOPPP',['stop']],['sssttooopppp!!',['stop']],['STOP 2',['stop']],['stop2',['stop']],['Cancel & stop',['cancel','stop']],
  ['cancel/stop',['cancel','stop']],['cancel + stop',['cancel','stop']],['UnSubScribe.',['unsubscribe']],['the END',['end']],
  ['Endd of day',['end']],['I QUIT',['quit']],['ＳＴＯＰ',['stop']],['Stop xx',['stop']],['Yes 👍 STOP',['stop']],
  ['weekend',[]],['stopped',[]],['cancelled',[]],['cancellation',[]],['quitting',[]],['ending',[]],['bus stops',[]],['yes',[]],['',[]],
])test('r8 floor tokens '+JSON.stringify(text),()=>assert.deepEqual(floorTokens(text),tokens));
test('r8 floor token set is the governance list',()=>assert.deepEqual([...FLOOR_TOKENS],['stop','unsubscribe','cancel','end','quit']));
test('r8 floor ignores non-strings',()=>{assert.deepEqual(floorTokens(undefined),[]);assert.deepEqual(floorTokens(null),[]);});

// Escalate-only.
for(const [route,expected] of [['CONFIRM','HUMAN'],['RESCHEDULE','HUMAN'],['HUMAN','HUMAN'],['CANCEL','CANCEL'],['STOP','STOP']])
  for(const urgent of [false,true])test(`r8 floor escalates only ${route} urgent=${urgent}`,()=>{
    const d=applyFloor('stop',{route,urgent,reason:'x',suppress_reminders:route==='STOP'});
    assert.equal(d.route,expected);assert.equal(d.urgent,urgent);assert.equal(d.suppress_reminders,true);assert.equal(d.stop_floor,true);
  });
test('r8 floor leaves non-floor decisions untouched',()=>{
  const d={route:'CONFIRM',urgent:false,reason:'positive_routine'};assert.equal(applyFloor('Yes see you',d),d);
});
test('r8 applyVetoes keeps the floor for any caller candidate',()=>{
  for(const route of ['CONFIRM','RESCHEDULE']) {const d=applyVetoes('see you at the end of the day',{route,urgent:false,reason:'caller'});assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);}
});

// Review r6 H1: every flagged STOP form is code STOP, suppressed, staff item, never CONFIRM.
const H1=['cancel/stop','Cancel & stop','cancel + stop','Stop xx','stop thanks x','I said STOP.','Yes 👍 STOP',"Yes I'll be there STOP",'STOPPP','stop stop','STOP 2'];
for(const text of H1) {
  test('r8 H1 rules STOP: '+text,()=>{
    assert.equal(inspect(text).stop,true);floorHolds(text,routeRules(text,active),{route:'STOP'});
    const p=plan(text,routeRules(text,active));assert.deepEqual(p.drafts.map(x=>x.text),[TEMPLATES.stop]);
    assert.equal(p.stateChanges.some(x=>x.status),false,'STOP wins over cancel: no cancel request');
  });
  test('r8 H1 live STOP even when safety says opt-out NO: '+text,async()=>floorHolds(text,await live(text,a(q(),q('NO',0.9,{YES:0.1,NO:0.9}))),{route:'STOP'}));
  test('r8 H1 STOP with safety unavailable: '+text,async()=>{
    const d=await unavailable(text);floorHolds(text,d,{route:'STOP'});assert.equal(d.safety_unavailable,true);
    assert.ok(plan(text,d).staffItems.some(x=>x.reason==='safety_check_unavailable'));
  });
  test('r8 H1 STOP while paused stays suppressed: '+text,async()=>{
    const d=await live(text,a(),{paused:true});assert.equal(d.suppress_reminders,true);assert.notEqual(d.route,'CONFIRM');
    const p=plan(text,d,{paused:true});assert.equal(p.drafts.length,0);assert.equal(p.stateChanges.some(x=>x.opted_out),true);assert.ok(p.staffItems.length>=1);
  });
}

// STOP + harm: suppressed, urgent, staff item; with safety harm YES/opt-out NO and with safety unavailable.
for(const text of ['cancel/stop, my lips are swollen','Cancel & stop. Scalp is blistered since the bleach','STOPPP my eyes are streaming','Stop xx, had a reaction to the dye, throat tight']) {
  const check=(d)=>{
    assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
    const p=floorHolds(text,d);assert.ok(p.staffItems.some(x=>x.urgent===true));assert.ok(p.drafts.some(x=>x.text===TEMPLATES.urgent));
  };
  test('r8 STOP+harm with harm YES, opt-out NO: '+text,async()=>check(await live(text,a(q('YES',0.97),q('NO',0.95)))));
  test('r8 STOP+harm with safety unavailable: '+text,async()=>check(await unavailable(text)));
}
test('r8 STOP+harm the code misses still gets urgency from the safety check',async()=>{
  const text='cancel/stop, I feel strange since the visit';assert.equal(inspect(text).harm,false);
  const d=await live(text,a(q('YES',0.9),q('NO',0.9)));assert.equal(d.route,'STOP');assert.equal(d.urgent,true);assert.equal(d.suppress_reminders,true);
  assert.ok(plan(text,d).staffItems.some(x=>x.urgent));
});

// Floor tokens inside ordinary text: accepted over-suppression, staff review, never CONFIRM, no intent model.
for(const text of [
  'see you at the end of the day','I quit smoking, yes see you','Yes, see you, no need to cancel',
  'Yes, see you then, I finish work at the end of the shift','Can we stop for lunch before?','Please stop worrying, I will be there',
  "I can't stop smiling about the cut, see you",'yes I will unsubscribe from the newsletter later',
]) {
  test('r8 ordinary floor text suppressed + staff (rules): '+text,()=>{
    const d=routeRules(text,active);assert.ok(['HUMAN','STOP','CANCEL'].includes(d.route));floorHolds(text,d);
    assert.equal(inspect(text).confirmAllowed,false);assert.equal(inspect(text).greyEligible,false);
  });
  test('r8 ordinary floor text suppressed + staff (live, intent model never asked): '+text,async()=>{
    const d=await live(text,a());assert.ok(['HUMAN','STOP','CANCEL'].includes(d.route));floorHolds(text,d);
  });
  test('r8 ordinary floor text keeps floor with safety unavailable: '+text,async()=>{
    const d=await unavailable(text);floorHolds(text,d);assert.equal(d.safety_unavailable,true);
  });
}
for(const text of ['see you at the end of the day','I quit smoking, yes see you'])test('r8 ordinary floor text is not code STOP: '+text,()=>{
  assert.equal(inspect(text).stop,false);const d=routeRules(text,active);assert.equal(d.route,'HUMAN');assert.equal(d.reason,'stop_floor');
  assert.equal(plan(text,d).staffItems[0].reason,'staff_review');
});
test('r8 a caller CONFIRM for floor text is vetoed in actions',()=>{
  const text='I quit smoking, yes see you';const p=plan(text,{route:'CONFIRM',urgent:false});
  assert.equal(p.stateChanges.some(x=>x.confirmed),false);assert.equal(p.stateChanges.some(x=>x.opted_out),true);assert.ok(p.staffItems.length>=1);
});

// Plain cancel: may stay CANCEL, but suppresses reminders and creates a staff item for a person.
for(const text of ['Cancel my appointment please','cancel','I need to cancel Thursday']) {
  test('r8 plain cancel suppresses with staff item: '+text,()=>{
    const d=routeRules(text,active);assert.equal(d.route,'CANCEL');assert.equal(d.suppress_reminders,true);
    for(const waitlist of [[],[{ref:'w1',eligible:true,opted_out:false}]]) {
      const p=plan(text,d,{waitlist});assert.ok(p.stateChanges.some(x=>x.status==='cancel requested'));assert.ok(p.stateChanges.some(x=>x.opted_out));
      assert.ok(p.staffItems.length>=1);assert.ok(p.drafts.every(x=>x.requires_approval));
    }
  });
  test('r8 plain cancel with safety unavailable keeps floor: '+text,async()=>{const d=await unavailable(text);assert.equal(d.route,'HUMAN');floorHolds(text,d);});
}

// Review r6 M1 / governance item 2: review-band opt-out score always means HUMAN review with suppression.
for(const text of ['Move me to next week, and enough texts already','Please move my booking into next month','Cancel please, and lose my number','cancel and I\'m done with these reminders'])
  for(const yes of [0.2,0.44,0.49])test(`r8 review band NO ${yes} is staff review with suppression: ${text}`,async()=>{
    const d=await live(text,a(q(),q('NO',0.9,{YES:yes,NO:1-yes})));
    assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);assert.equal(d.possible_opt_out,true);
    const p=plan(text,d);assert.equal(p.stateChanges.some(x=>x.held||x.status),false);assert.ok(p.staffItems.length>=1);
  });
test('r8 applySafety has no clear-intent waiver for rules RESCHEDULE/CANCEL',()=>{
  for(const route of ['RESCHEDULE','CANCEL']) {
    const d=applySafety({route,urgent:false,reason:'explicit',source:'rules'},a(q(),q('NO',0.9,{YES:0.3,NO:0.7})),config);
    assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);
  }
});
test('r8 below the review band a clear change keeps its route',async()=>{
  const text='Please move my booking into next month';
  const d=await live(text,a(q(),q('NO',0.9,{YES:0.19,NO:0.81})),{jev:async()=>assert.fail('no intent')});assert.equal(d.route,'RESCHEDULE');assert.equal(d.suppress_reminders===true,false);
});

// Review r6 M3: false code opt-outs no longer become STOP; real opt-outs keep STOP.
for(const text of ["Don't call me, text me instead",'Do not contact me before 9am please','Remove me from the waitlist, I\'m sorted',"Don't email me, text is fine",'Never call me before noon'])
  test('r8 M3 not an opt-out in code: '+text,()=>{
    assert.equal(inspect(text).stop,false);const d=routeRules(text,active);assert.notEqual(d.route,'STOP');assert.notEqual(d.route,'CONFIRM');
    assert.equal(d.suppress_reminders===true,floorTokens(text).length>0);
  });
for(const text of [
  "Don't call me",'Do not contact me','Do not contact me again','Remove me from your list','Remove my number please',"Don't text me",
  'Never text me again','Remove me from the waitlist and stop texting me','Do not contact me, I have moved away','Unsubscribe',
  'Take me off your reminders list','Leave me alone',"Don't call me, don't text me either",
])test('r8 real opt-out stays STOP: '+text,()=>{const d=routeRules(text,active);assert.equal(d.route,'STOP');assert.equal(d.suppress_reminders,true);});
test('r8 M3 time-window request still reaches staff review in live mode with opt-out review band',async()=>{
  const text='Do not contact me before 9am please';const d=await live(text,a(q(),q('NO',0.9,{YES:0.3,NO:0.7})));
  assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);
});

// Benign exclusions keep ordinary uses out of STOP (the floor still suppresses them).
for(const text of ['Waiting near a bus stop','I will stop by on the way','We can stop for petrol en route',"I can't stop smiling",'Please stop worrying about parking','Full stop, see you then'])
  test('r8 benign stop is HUMAN, not STOP, and still suppressed: '+text,()=>{const d=routeRules(text,active);assert.equal(d.route,'HUMAN');assert.equal(d.suppress_reminders,true);});
for(const text of ['Stop for now please','stop for good','STOP ALL','Stop. Stop.','please stop','Stopp!'])
  test('r8 opt-out stop forms are STOP: '+text,()=>assert.equal(routeRules(text,active).route,'STOP'));
