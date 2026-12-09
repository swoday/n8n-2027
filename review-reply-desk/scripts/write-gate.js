#!/usr/bin/env node
'use strict';
// Gate narrative is maintained with the implementation; never restore the old release bar.
const fs=require('node:fs');
const e=JSON.parse(fs.readFileSync('evidence/eval-results.json')),f=JSON.parse(fs.readFileSync('evidence/fresh-wording-results.json')),v=JSON.parse(fs.readFileSync('evidence/volume.json'));
if(!e.pass||!f.pass||!v.pass)throw Error('Gate requires passing safety and isolation evidence');
require('./write-docs').refresh();
const p='gate/05-evals.md',s=fs.readFileSync(p,'utf8');
if(!s.includes('safety-only')||!s.includes(`${e.summary.passed}/${e.summary.total}`)||!s.includes(`${f.clean5.released}/${f.clean5.total}`))throw Error('Update gate narrative to the current measurements before marking tests passed');
fs.writeFileSync(p,s.replace(/^Tests: .*$/m,'Tests: PASS'));
console.log('Refreshed measured rows; preserved the reviewed shrink policy and gate narrative.');
