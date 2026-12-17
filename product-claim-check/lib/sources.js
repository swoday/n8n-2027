'use strict';
// Only exact source labels and these closed factual forms acquire coverage.
const labels={
 part_number:['part number','part'],load_capacity:['rated lifting capacity','rated load capacity','load capacity','rated capacity','capacity'],
 max_lift_height:['maximum lift height','max lift height'],min_saddle_height:['minimum saddle height','min saddle height'],handle_length:['lifting handle length','handle length','lifting handle'],
 weight:['unit weight','weight'],warranty:['manufacturer warranty','warranty'],min_height:['minimum closed height','minimum height','min height'],max_height:['maximum height','max height'],
 drive_size:['square drive size','drive size'],torque_min:['minimum torque setting','minimum torque'],torque_max:['maximum torque setting','maximum torque'],
 length:['overall wrench length','overall length','length'],width:['width'],depth:['depth'],height:['height'],drawer_count:['drawer count','drawers'],
 drawer_load:['drawer load','load per drawer','drawer load capacity'],material:['material','body'],box_contents:['box contents'],
 brightness:['brightness','light output'],runtime:['runtime','run time'],ingress_rating:['ingress rating','ip rating','rating'],cable_length:['cable length','charging cable length','mains cable length'],
 castors:['castors','castor count'],capacity:['capacity','volume'],diameter:['diameter'],max_pressure:['maximum pressure','max pressure'],hose_length:['hose length'],voltage:['voltage']
};
const plain=s=>s.trim().replace(/[.!]$/,'').replace(/\s+/g,' ');
const verbs=['has ','have ','is ','are ','measures ','reaches ','carries ','includes ','produces ','stands at ','takes ','covers ','holds ','supports ','uses ','ships with ','weighs ','lifts up to '];
function readable(l){
 if(l.readable!==true||typeof l.text!=='string'||!l.text.trim())return false;
 if(l.attribute==='box_contents')return Array.isArray(l.value)&&l.value.length>0&&l.value.every(v=>typeof v==='string'&&v.trim());
 if(['part_number','material','ingress_rating'].includes(l.attribute))return typeof l.value==='string'&&!!l.value.trim();
 return typeof l.value==='number'&&Number.isFinite(l.value)&&typeof l.unit==='string'&&!!l.unit.trim();
}
function strip(text,forms){
 for(const form of [...forms].sort((a,b)=>b.length-a.length))if(text.toLowerCase().startsWith(form.toLowerCase()))return {body:text.slice(form.length),form};
 return {body:text,form:''};
}
const aliases=l=>[...new Set([l.text.split(':')[0],...(labels[l.attribute]||[])])];
function numeric(tail,line){
 const m=tail.match(/^(-?\d+(?:\.\d+)?)\s*([A-Za-z]+)?(.*)$/);if(!m)return null;
 const src=plain(line.text.slice(line.text.indexOf(':')+1));
 const source=src.match(/^-?\d+(?:\.\d+)?\s*[A-Za-z]+(.*)$/);
 if(m[3].trim()&&m[3].trim()!==(source?.[1]||'').trim())return null;
 return {value:m[1],unit:m[2]||'count',kind:'quantity'};
}
function find(statement,bindings,pack,links={links:[]}){
 const claimBindings=[],uncoveredClaims=[],errors=[],products=pack.products.filter(p=>bindings.productRefs.includes(p.ref));
 let body=statement.text.trim().replace(/^(?:[-*•]|\d+\.)\s+/,'');
 if(statement.context?.table){
  const cells=body.split('|').slice(1,-1).map(x=>x.trim());
  if(cells.length===2)body=cells.join(': ');
  else if(cells.length===3&&products.length===1)body=cells[1]+': '+cells[2];
 }
 const add=(claim,p,line,parsed)=>claimBindings.push({claim,productRef:p.ref,sourceHash:p.sourceHash,line:{...line},...parsed,unit:parsed.unit??null});
 // Link-only assertions use the same local target authority as the closed check.
 if(products.length===1){
  const p=products[0],text=plain(body),names=[p.name,...p.aliases];
  const prefixes=['Product listing: ',...names.flatMap(n=>[n+' listing: ','The '+n+' listing: '])];
  const bare=strip(text,prefixes);
  const md=text.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  const url=bare.form?bare.body:md&&names.some(n=>n.toLowerCase()===md[1].toLowerCase())?md[2]:null;
  const target=(links.links||[]).find(l=>l.url===url||l.path===url);
  if(target&&[200,301,302].includes(target.status)&&target.finalProductRef){
   add(body,p,{ref:'link:'+target.ref,productRef:p.ref,attribute:'link_target',text:'Product listing: '+url,value:target.finalProductRef,unit:null,readable:true},{value:p.ref,kind:'literal'});
   return {claimBindings,uncoveredClaims,errors,pack,productRefs:bindings.productRefs};
  }
 }
 if(products.length===1){
  const p=products[0],names=[p.name,...p.aliases,p.ref];
  const subject=strip(body,names.flatMap(n=>['','The '].flatMap(a=>[a+n+' ',a+n+': ',a+n+' \u2014 '])));
  body=subject.body;
  if(subject.form){
   const part=body.match(/^\((?:part )?([A-Za-z0-9-]+)\)\s*/);
   if(part){
    const line=p.linesJson.find(l=>l.attribute==='part_number'&&readable(l));
    if(line)add(part[0],p,line,{value:part[1],kind:'literal'});else uncoveredClaims.push(part[0]);
    body=body.slice(part[0].length);
   }
  }else body=strip(body,['It ','They ','Its ','Their ']).body;
  const md=body.match(/^\[([^\]]+)\]\(([^)]+)\)\s*/);
  if(md&&names.some(n=>n.toLowerCase()===md[1].toLowerCase()))body=body.slice(md[0].length);
 }
 const starts=products.flatMap(p=>p.linesJson.filter(readable).flatMap(aliases)).concat(verbs);
 const boundary=s=>{
  let rest=s.trim();for(let i=0;i<3;i++)rest=strip(rest,['and ','its ','their ','a ','an ','the ']).body;
  return starts.some(a=>rest.toLowerCase().startsWith(a.toLowerCase()));
 };
 const parts=[];let current='';
 for(const token of body.split(/(;\s*|,\s*|\s+and\s+|\s+with\s+)/)){
  if(/^(?:;|,|\s+and|\s+with)/.test(token)){current+=token;continue;}
  const sep=current.match(/(;\s*|,\s*|\s+and\s+|\s+with\s+)$/);
  const contents=/^(?:has |have )?(?:box contents|includes |ships with )/i.test(current);
  if(sep&&(!contents||boundary(token))){parts.push(current.slice(0,-sep[0].length));current=token;}else current+=token;
 }
 if(current.trim())parts.push(current);
 for(const claim of parts){
  let found=false;
  for(const p of products){
   const names=[p.name,...p.aliases,p.ref];
   const subject=strip(plain(claim),names.flatMap(n=>['','The '].flatMap(a=>[a+n+' ',a+n+': '])));
   const verbal=strip(subject.body,verbs);
   let clause=verbal.body;for(let i=0;i<2;i++)clause=strip(clause,['its ','their ','the ','a ','an ']).body;
   for(const line of p.linesJson){
    if(!readable(line))continue;
    let parsed=null;
    for(const label of aliases(line).sort((a,b)=>b.length-a.length)){
     const lead=strip(clause,[label+': ',label+' ']);if(!lead.form)continue;
     const tail=strip(lead.body,['is ','are ','of ']).body;
     if(typeof line.value==='number')parsed=numeric(tail,line);
     else if(Array.isArray(line.value))parsed={value:tail.split(/,\s*|\s+and\s+/).map(x=>x.replace(/^and\s+/i,'').trim().toLowerCase()).filter(Boolean),kind:'box_contents'};
     else parsed={value:tail,kind:'literal'};
     if(parsed)break;
    }
    if(!parsed)for(const label of aliases(line)){
     const ending=' '+label;
     if(clause.toLowerCase().endsWith(ending.toLowerCase())){
      const value=clause.slice(0,-ending.length);
      if(typeof line.value==='number')parsed=numeric(value,line);
      else if(typeof line.value==='string')parsed={value,kind:'literal'};
     }
    }
    if(!parsed&&verbal.form==='weighs '&&line.attribute==='weight')parsed=numeric(clause,line);
    if(!parsed&&verbal.form==='lifts up to '&&line.attribute==='load_capacity')parsed=numeric(clause,line);
    const direct={produces:['brightness'],holds:['capacity'],supports:['load_capacity'],reaches:['max_lift_height','max_height'], 'stands at':['height'],uses:['voltage']};
    if(!parsed&&(direct[verbal.form.trim()]||[]).includes(line.attribute))parsed=numeric(clause,line);
    if(!parsed&&verbal.form==='measures '){
     const endings={width:[' wide'],depth:[' deep'],height:[' high'],length:[' long',' end to end']};
     for(const suffix of endings[line.attribute]||[])if(clause.endsWith(suffix))parsed=numeric(clause.slice(0,-suffix.length),line);
    }
    if(!parsed&&['includes ','ships with '].includes(verbal.form)&&line.attribute==='box_contents'){
     const items=clause.split(/,\s*|\s+and\s+/).map(x=>strip(x,['a ','an ','and ']).body);
     const values=items.map(item=>line.value.find(v=>plain(v).toLowerCase()===item.toLowerCase()||plain(v).replace(/^1x /,'').toLowerCase()===item.toLowerCase()));
     parsed={value:values.map((v,i)=>v||items[i]),kind:'inclusion'};
    }
    if(parsed){add(claim,p,line,parsed);found=true;break;}
   }
   if(found)break;
  }
  if(!found)uncoveredClaims.push(claim);
 }
 if(!claimBindings.length)errors.push('no_readable_evidence');
 return {claimBindings,uncoveredClaims,errors,pack,productRefs:bindings.productRefs};
}
module.exports={find};

