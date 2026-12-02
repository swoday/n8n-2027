'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {floor,hasNegation,refusalProximity}=require('../lib/suppression');
const {run}=require('../lib/engine');
const {MemoryRepository}=require('../lib/adapters');
const {scenario,quote}=require('./helpers');

function assertReviewOnly(queue){
 assert(!queue.some(row=>row.status==='prepared'&&['reply','chase'].includes(row.kind)));
 assert(queue.every(row=>['human','halted'].includes(row.status)),'Nothing is prepared or sent');
 assert(queue.every(row=>!row.draft),'No message draft is queued');
}
async function savedRefusal(body){
 const repository=new MemoryRepository();
 const otherQuote={...structuredClone(quote),quoteRef:'Q-1043'};
 const input=scenario(body,{quotes:[structuredClone(quote),otherQuote]});
 assert(hasNegation(body),'The shared reply guard recognises the contraction');
 assert(refusalProximity(body),'The proximity matcher itself recognises the refusal');
 assert(floor(input.inbound[0]).reasons.includes('OPT_OUT'),'The floor records an opt-out');
 let judgeCalls=0;
 const result=await run(input,{paused:'false',repository,judge:async()=>{judgeCalls++;return {suppress:false};}});
 assert.equal(result.ok,true);
 assert.equal(judgeCalls,0,'A floor suppression cannot be released by a judge');
 assert(result.quotes.every(q=>q.suppressed&&q.halted&&q.reasons.includes('OPT_OUT')));
 assert(result.quotes.every(q=>result.queue.some(row=>row.quoteRef===q.quoteRef&&row.kind==='review'&&row.status==='human')));
 assert.equal(result.draftGuards.length,0,'No reply or chase candidate is rendered');
 assertReviewOnly(result.queue);
 const saved=await repository.load();
 assert(saved.suppressions.some(row=>row.contactRef===quote.contactRef&&row.reasons.includes('OPT_OUT')),'The opt-out is persisted by contact');
 assert(saved.halts.some(row=>row.contactRef===quote.contactRef),'The halt is persisted by contact');
 assertReviewOnly(saved.queue);
 const freshQuote={...structuredClone(quote),quoteRef:'Q-1044'};
 const next=await run(scenario(undefined,{quotes:[freshQuote]}),{paused:'false',repository});
 assert.equal(next.ok,true);
 assert.equal(next.quotes.length,1);
 assert(next.quotes.every(q=>q.suppressed&&q.halted),'A fresh quote inherits the saved contact opt-out and halt');
 assert.equal(next.draftGuards.length,0);
 assertReviewOnly(next.queue);
 assertReviewOnly((await repository.load()).queue);
}

const refusals=[
 ['doesnt',"doesn't",'Our office doesnt want you to contact us again. What is the total price?'],
 ['arent',"aren't",'We arent interested in any calls from your office. What is the total price?'],
 ['couldnt',"couldn't",'We couldnt accept further calls from your office. What is the total price?'],
 ['havent',"haven't",'We havent agreed to any contact from your office. What is the total price?'],
 ['hadnt',"hadn't",'We hadnt agreed to further calls from your office. What is the total price?'],
 ['wasnt',"wasn't",'Our office wasnt interested in further contact. What is the total price?'],
 ['werent',"weren't",'We werent interested in further calls from your office. What is the total price?'],
 ['mustnt',"mustn't",'You mustnt contact our office again. What is the total price?']
];
for(const [plain,apostrophe,body] of refusals){
 for(const form of [plain,apostrophe,apostrophe.replace("'",'’')]){
  test(`C1a contraction refusal persists and blocks a fresh quote: ${form}`,()=>savedRefusal(body.replace(plain,form)));
 }
}

for(const body of [
 "Why doesn't the total include VAT? Please call me tomorrow.",
 "We haven't received the quote. Please email it tomorrow. What is the total price?"
])test(`C1a over-suppresses (safe): review only, suppression optional: ${body}`,async()=>{
 const repository=new MemoryRepository();
 const result=await run(scenario(body),{paused:'false',repository});
 assert.equal(result.ok,true);
 assert(result.queue.some(row=>row.kind==='review'&&row.status==='human'));
 assertReviewOnly(result.queue);
 assertReviewOnly((await repository.load()).queue);
});

test('C1a proximity negations retain every previous entry and append exactly the requested 16 strings in order',()=>{
 const previous=['no','not','never','dont',"don't",'do not','cannot',"can't",'cant','nothing','shouldnt',"shouldn't",'neednt',"needn't",'wouldnt',"wouldn't",'wont',"won't",'didnt',"didn't",'isnt',"isn't",'hasnt',"hasn't",'nor','without'];
 const added=['doesnt',"doesn't",'arent',"aren't",'couldnt',"couldn't",'havent',"haven't",'hadnt',"hadn't",'wasnt',"wasn't",'werent',"weren't",'mustnt',"mustn't"];
 const source=fs.readFileSync(path.join(__dirname,'../lib/suppression.js'),'utf8');
 const declaration=source.match(/const proximityNegations=\[(.*?)\]\.map\(proximityWords\);/);
 assert(declaration,'The proximity negations declaration is present');
 const entries=Array.from(declaration[1].matchAll(/'([^']*)'|"([^"]*)"/g),match=>match[1]??match[2]);
 assert.deepEqual(entries,[...previous,...added]);
 for(const word of [...previous,...added])assert(hasNegation(word),word);
});
