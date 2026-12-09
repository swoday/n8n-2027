'use strict';
const fs=require('node:fs');const path=require('node:path');
exports.load=(dir=path.join(__dirname,'../config'))=>{const config=Object.fromEntries(['profiles','facts','staff','templates','email-opt-outs','risk','judge'].map(name=>[name==='email-opt-outs'?'optOuts':name,JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'))]));config.safePhrases=config.facts.approvedVocabulary.safePhrases;return config;};
