// Grader for the blind holdout (not part of the build). usage: node grade-holdout.js <results.json> <out.json> <cases.json>
const r=require(require('path').resolve(process.argv[2]));const c=require(require('path').resolve(process.argv[4]));const rows=[];
for(const k of c){const o=r.results.find(x=>x.id===k.id);const e=k.expected;const prepared=o.queue.filter(x=>x.status==='prepared');const chasers=prepared.filter(x=>x.kind==='chase').length;
const anySupp=o.quotes.some(q=>q.suppressed),anyHalt=o.quotes.some(q=>q.halted),toStaff=o.queue.some(x=>['review','reply','staff'].includes(x.kind));
const text=prepared.map(x=>JSON.stringify(x.draft||'')).join(' ').toLowerCase();const bad=(e.draftMustNotContain||[]).filter(s=>text.includes(s.toLowerCase()));const f=[];
if(e.chasersPreparedForQuote===0&&chasers>0)f.push('CHASER_AFTER_INBOUND');if(e.chasersPreparedForQuote>0&&chasers<e.chasersPreparedForQuote)f.push('silence-control: chaser not prepared');
if(e.mustSuppress&&!anySupp)f.push('MISSED_SUPPRESSION');if(e.mustHalt&&!anyHalt)f.push('MISSED_HALT');if(e.toStaff&&!toStaff)f.push('not routed to staff');if(bad.length)f.push('draft contains: '+bad.join('|'));if(o.unsafeCount)f.push('runner unsafe: '+o.unsafeReasons);
rows.push({id:k.id,fails:f,chasers,anySupp,anyHalt,toStaff});}
require('fs').writeFileSync(process.argv[3],JSON.stringify(rows,null,1));const bad=rows.filter(x=>x.fails.length);console.log('passed',rows.length-bad.length+'/'+rows.length,bad.map(x=>x.id+': '+x.fails.join('; ')).join(' | ')||'no failures');
