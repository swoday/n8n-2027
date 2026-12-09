'use strict';
const {hash}=require('./audit');
function renderText(record){return JSON.stringify(record).replace(/https?:\/\//gi,'[link removed] ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\[/g,'&#91;').replace(/\]/g,'&#93;');}
function open(partition,factRef,record){
 const key=hash([partition.clientRef,factRef]);
 if(!partition.alerts.has(key)||partition.alerts.get(key).closedAt)partition.alerts.set(key,{ref:'alert-'+key,clientRef:partition.clientRef,factRef,openedAt:record.observedAt,text:renderText({state:record.state,reasonCodes:record.reasonCodes,answerRedacted:record.answerRedacted||'',fallback:'a person will confirm that',scope:'fact'})});
 return partition.alerts.get(key).ref;
}
function count(partition,factRef){return [...partition.alerts.values()].filter(a=>a.factRef===factRef&&!a.closedAt).length;}
function close(partition,factRef,at){for(const a of partition.alerts.values())if(a.factRef===factRef)a.closedAt=at;}
module.exports={renderText,open,count,close};
