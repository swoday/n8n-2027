'use strict';
const h=require('./helpers');
const scoped=['jobs','tasks','documents','snags','signoffs'];
function cases(channel){
 const rows=[];
 for(const feed of scoped)for(const token of ['9007199254740991','9007199254740992','9007199254740993'])for(const raw of [false,true]){
  const input=h.clean();input.channel=channel;input.snags=[h.snag(input)];
  for(const name of scoped)for(const row of input[name])row.scopeVersion=Number.MAX_SAFE_INTEGER;
  input[feed][0].scopeVersion=Number(token);
  let value=input;
  if(raw){const copy=h.clone(input);copy[feed][0].scopeVersion='NUMBER_TOKEN';value=JSON.stringify(copy).replace('"NUMBER_TOKEN"',token);}
  rows.push({name:'safe scope '+feed+' '+token+' raw '+raw,input:value,reasons:token==='9007199254740991'?[]:['SCOPE_INVALID']});
 }
 for(const feed of scoped)for(const token of ['1.00000000000000000001','1e-999','1e999','1.0000000000000002']){
  const input=h.clean();input.channel=channel;input.snags=[h.snag(input)];input[feed][0].scopeVersion='NUMBER_TOKEN';
  rows.push({name:'precision scope '+feed+' '+token,input:JSON.stringify(input).replace('"NUMBER_TOKEN"',token),reasons:['SCOPE_INVALID']});
 }
 for(const token of ['1.00','10e-1','0.1e1']){const input=h.clean();input.channel=channel;rows.push({name:'exact numeric spelling '+token,input:JSON.stringify(input).replaceAll('"scopeVersion":1','"scopeVersion":'+token),reasons:[]});}
 for(const key of ['note','completedAt','partyId','status']){const input=h.clean();input.channel=channel;input.tasks[0][key]='NUMBER_TOKEN';rows.push({name:'precision leaf '+key,input:JSON.stringify(input).replace('"NUMBER_TOKEN"','1.00000000000000000001'),reasons:[{note:'FIELD_INVALID',completedAt:'TIME_INVALID',partyId:'ID_INVALID',status:'TASK_STATUS'}[key]]});}
 for(const extra of [0,1])for(const risky of [false,true]){
  const input=h.clean();input.channel=channel;if(risky)input.tasks[0].status='pending';const text=JSON.stringify(input);
  rows.push({name:'raw bytes '+extra+' risky '+risky,input:text+' '.repeat(1048576-Buffer.byteLength(text)+extra),reasons:[...(extra?['LIMIT_EXCEEDED']:[]),...(risky?['TASK_STATUS']:[])]});
 }
 for(const extra of [0,1]){const input=h.clean();input.channel=channel;input.extra='é';const text=JSON.stringify(input);rows.push({name:'raw UTF-8 bytes '+extra,input:text+' '.repeat(1048576-Buffer.byteLength(text)+extra),reasons:[...(extra?['LIMIT_EXCEEDED']:[]),'UNKNOWN_KEY']});}
 return rows;
}
module.exports={cases};
