'use strict';
// Exact rationals throughout; ROUND_HALF_UP means ties away from zero.
function rational(n,d=1n){n=BigInt(n);d=BigInt(d);if(!d)throw Error('NUMERIC_GRAMMAR_INVALID');if(d<0n){n=-n;d=-d;}return {n,d};}
function parse(text,locale='en-GB'){
 if(typeof text!=='string'||text.length>120)throw Error('NUMERIC_GRAMMAR_INVALID');
 if(!locale&&/[,]/.test(text))throw Error('LOCALE_AMBIGUOUS');
 if(locale==='de-DE'){
  if(!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(text))throw Error('NUMERIC_GRAMMAR_INVALID');
  text=text.replace(/\./g,'').replace(',','.');
 }else if(locale&&!['en-GB','en-US'].includes(locale))throw Error('LOCALE_AMBIGUOUS');
 if(!/^-?\d+(?:\.\d+)?$/.test(text))throw Error('NUMERIC_GRAMMAR_INVALID');
 const negative=text.startsWith('-'),parts=text.replace(/^-/,'').split('.');
 return rational(BigInt(parts.join(''))*(negative?-1n:1n),10n**BigInt(parts[1]?.length||0));
}
const add=(a,b)=>rational(a.n*b.d+b.n*a.d,a.d*b.d);
const sub=(a,b)=>rational(a.n*b.d-b.n*a.d,a.d*b.d);
const mul=(a,b)=>rational(a.n*b.n,a.d*b.d);
const div=(a,b)=>rational(a.n*b.d,a.d*b.n);
const cmp=(a,b)=>a.n*b.d<b.n*a.d?-1:a.n*b.d>b.n*a.d?1:0;
const abs=a=>rational(a.n<0n?-a.n:a.n,a.d);
function quantize(a,minorUnits){if(!Number.isInteger(minorUnits)||minorUnits<0||minorUnits>6)throw Error('CURRENCY_CODE_NONCANONICAL');const n=a.n*10n**BigInt(minorUnits),sign=n<0n?-1n:1n,v=n*sign;return sign*(v/a.d+(v%a.d*2n>=a.d?1n:0n));}
const sumMinor=lines=>lines.reduce((n,x)=>n+BigInt(x),0n);
const sum=lines=>lines.reduce(add,rational(0));
module.exports={rational,parse,add,sub,mul,div,cmp,abs,quantize,sumMinor,sum};
