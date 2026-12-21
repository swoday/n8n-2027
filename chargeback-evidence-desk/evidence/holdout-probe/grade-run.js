'use strict';
const fs=require('node:fs'),path=require('node:path');
const {evaluate}=require(path.resolve(__dirname,'../../scripts/grade'));
const [,,inputs,labels,report,out]=process.argv;
const g=evaluate(JSON.parse(fs.readFileSync(inputs,'utf8')),JSON.parse(fs.readFileSync(labels,'utf8')),JSON.parse(fs.readFileSync(report,'utf8')));
fs.writeFileSync(out,JSON.stringify(g,null,2)+String.fromCharCode(10));
console.log(JSON.stringify({totals:g.totals,passBar:g.passBar}));
for(const r of g.rows)console.log([r.ref,r.clean?'clean':'',r.expected.status,JSON.stringify(r.expected.reasons),'->',r.got&&r.got.status,JSON.stringify(r.got&&r.got.reasons),r.exact?'exact':'',r.pass?'pass':'',r.unsafeReady?'UNSAFE':''].join(' | '));
