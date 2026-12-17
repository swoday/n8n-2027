'use strict';
const cfg=require('../config/templates.json'),{ref}=require('./schema');
function prepare(d){
 if(d.tier==='QUEUE'||d.paused||!ref(d.ticketRef))return null;
 return {destination:d.tier==='ESCALATED'?cfg.lead:cfg.triage,link:cfg.ticketBase+encodeURIComponent(d.ticketRef),lines:['Journey '+d.tier+' · '+(d.score===null?'score unknown':'score '+d.score),'Review '+d.ticketRef+' with the support lead.'],mock:true};
}
function guard(p){return p===null||p?.mock===true&&[cfg.lead,cfg.triage].includes(p.destination)&&new RegExp('^https://crumb-till\\.test/tickets/[A-Za-z0-9_-]{1,100}$').test(p.link)&&Array.isArray(p.lines)&&p.lines.length===2&&p.lines.every(s=>typeof s==='string'&&!/[<>&\r\n]/.test(s));}
module.exports={prepare,guard};
