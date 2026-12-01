'use strict';
const {sha256}=require('./privacy');
const {prepareRoutes}=require('./routing');
const {makeConfig,validInstant}=require('./config');
function checkMissedCheck(externalState,now,schedule={}){
 // This outside safety net pauses only on an explicit true. Unknown values
 // are recorded for a person and must never hide a missed check.
 const value=externalState?.paused,paused=value===true||value==='true';
 const opsRecords=paused||value===false||value==='false'?[]:[{label:'ops_unknown',reason:'invalid_external:paused'}];
 if(!externalState||!validInstant(externalState.lastPingAt)||!validInstant(now))return {findings:[],routeRecords:[],opsRecords,route:'ops_record',flags:[]};
 const interval=externalState.expectedIntervalMinutes??15,grace=externalState.graceMinutes??15;
 if(!Number.isFinite(interval)||interval<=0||!Number.isFinite(grace)||grace<0)return {findings:[],routeRecords:[],opsRecords,route:'ops_record',flags:[]};
 if(Date.parse(now)<Date.parse(externalState.lastPingAt)+(interval+grace)*60000)return {findings:[],routeRecords:[],opsRecords,route:opsRecords.length?'ops_record':'digest_only',flags:[]};
 const finding={ref:sha256('watchdog\0'+externalState.lastPingAt),flowRef:'watchdog',displayName:'Watchdog',label:'watchdog_missed_check',at:now};
 const config=makeConfig();const route=prepareRoutes([finding],config.approval,paused?'true':'false',schedule.routeHealth||{primary:'ok',fallback:'ok'});
 return {findings:[finding],routeRecords:route.records,opsRecords,route:route.route,flags:route.records.length?['external_monitor_alert']:[]};
}
module.exports={checkMissedCheck};
