'use strict';
const {sha256}=require('./privacy');
const {TEMPLATE}=require('./config');
const ALERT_LABELS=new Set(['error','never_ran','stale','deactivated','watchdog_missed_check']);
function prepareRoutes(findings,approval,pauseValue,routeHealth={},template=TEMPLATE){
 const flags=[],records=[];const actionable=findings.filter(f=>ALERT_LABELS.has(f.label));
 const ops=findings.some(f=>['ops_unknown','config_cap'].includes(f.label));
 if(!actionable.length)return {route:ops?'ops_record':'digest_only',records,flags,suppressed:false};
 if(pauseValue!=='false')return {route:'suppressed',records,flags,suppressed:true};
 const approved=approval?.approved===true&&approval?.version==='1.0.0'&&approval?.approverRole==='Fenwick Plumbing office manager'&&/^\d{4}-\d{2}-\d{2}$/.test(approval?.approvedAt||'')&&approval?.templateHash===sha256(template)&&template===TEMPLATE;
 if(!approved)return {route:'ops_record',records,flags:['no_prepared_alert'],suppressed:false,opsUnknown:true,reason:'template_unapproved'};
 if(routeHealth.primary==='dead')flags.push('primary_dead');if(routeHealth.fallback==='dead')flags.push('fallback_dead');
 let route;if(routeHealth.primary==='ok')route='alert_prepared';else if(routeHealth.primary==='dead'&&routeHealth.fallback==='ok')route='fallback_alert_prepared';else return {route:'ops_record',records,flags:[...flags,'no_delivery_claimed'],suppressed:false,opsUnknown:true,reason:'routes_unavailable'};
 for(const f of actionable)records.push({ref:f.ref,flowRef:f.flowRef,label:f.label,at:f.at,route,reason:template.replace('{displayName}',f.displayName||'Watchdog').replace('{reason}',f.label).replace('{at}',f.at)});
 return {route,records,flags,suppressed:false};
}
module.exports={prepareRoutes,ALERT_LABELS};
