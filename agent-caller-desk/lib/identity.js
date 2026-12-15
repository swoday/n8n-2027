'use strict';
const {plain}=require('./schema');
function resolve(request,snapshot,envelope) {
 const e=envelope,contacts=Array.isArray(snapshot.contacts)?snapshot.contacts:[];
 const c=plain(e)?contacts.find(c=>c.ref===e.contactRef):null;
 const authenticated=!!(c&&e.transportAuthenticated===true&&e.firstPerson===true&&e.channel===request.channel&&c.channel===request.channel&&typeof e.verifiedSender==='string'&&e.verifiedSender===c.endpoint&&e.customerRef===c.customerRef&&(!request.claimedCustomerRef||request.claimedCustomerRef===c.customerRef)&&c.active===true&&c.priorChangeUncertain===false&&Number.isSafeInteger(c.contactVersion)&&c.contactVersion>0);
 return {customerRef:authenticated?c.customerRef:null,firstPerson:authenticated,authenticated,contactVersion:authenticated?c.contactVersion:null,contact:authenticated?c:null,reasons:authenticated?[]:['unverified_identity']};
}
module.exports={resolve};
