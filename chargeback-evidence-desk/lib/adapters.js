'use strict';
const schema=require('./schema');
function enter(raw,registry=require('./channels').registry()){
 const {value,errors}=schema.validate(raw);
 return {value,errors,channelKnown:registry.some(c=>c.key===value.channel&&c.enabled===true&&c.entry_adapter==='single_entry')};
}
module.exports={enter};
