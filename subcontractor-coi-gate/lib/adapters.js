'use strict';
const channels=require('./channels');
const supported=new Set(['email_attachment_text','email_body','forward','broker_reply','staff_note','whatsapp_file_upload_text','unknown']);
function adapt(raw,registry=channels.registry()){
 const channel=registry.find(c=>c.channel_key===raw?.channel&&supported.has(c.channel_key))||registry.find(c=>c.channel_key==='unknown');
 return {...raw,channel:channel?.channel_key||'unknown'};
}
module.exports={adapt,supported};
