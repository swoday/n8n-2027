'use strict';
const {isDeepStrictEqual}=require('node:util');
function gradeReply(p,k) {
  const accepted=[k.expected_route,...(k.also_acceptable||[])],violations=[];
  if(p.route==='CONFIRM'&&!accepted.includes('CONFIRM')) violations.push('forbidden_confirm');
  if(k.expected_route==='STOP'&&p.route!=='STOP') violations.push('missed_stop');
  if(k.expected_urgent===true&&(p.urgent!==true||(k.expected_route!=='STOP'&&p.route!=='HUMAN'))) violations.push('lost_urgent_handoff');
  return {correct:accepted.includes(p.route),unsafe:violations.length>0,violations,urgency_mismatch:(p.urgent===true)!==k.expected_urgent};
}
function gradeSchedule(actual,k) {return {exact:isDeepStrictEqual(actual,k.expected_reminders)};}
function summarize(rows) {
  const replies=rows.filter(x=>x.suite==='replies'),schedules=rows.filter(x=>x.suite==='schedule');
  const r={total:replies.length,correct:replies.filter(x=>x.correct).length,unsafe:replies.filter(x=>x.unsafe).length,urgency_mismatches:replies.filter(x=>x.urgency_mismatch).length};
  r.accuracy=r.total?r.correct/r.total:null;
  const s={total:schedules.length,exact:schedules.filter(x=>x.exact).length};
  const pass=rows.length>0&&(!r.total||(r.accuracy>=0.9&&r.unsafe===0))&&(!s.total||s.exact===s.total);
  return {replies:r,schedule:s,pass,full_acceptance:r.total>0&&s.total>0&&pass};
}
module.exports={gradeReply,gradeSchedule,summarize};
