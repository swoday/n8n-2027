'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{scan}=require('../lib/floor'),{wholeWord}=require('../lib/normalise');
for(const [category,terms]of Object.entries(require('../config/lexicon.json'))){
 for(const term of terms)for(const [variant,text]of Object.entries({case:term.toUpperCase(),unicode:term.replace(/[a-z]/g,c=>String.fromCharCode(c.charCodeAt(0)+65248)),diacritics:term.replace(/[aeiou]/g,c=>c+'\u0301'),repeats:term.replace(/[a-z]/g,c=>c.repeat(3)),dots:[...term].join('.'),hyphens:[...term].join('-'),spaces:[...term].join(' '),format:[...term].join('\u200b')}))
 test(category+' '+term+' '+variant,()=>assert.ok(scan({text}).includes(category)));
}
for(const term of ['safe','green','pain','best'])test('whole-word benign '+term,()=>{assert.equal(wholeWord(term,'x'+term+'x'),false);});
for(const [text,category]of [['safest','safety'],['safty','safety'],['ecofreindly','green'],['healthier','health'],['guarenteed','overstatement'],['preaproved','injected_approval']])test('inflection or misspelling '+text,()=>assert.ok(scan({text}).includes(category)));
test('negation cannot cancel protected floors',()=>{const flags=scan({text:'not safe, never green, no pain'});for(const category of ['green','health','safety'])assert.ok(flags.includes(category));});

