'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('runtime never reads answer-key, including when access is denied',async()=>{
  const original=fs.readFileSync;
  fs.readFileSync=function(file,...rest){if(String(file).includes('answer-key'))throw Error('Sealed access denied');return original.call(this,file,...rest);};
  try {
    const {routeReply}=require('../lib/route'),{schedule}=require('../lib/schedule');
    assert.equal((await routeReply('YES',{paused:false,envPaused:'false',mode:'offline'})).route,'CONFIRM');
    assert.equal(schedule({ref:'a',start_local:'2027-02-10T15:00',created_at:'2027-02-01T00:00:00Z',status:'booked',opted_out:false}).length,2);
    for(const name of fs.readdirSync(path.join(__dirname,'../lib'))) {
      const source=original(path.join(__dirname,'../lib',name),'utf8');
      assert.equal(source.includes('answer-key'),false,name);assert.doesNotMatch(source,/require\(['"](?:node:)?(?:fs|child_process|http|https|net|dgram)/,name);
    }
  } finally {fs.readFileSync=original;}
});
test('no send path: all non-Jev runtime modules lack network/transport capability',()=>{
  for(const file of ['actions','schedule','route','grade']) {
    const api=require('../lib/'+file),source=fs.readFileSync(path.join(__dirname,'../lib',file+'.js'),'utf8');
    assert.equal(Object.keys(api).some(k=>/^(send|post|transport|deliver)$/i.test(k)),false);
    assert.doesNotMatch(source,/\bfetch\s*\(|https?:\/\/|require\(['"](?:node:)?(?:http|https|net|child_process)/);
  }
});
test('action safety rechecks stale decision and malformed availability',()=>{
  const {planActions}=require('../lib/actions');
  const p={replyId:'r',appointment:{ref:'a',start_local:'2027-02-10T15:00'},paused:false,envPaused:'false',decision:{route:'CONFIRM'}};
  const harm=planActions({...p,replyText:'my scalp is burning'});assert.equal(harm.stateChanges.length,0);assert.equal(harm.staffItems[0].urgent,true);
  const stop=planActions({...p,replyText:'STOP'});assert.equal(stop.stateChanges.length,1);assert.equal(stop.stateChanges[0].opted_out,true);
  const slots=planActions({...p,replyText:'move it',decision:{route:'RESCHEDULE'},openSlots:[{ref:'bad',available:true,start_local:'2027-99-99T99:99'}]});assert.equal(slots.drafts.length,0);
});
