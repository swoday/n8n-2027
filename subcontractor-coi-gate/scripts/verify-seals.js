'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const pinned={
 'answer-key/cases.json':'fea7f781689b6eb9822469550f163ef6abd11a177c977c32f44ecea28501f58f',
 'answer-key/labels.json':'a22a5ffac961c44fa96262fc8eeed5a7e3aa54a4fb8cf0386ece97e88770d78f',
 'answer-key/schema.json':'98e7b21a3efeb2da9cbbfb593438fa09f65ce279c6f23de3f08836df23bd8ab9',
 'answer-key/seal.json':'fbc7dc7a6239d8aeb87932abbb1b919c169e0049ab71264d8538c4a08d9d6049'
};
function verifySeals(root=path.resolve(__dirname,'..')){
 const seal=JSON.parse(fs.readFileSync(path.join(root,'answer-key/seal.json'),'utf8')),checks=[];
 for(const [file,expected]of Object.entries({...seal.sha256,...pinned})){
  if(!/^(answer-key|config|fixtures\/dev)\/[a-zA-Z0-9./-]+\.json$/.test(file)||file.includes('..'))throw Error('seal_path');
  const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');checks.push({file,pass:actual===expected});
 }
 return {pass:checks.every(c=>c.pass),checked:checks.length,checks};
}
if(require.main===module){const env=Object.fromEntries(['COI_GATE_PAUSED','COI_JUDGE_PAUSED','COI_CARDS_PAUSED'].map(k=>[k,'true']));Object.assign(process.env,env);console.log('Switches '+JSON.stringify(env));try{const r=verifySeals();console.log(JSON.stringify(r,null,2));if(!r.pass)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={verifySeals};
