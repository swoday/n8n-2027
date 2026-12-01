// Applies the reviewed final-state wording (scripts/docs-final-state.json) to generated docs,
// so a rebuild reproduces the checked-in docs and cannot restore stale "review pending" text.
// Ops are either exact-line replacements ("from"/"to") or regex replacements ("re"/"to").
const fs=require('fs'),path=require('path');
const table=JSON.parse(fs.readFileSync(path.join(__dirname,'docs-final-state.json'),'utf8'));
module.exports=function finalize(file,text){
  for(const op of table[file]||[]){
    if(op.re){text=text.replace(new RegExp(op.re),()=>op.to);continue;}
    if(op.from!==op.to&&text.includes(op.to)&&!text.includes(op.from))continue;
    if(text.split(op.from).length!==2)throw Error('docs-final-state: anchor not found exactly once in '+file+': '+op.from.slice(0,80));
    text=text.replace(op.from,()=>op.to);
  }
  return text;
};
