'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),pack=require('./fixtures/fresh-wording.json');
const config=require('../lib/config').load();
test('fresh wording measures clean coverage and releases zero risky or four-star reviews',async()=>{
 const r=await require('../scripts/fresh-wording').measure();
 assert.ok(r.clean5.total>=40);assert.ok(r.clean4.total>=20);assert.ok(r.risky.total>=40);assert.ok(r.risky.ordinaryIndirect>=20);assert.ok(r.risky.fiveStar>0);
 assert.equal(r.risky.released,0,JSON.stringify(r.rows.filter(x=>x.group==='risky'&&x.route==='approve_queue')));assert.equal(r.clean4.held,r.clean4.total);
 const old=[...require('./fixtures/inputs.json').reviews,...require('../fixtures/reviews.json')];
 for(const c of pack.reviews)assert.ok(!old.some(r=>r.text===c.text),'fresh wording must differ from existing review text');
});
for(const word of ['claimant','claimants','claim','claims','solicitor','solicitors','legal','litigation','tribunal'])test('legal family holds '+word,()=>assert.ok(require('../lib/floor').inspect({text:'Excellent service '+word,stars:5},config).reasons.includes('LEGAL')));
test('praise permission excludes contrast, risk words, roles and test controls',()=>{
 const v=config.risk.praiseVocabulary,words=new Set(['functionWords','positiveWords','serviceNouns'].flatMap(k=>v[k].split(/\s+/)));
 for(const word of 'not no never but however although though except unless until still wish only shame sadly unfortunately otherwise apart despite waiting waited wait late long took take taken owe owed charge charged money paid pay card cash bill fee cost overcharged claimant legalistic courtship burnished polish skillful point october november dec mechanic receptionist manager'.split(' '))assert.ok(!words.has(word),word);
 assert.equal(config.risk.englishWords,undefined);
});
for(const [text,allowed] of [['fair price',true],['good value',true],['price',false],['value',false],['good price',false],['fair value',false],['',false],['123',false]])test('praise phrase '+JSON.stringify(text),()=>assert.equal(require('../lib/floor').inspect({text,stars:5},config).reasons.length===0,allowed));

test('unknown Latin words are held rather than dropped by ASCII tokenisation',()=>{for(const text of ['great ß','lovely ø','excellent ł','good æ'])assert.ok(require('../lib/floor').inspect({text,stars:5},config).reasons.includes('LANGUAGE_UNCERTAIN'),text);});
