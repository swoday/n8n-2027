'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),H=require('./helpers'),S=require('../lib/schema'),N=require('../lib/normalise'),{risks,scenario}=require('./risk-cases');
test('reason risk registry covers the complete pinned enum',()=>{assert.deepEqual(Object.keys(risks).sort(),require('../config/labels.json').reasons);});
for(const code of Object.keys(risks))for(const channel of require('../lib/channels').list())test('exact risk '+code+' × '+channel,()=>{const s=scenario(code,channel);const d=H.decide(s.input,s.options);assert.equal(d.status,'HOLD_STOCK_REVIEW');assert.deepEqual(d.reasons,s.expected);for(const card of d.cards)assert.deepEqual(card.reasons,d.reasons);});
const badValues=[null,'', 'none', 'unexpected',0,-1,0.5,true,false,[],{}];
const channels=require('../lib/channels').list();
function full(){const v=H.clean(4);v.movements=[H.movement(v)];v.recounts=[H.recount(v)];v.previousAdjustments=[H.history(v)];return v;}
function readyBase(channel){const v=full();v.previousAdjustments=[];v.channel=channel;return v;}
const sorted=reasons=>[...new Set(reasons)].sort();
function missingReasons(path){
 if(!path.length)return ['INPUT_INVALID'];
 const name=path[0],key=path[path.length-1];
 if(path.length===1&&S.collections.includes(name))return ['COLLECTION_INVALID'];
 const reasons=[];
 if(name==='previousAdjustments'&&path.length>2&&key!=='countId')reasons.push('PRIOR_ADJUSTMENT');
 if(path.length===2)reasons.push(name==='scope'?'ITEM_INVALID':'FIELD_INVALID');
 else if(key==='item')reasons.push('ITEM_INVALID');
 else reasons.push(key==='qty'?'QTY_INVALID':key==='unit'?'UNIT_INVALID':key==='at'?'TIME_INVALID':key==='applied'?'APPLIED_STATE_INVALID':key==='channel'?'UNKNOWN_CHANNEL':['countId','movementId','adjustmentId'].includes(key)?'ID_INVALID':['counter','approver','recounter'].includes(key)?'ROLE_INVALID':'FIELD_INVALID');
 const itemLost=path.length===2||key==='item'||S.itemFields.includes(key);
 if(itemLost&&name==='scope')reasons.push('CROSS_LIST_KEY');
 if(itemLost&&name==='snapshots')reasons.push('MISSING_SNAPSHOT');
 if(itemLost&&name==='counts')reasons.push('MISSING_COUNT');
 if(name==='counts'&&(path.length===2||key==='countId'))reasons.push('CROSS_LIST_KEY');
 if(name==='roles'&&(path.length===2||key==='countId'))reasons.push('MISSING_ROLES');
 return sorted(reasons);
}
// Closed expectations for the container branch of the existing invalid-value matrix.
function containerReasons(path,value){
 const name=path[0],key=path[path.length-1],prior=name==='previousAdjustments'?[]:['PRIOR_ADJUSTMENT'];
 if(path.length===1){
  if(Array.isArray(value))return ({scope:['COLLECTION_INVALID','PRIOR_ADJUSTMENT'],snapshots:['MISSING_SNAPSHOT','PRIOR_ADJUSTMENT'],counts:['CROSS_LIST_KEY','MISSING_COUNT'],movements:['PRIOR_ADJUSTMENT'],recounts:['PRIOR_ADJUSTMENT'],previousAdjustments:[],roles:['MISSING_ROLES','PRIOR_ADJUSTMENT']})[name];
  return sorted(['COLLECTION_INVALID',...(name==='counts'?[]:prior)]);
 }
 if(key==='item'||name==='scope')return sorted([N.object(value)?'FIELD_INVALID':'ITEM_INVALID','PRIOR_ADJUSTMENT',...(name==='scope'?['CROSS_LIST_KEY']:name==='snapshots'?['MISSING_SNAPSHOT']:name==='counts'?['MISSING_COUNT']:[])]);
 const linked=name==='snapshots'?['MISSING_SNAPSHOT']:name==='counts'?['CROSS_LIST_KEY','MISSING_COUNT']:name==='roles'?['MISSING_ROLES']:[];
 const history=name==='counts'?[]:prior;
 if(!N.object(value))return sorted(['FIELD_INVALID',...linked,...history]);
 const emptyRecord={snapshots:['ITEM_INVALID','QTY_INVALID','TIME_INVALID','UNIT_INVALID'],counts:['APPLIED_STATE_INVALID','FIELD_INVALID','ID_INVALID','ITEM_INVALID','QTY_INVALID','TIME_INVALID','UNIT_INVALID'],movements:['FIELD_INVALID','ID_INVALID','ITEM_INVALID','QTY_INVALID','TIME_INVALID','UNIT_INVALID'],recounts:['FIELD_INVALID','ID_INVALID','ITEM_INVALID','QTY_INVALID','ROLE_INVALID','TIME_INVALID','UNIT_INVALID'],previousAdjustments:['FIELD_INVALID','ID_INVALID','ITEM_INVALID','QTY_INVALID','TIME_INVALID','UNIT_INVALID'],roles:['FIELD_INVALID','ID_INVALID','ROLE_INVALID']};
 return sorted([...emptyRecord[name],...linked,...history]);
}
function paths(){const v=full(),out=[];function walk(x,p=[]){if(x&&typeof x==='object'){out.push({path:p,value:x,container:true});for(const k of Object.keys(x))walk(x[k],[...p,k]);}else out.push({path:p,value:x,container:false});}walk(v);return out;}
function changed(v,path,value,remove=false){if(!path.length)return remove?undefined:value;let parent=v;for(const k of path.slice(0,-1))parent=parent[k];if(remove)delete parent[path[path.length-1]];else parent[path[path.length-1]]=value;return v;}
function predicate(path,value,remove){const key=path[path.length-1];if(['note','memo','Other'].includes(key))return !remove&&(value===null||typeof value==='string'&&N.blank(value));if(key==='poster')return !remove&&(value===null||N.role(value)!==null);if(['counter','approver','recounter'].includes(key))return !remove&&N.role(value)!==null;if(['countId','movementId','adjustmentId'].includes(key))return !remove&&N.id(value)!==null;if(['qty'].includes(key))return !remove&&N.integer(value);if(['option2','option3'].includes(key))return !remove&&value==='';return false;}
// Compare targeted leaf validity with the library validator, independently of history holds.
for(const entry of paths())for(const [i,value]of badValues.entries())test('full invalid-value matrix '+entry.path.join('.')+' #'+i,()=>{const v=changed(full(),entry.path,H.clone(value)),d=H.decide(v);if(entry.path.join('.')==='previousAdjustments'&&Array.isArray(value)){assert.deepEqual(d.reasons,[]);return;}assert.equal(d.status,'HOLD_STOCK_REVIEW');if(!entry.path.length){assert.deepEqual(d.reasons,N.object(value)?['COLLECTION_INVALID','FIELD_INVALID','UNKNOWN_CHANNEL']:['INPUT_INVALID']);return;}
 const key=entry.path[entry.path.length-1];if(entry.container){if(Array.isArray(entry.value)&&!Array.isArray(value))assert.ok(d.reasons.includes(entry.path.length===1?'COLLECTION_INVALID':'FIELD_INVALID')||d.reasons.includes('ITEM_INVALID'));assert.deepEqual(d.reasons,containerReasons(entry.path,value));return;}
 if(predicate(entry.path,value,false))return;
 const code=key==='qty'?'QTY_INVALID':key==='unit'?'UNIT_INVALID':key==='at'?'TIME_INVALID':key==='applied'?'APPLIED_STATE_INVALID':key==='channel'?'UNKNOWN_CHANNEL':['countId','movementId','adjustmentId'].includes(key)?'ID_INVALID':['counter','approver','poster','recounter'].includes(key)?'ROLE_INVALID':['handle','option1','option2','option3','location'].includes(key)?typeof value==='string'?'UNKNOWN_IDENTIFIER':'FIELD_INVALID':['note','memo','Other'].includes(key)&&typeof value==='string'?'FREE_TEXT':'FIELD_INVALID';assert.ok(d.reasons.includes(code),entry.path.join('.')+' needs '+code+' got '+d.reasons);
});
for(const entry of paths())for(const channel of channels)test('every leaf and container missing '+entry.path.join('.')+' × '+channel,()=>{
 const base=readyBase(channel),clean=H.decide(base);assert.equal(clean.status,'READY_FOR_STOCK_SIGNOFF');assert.deepEqual(clean.reasons,[]);
 if(entry.path[0]==='previousAdjustments')base.previousAdjustments=[H.history(base)];
 const v=changed(base,entry.path,undefined,true),d=H.decide(v);assert.equal(d.status,'HOLD_STOCK_REVIEW');assert.deepEqual(d.reasons,missingReasons(entry.path));
 if(!entry.path.length)assert.deepEqual(d.reasons,['INPUT_INVALID']);else if(entry.path.length===1&&S.collections.includes(entry.path[0]))assert.ok(d.reasons.includes('COLLECTION_INVALID'));else if(entry.path[entry.path.length-1]==='item'||entry.path[0]==='scope'&&entry.path.length===2)assert.ok(d.reasons.includes('ITEM_INVALID'));
});
for(const entry of paths().filter(e=>e.container&&e.path.length))for(const [i,value]of badValues.entries())for(const channel of channels)test('exact invalid container '+entry.path.join('.')+' #'+i+' × '+channel,()=>{
 const base=full();base.channel=channel;const d=H.decide(changed(base,entry.path,H.clone(value))),expected=containerReasons(entry.path,value);assert.equal(d.status,expected.length?'HOLD_STOCK_REVIEW':'READY_FOR_STOCK_SIGNOFF');assert.deepEqual(d.reasons,expected);
});
for(const channel of channels)test('wrong-type counts object retains content UNKNOWN_KEY × '+channel,()=>{const v=readyBase(channel);assert.equal(H.decide(v).status,'READY_FOR_STOCK_SIGNOFF');v.counts={unexpected:null};const d=H.decide(v);assert.equal(d.status,'HOLD_STOCK_REVIEW');assert.deepEqual(d.reasons,['COLLECTION_INVALID','UNKNOWN_KEY']);});
for(const key of ['status','approval','approvalStatus','waiver','override','output','codeWritten'])for(const value of [null,false,'NOT_APPLIED','APPROVED',{},[]])for(const where of ['root','record','item','deep'])test('reserved assertion '+key+' '+where+' '+JSON.stringify(value),()=>{const v=H.clean(4);const target=where==='root'?v:where==='record'?v.counts[0]:where==='item'?v.counts[0].item:(v.extra={one:{two:{}}}).one.two;target[key]=value;const d=H.decide(v);assert.ok(d.reasons.includes('SUBMITTED_DECISION'));assert.equal(d.reasons.includes('UNKNOWN_KEY'),where==='deep');});
for(const key of ['__proto__','constructor','toString'])for(const where of ['root','record','item'])test('prototype-named own JSON key '+key+' '+where,()=>{
 const raw=JSON.stringify(H.clean(4)),needle=where==='root'?'{':where==='record'?'"counts":[{':'"counts":[{"countId":"C1","item":{',replacement=needle+'"'+key+'":null,';const input=S.parse(raw.replace(needle,replacement));assert.deepEqual(H.decide(input).reasons,['UNKNOWN_KEY']);
});
for(const applied of ['pending','not approved','',null,false,true,0,{},[],'not_applied','Not_Applied','NOT_APPLIED '])test('readable or unreadable applied is never granted '+JSON.stringify(applied),()=>{const v=H.clean(4);v.counts[0].applied=applied;assert.deepEqual(H.decide(v).reasons,['APPLIED_STATE_INVALID']);});
for(const blank of [null,'',' \t\r\n','\u200b\u200c\u200d\u180e\u202e\u206f\ufeff','\u3000'])test('pinned blank '+JSON.stringify(blank),()=>{const v=H.clean(4);v.note=blank;v.counts[0].Other=blank;assert.deepEqual(H.decide(v).reasons,[]);});
for(const text of ['none','NONE','.', 'please review','\u034f'])test('non-blank structural hold '+JSON.stringify(text),()=>{const v=H.clean(4);v.note=text;assert.deepEqual(H.decide(v).reasons,['FREE_TEXT']);});
