'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {routeReply,routeRules}=require('../lib/route');
const {createJevClient,MODEL}=require('../lib/jev');
const active={paused:false,envPaused:'false'};
const families={
  shorthand:['plz mute ur msgs thx','pls pause the txts for this handset','no more msg updates thx','plz turn off ur txt alerts','u may mute the messages pls'],
  noMore:['No more notifications on this handset, cheers','no more appointment reminders next month','No more SMS for this account please'],
  noNeed:["I won't need these messages any more, cheers",'We wont need your reminders anymore after today',"I don't need the notifications anymore, cheers",'I dont need these texts any more this season'],
  switchOff:['Kindly switch off the appointment reminders today','turn off notifications on this handset please','Switch off your texts for this account, cheers'],
  pauseMuteStop:['Pause all reminders until further notice please','mute these notifications for this account','Please pause the messages over winter','Mute SMS on this handset please'],
};
for(const [family,texts] of Object.entries(families)) for(const text of texts) test(`r2 STOP ${family}: ${text}`,async()=>{
  const r=await routeReply(text,{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}}),jev:async()=>assert.fail('code STOP precedes provider')});
  assert.equal(r.route,'STOP');assert.equal(r.suppress_reminders,true);
  const combined=routeRules(text+' also my skin has blisters',active);
  assert.equal(combined.route,'STOP');assert.equal(combined.urgent,true);
});
for(const text of ['yes pls','yep thx',"please don't mute the reminders",'do not switch off notifications','I will turn off the lamp','pause the movie please']) test('r2 boundaries '+text,()=>assert.equal(routeRules(text,active).route,'HUMAN'));
for(const [choice,confidence,probabilities] of [['STOP',0.01,undefined],['HUMAN',0.87,{HUMAN:0.8,STOP:0.2}],['CANCEL',0.99,{CANCEL:0.6,STOP:0.4}]]) test('Jev STOP veto requests review without calibration '+choice,async()=>{
  const ledger={charged:0,disabled:false};let calls=0;
  const jev=createJevClient({apiKey:'mock',verifiedMaxInputTokens:16000,ledger,fetchImpl:async()=>{calls++;return {ok:true,json:async()=>({model:MODEL,answers:{intent:{type:'choice',choice,confidence,probabilities}},usage:{input_tokens:429,output_tokens:54}})};}});
  const r=await routeReply('Enough of this correspondence, thank you',{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}}),jev});
  assert.equal(r.route,'HUMAN');assert.equal(r.possible_opt_out,true);assert.equal(r.suppress_reminders,true);assert.equal(r.source,'jev');assert.equal(calls,1);assert.equal(ledger.disabled,false);
});
test('below veto boundary retains confidence threshold and code CONFIRM veto',async()=>{
  for(const [route,confidence,expected] of [['CANCEL',0.89,'HUMAN'],['CANCEL',0.95,'CANCEL'],['CONFIRM',0.99,'HUMAN']]) {
    const r=await routeReply('different arrangements please',{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}}),thresholds:{calibrated:true,threshold:0.9},jev:async()=>({route,confidence,probabilities:{[route]:0.801,STOP:0.199}})});
    assert.equal(r.route,expected);
  }
});
test('paused routing never calls the intent question even for model opt-out',async()=>{
  const r=await routeReply('Enough of this correspondence',{paused:true,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}}),jev:async()=>assert.fail('paused')});assert.equal(r.route,'HUMAN');
});

test('intent STOP review survives action recheck and suppresses without acknowledgement',async()=>{
  const replyText='Enough of this correspondence, thank you';
  const decision=await routeReply(replyText,{...active,mode:'live',safety:async()=>({harm:{choice:'NO',confidence:1},opt_out:{choice:'NO',confidence:1}}),jev:async()=>({route:'STOP',confidence:0.1})});
  const {planActions}=require('../lib/actions');
  const result=planActions({replyId:'model-optout',appointment:{ref:'apt'},replyText,decision,...active});
  assert.equal(result.stateChanges[0].opted_out,true);assert.equal(result.drafts.length,0);
  assert.equal(result.staffItems.length,1);assert.equal(result.staffItems[0].reason,'possible_opt_out');
});
