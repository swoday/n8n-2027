'use strict';
// Static token grammar, exact integer arithmetic. No expression comes from input.
const TOKEN=/(?<![\p{L}\p{N}.,£$€])(?:£\s*([0-9]+)(?:\.([0-9]{2}))?|GBP\s*([0-9]+)(?:\.([0-9]{2}))?|([0-9]+)(?:\.([0-9]{2}))?\s+pounds|([0-9]+)p)(?![\p{L}\p{N}.,])/giu;
function parse(text){
 if(typeof text!=='string')return {amounts:[],unclassified:true};
 // A final sentence period is punctuation; a numeric decimal must have two places.
 const source=text.replace(/\.(?=\s|$)/g,'!');const amounts=[];let match;
 TOKEN.lastIndex=0;
 while((match=TOKEN.exec(source))){const whole=match[1]??match[3]??match[5]??match[7],fraction=match[2]??match[4]??match[6]??'00';if(whole.length>1&&whole.startsWith('0')||match[7]!==undefined&&Number(whole)>99)continue;const minor=match[7]!==undefined?Number(whole):Number(whole)*100+Number(fraction);amounts.push({raw:text.slice(match.index,match.index+match[0].length),index:match.index,end:match.index+match[0].length,minor:Number.isSafeInteger(minor)?minor:null,currency:'GBP'});}
 let residue=text;for(const a of [...amounts].reverse())residue=residue.slice(0,a.index)+' '.repeat(a.end-a.index)+residue.slice(a.end);
 return {amounts,unclassified:/\p{N}/u.test(residue),residue};
}
function value(text){const result=parse(text);return result.amounts.length===1&&!result.unclassified?result.amounts[0].minor:null;}
module.exports={parse,value};
