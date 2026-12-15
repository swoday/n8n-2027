'use strict';
const config=require('../config/templates.json');
function prepare(decision,snapshot,booking) {
 if(decision.lane==='PREPARE_PUBLIC')return {text:config.disclosure+' '+(decision.field==='opening_hours'?snapshot.register.hoursText:snapshot.register.servicePriceRegisterText)};
 if(decision.lane==='PREPARE_OWN')return {text:config.disclosure+' '+booking.slotStart+' \u2014 '+booking.slotEnd};
 return null;
}
module.exports={prepare};
