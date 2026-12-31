'use strict';
function parseISO(value){
 if(typeof value!=='string')return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number),days=[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
 if(mo<1||mo>12||d<1||d>days[mo-1]||h>23||mi>59||s>59||Number(m[10]||0)>23||Number(m[11]||0)>59)return null;
 const t=Date.parse(value);return Number.isFinite(t)?t:null;
}
module.exports={parseISO};
