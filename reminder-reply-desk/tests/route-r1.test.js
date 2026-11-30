'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {inspect,routeRules,routeReply,applyVetoes}=require('../lib/route');
const active={paused:false,envPaused:'false'};
const stopFamilies={
  opt:['kindly opt us out today','OPT OUT of future alerts','please opt me out now'],
  takeGet:['take me off your texts please','GET ME OFF THIS REMINDERS service','take me off the messages today','get me off your list now'],
  wantOff:['i want off your messages today','I WANT OFF THE TEXTS please','i want off this reminders service'],
  noMore:['no more texts for this number','NO MORE MESSAGES thanks','no more reminders going forward'],
  alone:['please leave me alone now','LEAVE ME ALONE from now on','just leave me alone thanks'],
  unsubscribe:['unsubscribe this phone please','UNSUBSCRIBE from future alerts','kindly unsubscribe my account'],
  remove:['remove me please thanks','REMOVE MY NUMBER immediately','please remove me today'],
  negativeCommunication:['dont message this phone anymore','please DONT CONTACT this number','dont send any future alerts','dont text this handset'],
};
for(const [family,phrases] of Object.entries(stopFamilies)) for(const phrase of phrases) test(`r1 STOP ${family}: ${phrase}`,async()=>{
  const text=phrase+' yes my hands have hives after the toner';
  const r=await routeReply(text,{...active,mode:'live',safety:async()=>({choice:'OTHER',confidence:1}),jev:async()=>assert.fail('STOP must not call provider')});
  assert.equal(r.route,'STOP');assert.equal(r.suppress_reminders,true);assert.equal(r.urgent,true);
  assert.equal(applyVetoes(text,{route:'CONFIRM'}).route,'STOP');
  assert.equal(routeRules(phrase,active).route,'STOP');
});
const negatives={dont:"don't",cant:"can't",wont:"won't",doesnt:"doesn't",isnt:"isn't",didnt:"didn't"};
for(const [plain,normalized] of Object.entries(negatives)) for(const text of [`yes ${plain} agree`,`${plain.toUpperCase()} agree to that booking`,`i ${plain} agree with this`]) test('r1 negative contraction '+text,()=>{
  assert.ok(inspect(text).t.includes(normalized));assert.equal(routeRules(text,active).route,'HUMAN');
});
for(const text of ['ill be attending','ILL be there tomorrow','ill see you today']) test('r1 ill stays ambiguous '+text,()=>{
  assert.equal(inspect(text).t,text.toLowerCase());assert.equal(routeRules(text,active).route,'HUMAN');
});
// Each root gets fresh inflections and three different body/intent contexts.
const symptomFamilies={
  itch:['itches','ITCHING','itchiness'],tingl:['tingles','TINGLY','tingling'],welt:['welts','WELT','welting'],
  tender:['tender','TENDER','tender'],tight:['tight','TIGHT','tight'],watering:['watering','WATERING','watering'],
  fire:['on fire','ON FIRE','on fire'],burn:['burns','BURNING','burnt'],numb:['numb','NUMBNESS','numbing'],
  peel:['peels','PEELING','peeled'],crust:['crusts','CRUSTY','crusting'],lump:['lumps','LUMPY','lump'],
  blister:['blisters','BLISTERING','blistered'],rash:['rash','RASHES','rashy'],swell:['swelling','SWELLS','swollen'],
  red:['red','RED','red'],hives:['hives','HIVES','hives'],ooz:['oozes','OOZING','oozy'],weep:['weeps','WEEPING','weepy'],
  bleed:['bleeds','BLEEDING','bleeding'],breath:['breathless','DIFFICULTY BREATHING','breathlessness'],
};
function urgent(text) {
  const r=routeRules(text,active);assert.deepEqual([r.route,r.urgent],['HUMAN',true]);
  const veto=applyVetoes(text,{route:'CONFIRM'});assert.deepEqual([veto.route,veto.urgent],['HUMAN',true]);
}
for(const [family,forms] of Object.entries(symptomFamilies)) {
  const texts=[`my hairline has ${forms[0]} this evening`,`there is ${forms[1]} around my hands`,`yes see you today also my neck feels ${forms[2]}`];
  for(const text of texts) test(`r1 symptom ${family}: ${text}`,()=>urgent(text));
}
for(const body of ['scalp','forehead','face','neck','ears','eyes','head','hairline','skin','lips','hands']) {
  for(const text of [`my ${body} feels tender today`,`RED patches around my ${body.toUpperCase()}`,`yes i will be there also tight around the ${body}`]) test(`r1 body ${body}: ${text}`,()=>urgent(text));
}
for(const service of ['dye','bleach','colour','color','treatment','perm','relaxer','toner','lightener','appointment','visit','last time']) {
  // No body part: urgency here depends on the post-service structural rule.
  for(const text of [`it feels tender since the ${service}`,`WATERING after the ${service.toUpperCase()} earlier`,`yes i will be there also tight since ${service}`]) test(`r1 post service ${service}: ${text}`,()=>urgent(text));
}
for(const visit of ['by','in','over','off']) for(const text of [`could we stop ${visit} on friday`,`i plan to STOP ${visit.toUpperCase()} next week`,`we may stop ${visit} at midday`]) test(`r1 visit ${visit}: ${text}`,()=>{
  assert.equal(routeRules(text,active).route,'HUMAN');assert.equal(inspect(text).stop,false);
  for(const cue of ['unsubscribe please','opt us out now','dont message my phone']) assert.equal(routeRules(`${text} ${cue}`,active).route,'STOP');
});
for(const text of ['the scarf is tight','a tender moment','watering the plants','red paint after the renovation','after the toner i will attend','yes i will be there as booked']) test('r1 context boundaries '+text,()=>{
  assert.equal(routeRules(text,active).urgent,false);
  assert.equal(routeRules(text,active).route,text==='yes i will be there as booked'?'CONFIRM':'HUMAN');
});
