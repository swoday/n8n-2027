'use strict';
const fmt = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/London', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
function wall(ms) {
  const p=Object.fromEntries(fmt.formatToParts(ms).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function londonToInstant(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw Error('Invalid London time');
  const base=Date.parse(value+'Z');
  if(!Number.isFinite(base)||new Date(base).toISOString().slice(0,16)!==value) throw Error('Invalid London date');
  const candidates=[base,base-3600000].filter(ms=>wall(ms)===value);
  if(candidates.length!==1) throw Error('Nonexistent or ambiguous London time; staff correction required');
  return candidates[0];
}
function quietShift(ms) {
  const w=wall(ms), hour=Number(w.slice(11,13));
  if(hour>=8&&hour<21) return ms;
  const d=new Date(w.slice(0,10)+'T12:00Z');
  if(hour<8) d.setUTCDate(d.getUTCDate()-1);
  return londonToInstant(d.toISOString().slice(0,10)+'T20:00');
}
function isPaused(config, env=process.env.REMINDER_DESK_PAUSED) {
  const parse=x=>x===true||x==='true'?true:x===false||x==='false'?false:null;
  return parse(config)!==false || (env!==undefined&&parse(env)!==false);
}
function schedule(a, options={}) {
  // A pure timing calculation needs no deployment config; an environment pause
  // still suppresses it. Explicit malformed configuration fails closed.
  if(isPaused(options.paused===undefined?false:options.paused,options.envPaused)) return [];
  if(!a||a.status!=='booked'||a.opted_out!==false) return [];
  const start=londonToInstant(a.start_local);
  if(typeof a.created_at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(a.created_at)) throw Error('Invalid UTC creation time');
  const created=Date.parse(a.created_at);
  if(!Number.isFinite(created)||new Date(created).toISOString()!==a.created_at.replace(/Z$/,a.created_at.includes('.')?'Z':'.000Z')) throw Error('Invalid UTC creation time');
  return [['T24',24],['T2',2]].flatMap(([kind,h])=>{
    const at=quietShift(start-h*3600000);
    return at>created?[{kind,send_at_local:wall(at)}]:[];
  });
}
module.exports={schedule,londonToInstant,quietShift,wall,isPaused};
