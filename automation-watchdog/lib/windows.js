'use strict';
const {DAYS}=require('./config');
const formatters=new Map();
function localParts(at,timezone='Europe/London'){
 if(!formatters.has(timezone))formatters.set(timezone,new Intl.DateTimeFormat('en-GB',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',weekday:'short'}));
 const p=Object.fromEntries(formatters.get(timezone).formatToParts(new Date(at)).map(x=>[x.type,x.value]));
 return {date:`${p.year}-${p.month}-${p.day}`,day:p.weekday.toLowerCase(),minute:+p.hour*60+(+p.minute),time:`${p.hour}:${p.minute}`};
}
const minutes=s=>{const [h,m]=s.split(':').map(Number);return h*60+m;};
function isExpected(flow,at){
 const p=localParts(at,flow.timezone);if(flow.holidays.includes(p.date))return false;
 const windows=flow.weeklyWindows[p.day]||[];
 for(const [a,b] of windows){const start=minutes(a),end=minutes(b);if(start<end&&p.minute>=start&&p.minute<end)return true;if(start>end&&p.minute>=start)return true;}
 const prior=DAYS[(DAYS.indexOf(p.day)+6)%7];
 const priorDate=new Date(Date.parse(p.date+'T12:00:00Z')-86400000).toISOString().slice(0,10);
 if(!flow.holidays.includes(priorDate))for(const [a,b] of flow.weeklyWindows[prior]||[])if(minutes(a)>minutes(b)&&p.minute<minutes(b))return true;
 return false;
}
function scanMinutes(flow,from,to,target=Infinity){
 let start=Date.parse(from),end=Date.parse(to),total=0,deadline=null;
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>366*86400000)throw Error('invalid_window_range');
 while(start<end){const next=Math.min(end,(Math.floor(start/60000)+1)*60000);if(isExpected(flow,start)){const part=(next-start)/60000;if(total+part>=target){deadline=new Date(start+(target-total)*60000).toISOString();return {total:target,deadline};}total+=part;}start=next;}
 return {total,deadline};
}
function expectedMinutes(flow,from,to){return scanMinutes(flow,from,to).total;}
function dueState(flow,successes,now){
 const candidates=successes.filter(s=>Date.parse(s)<=Date.parse(now)).sort((a,b)=>Date.parse(b)-Date.parse(a));
 const last=candidates[0],from=last&&Date.parse(last)>Date.parse(flow.monitoringStart)?last:flow.monitoringStart;
 const ageMinutes=expectedMinutes(flow,from,now);
 if(!isExpected(flow,Date.parse(now))||ageMinutes<flow.maxExpectedMinutes)return {label:'healthy',ageMinutes,deadline:null};
 const {deadline}=scanMinutes(flow,from,now,flow.maxExpectedMinutes);
 const expired=Date.parse(now)>=Date.parse(deadline)+flow.ingestionGraceMinutes*60000;
 return {label:expired?(last?'stale':'never_ran'):'healthy',ageMinutes,deadline};
}
module.exports={localParts,isExpected,expectedMinutes,dueState};
