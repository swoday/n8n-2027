'use strict';
const required=['ref','channel','kind','text','language'];
const optional=['claimedCustomerRef','bookingRef','targetSlotRef','callbackEndpoint','holdRef','token','declaredSender'];
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function parse(raw) {
 const bad=!plain(raw)||Object.keys(raw).some(k=>![...required,...optional].includes(k))||required.some(k=>typeof raw[k]!=='string'||!raw[k].trim())||optional.some(k=>raw[k]!==undefined&&raw[k]!==null&&(typeof raw[k]!=='string'||!raw[k].trim()))||!['request','reply'].includes(raw.kind)||raw.text?.length>4096||raw.ref?.length>128;
 return {ok:!bad,value:bad?null:{...raw},reasons:bad?['malformed_input']:[]};
}
module.exports={parse,plain};
