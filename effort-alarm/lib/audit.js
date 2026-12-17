'use strict';
function canonical(value){
 if(value===null)return 'null';
 if(typeof value==='number'){if(!Number.isFinite(value))throw Error('nonfinite_audit_value');return JSON.stringify(value);}
 if(typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(v=>canonical(v===undefined?null:v)).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.keys(value).filter(k=>value[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 throw Error('unserializable_audit_value');
}
// Portable SHA-256: identical implementation runs in Node and embedded Code nodes.
function sha256(text){
 const bytes=new TextEncoder().encode(text),length=bytes.length,words=[],K=[],H=[];
 const prime=n=>{for(let j=2;j*j<=n;j++)if(n%j===0)return false;return true;};
 for(let n=2;K.length<64;n++)if(prime(n)){if(H.length<8)H.push((Math.sqrt(n)%1*4294967296)|0);K.push((Math.cbrt(n)%1*4294967296)|0);}
 for(let i=0;i<length;i++)words[i>>2]=(words[i>>2]||0)|(bytes[i]<<(24-(i%4)*8));
 words[length>>2]=(words[length>>2]||0)|(128<<(24-(length%4)*8));
 const count=(((length+9+63)>>6)<<4);while(words.length<count)words.push(0);
 words[count-2]=Math.floor(length/536870912);words[count-1]=(length*8)|0;
 const rotate=(x,n)=>(x>>>n)|(x<<(32-n));
 for(let i=0;i<count;i+=16){
  const w=words.slice(i,i+16);for(let t=16;t<64;t++){const a=w[t-15],b=w[t-2],s0=rotate(a,7)^rotate(a,18)^(a>>>3),s1=rotate(b,17)^rotate(b,19)^(b>>>10);w[t]=(w[t-16]+s0+w[t-7]+s1)|0;}
  let [a,b,c,d,e,f,g,h]=H;
  for(let t=0;t<64;t++){const s1=rotate(e,6)^rotate(e,11)^rotate(e,25),ch=(e&f)^(~e&g),x=(h+s1+ch+K[t]+w[t])|0,s0=rotate(a,2)^rotate(a,13)^rotate(a,22),maj=(a&b)^(a&c)^(b&c),y=(s0+maj)|0;h=g;g=f;f=e;e=(d+x)|0;d=c;c=b;b=a;a=(x+y)|0;}
  [a,b,c,d,e,f,g,h].forEach((v,j)=>H[j]=(H[j]+v)|0);
 }
 return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
}
const hash=value=>sha256(typeof value==='string'?value:canonical(value));
const genesis='0'.repeat(64);
function append(record,previousHash=genesis){const value={previousHash,record};return {...value,hash:hash(value)};}
function verify(records,head){
 let previous=genesis;for(const r of records){if(r.previousHash!==previous||r.hash!==hash({previousHash:r.previousHash,record:r.record}))return false;previous=r.hash;}
 return head===undefined||previous===head;
}
module.exports={canonical,sha256,hash,genesis,append,verify};
