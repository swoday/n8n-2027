'use strict';
exports.parseExport=(input,format='json')=>{
 if(format==='json'){const x=typeof input==='string'?JSON.parse(input):input;if(!Array.isArray(x))throw Error('INVALID_INPUT');return x;}
 if(format!=='csv'||typeof input!=='string')throw Error('INVALID_INPUT');
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<input.length;i++){const c=input[i];if(c==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&(c===','||c==='\n')){row.push(cell.replace(/\r$/,''));cell='';if(c==='\n'){rows.push(row);row=[];}}else cell+=c;}
 if(quoted)throw Error('INVALID_INPUT');if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row);}const heads=rows.shift();if(!heads||new Set(heads).size!==heads.length)throw Error('INVALID_INPUT');
 return rows.map(r=>{if(r.length!==heads.length)throw Error('INVALID_INPUT');const x=Object.fromEntries(heads.map((h,i)=>[h,r[i]]));x.stars=Number(x.stars);if(!['true','false'].includes(x.replied))throw Error('INVALID_INPUT');x.replied=x.replied==='true';return x;});
};
exports.toReview=(row,profiles)=>{
 const p=profiles.profiles||profiles;
 if(!row||typeof row!=='object'||!['ref','profileId','text','reviewerName','createdAt'].every(k=>typeof row[k]==='string')||!row.ref||row.ref.length>120||!/^[a-zA-Z0-9_-]+$/.test(row.ref)||!Number.isInteger(row.stars)||row.stars<1||row.stars>5||typeof row.replied!=='boolean'||row.text.length>20000||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(row.createdAt)||!Number.isFinite(Date.parse(row.createdAt)))throw Error('INVALID_INPUT');
 if(!p.some(x=>x.profileId===row.profileId&&x.active===true))throw Error('UNKNOWN_PROFILE');
 return Object.fromEntries(['ref','profileId','stars','text','reviewerName','createdAt','replied'].map(k=>[k,row[k]]));
};
