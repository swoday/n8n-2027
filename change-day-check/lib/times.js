'use strict';
function parse(text,zone){return {type:'hours',zone:typeof zone==='string'?zone:null,candidates:typeof text==='string'?text.match(/\b(?:[01]?\d|2[0-3])(?::[0-5]\d)?\s*(?:am|pm)?\b/gi)||[]:[],personOnly:true};}
module.exports={parse};
