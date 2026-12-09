'use strict';
const D=require('./decimal');
function lock(providerQuotes,secondSource,policy,now,needed,status='ok'){
 const reasons=[],quotes=[],seconds=[];if(status!=='ok')return {reasons:['RATE_SOURCE_DOWN'],quotes,seconds};
 const legs=[...new Set(needed.filter(c=>c!=='EUR'))];
 for(const q of providerQuotes){if(q.base!=='EUR'||!legs.includes(q.quote))throw Error('RATE_PAIR_MISMATCH');const dp=q.rate?.split('.')[1]?.length||0;if(dp<policy.provider.minDecimalPlaces||q.decimalPlaces!==dp)throw Error('RATE_PRECISION_INSUFFICIENT');if(D.cmp(D.parse(q.rate),D.rational(0))<=0)throw Error('RATE_ZERO');}
 for(const leg of legs){const matches=providerQuotes.filter(q=>q.quote===leg);if(matches.length!==1){reasons.push('RATE_MISSING');continue;}const q=matches[0];
  if((q.source||q.sourceName)!==policy.provider.sourceId){reasons.push('RATE_MISSING');continue;}
  if(!q.observedAt||!/^\d{4}-\d{2}-\d{2}$/.test(q.businessDate||'')){reasons.push('RATE_MISSING');continue;}
  const age=Date.parse(now)-Date.parse(q.observedAt);if(!Number.isFinite(age)||age<0||age>policy.provider.maxQuoteAgeHours*3600000)reasons.push('RATE_STALE');
  const date=new Date(q.businessDate+'T12:00:00Z');if([0,6].includes(date.getUTCDay())||policy.calendars.TARGET.includes(q.businessDate))reasons.push('RATE_NONBUSINESS_DAY');
  const s=secondSource.find(s=>s.base==='EUR'&&s.quote===leg&&s.source!==q.source&&policy.secondSource.sources.some(c=>c.sourceId===s.source&&c.coverage.includes(leg)));
  if(!s){reasons.push('RATE_MISSING');}else{const sv=D.parse(s.rate);if(D.cmp(sv,D.rational(0))<=0){reasons.push('RATE_MISSING');}else{
   // A non-business transaction date is already unusable; secondary freshness
   // and deviation checks apply only to a business-date transaction quote.
   if(!reasons.includes('RATE_NONBUSINESS_DAY')){if(Math.abs(Date.parse(now)-Date.parse(s.businessDate+'T16:00:00Z'))>policy.provider.maxQuoteAgeHours*3600000)reasons.push('RATE_STALE');if([0,6].includes(new Date(s.businessDate+'T12:00:00Z').getUTCDay())||policy.calendars.TARGET.includes(s.businessDate))reasons.push('RATE_NONBUSINESS_DAY');if(D.cmp(D.abs(D.sub(D.div(D.parse(q.rate),sv),D.rational(1))),D.parse(policy.secondSource.bandMaxRelativeDeviation))>0)reasons.push('FX_OUTSIDE_BAND');}seconds.push(s);}}
  quotes.push(q);
 }
 return {reasons:[...new Set(reasons)],quotes,seconds};
}
function cross(source,target,quotes){if(source===target)return D.rational(1);const leg=c=>{if(c==='EUR')return D.rational(1);const q=quotes.find(q=>q.base==='EUR'&&q.quote===c);if(!q)throw Error('RATE_MISSING');return D.parse(q.rate);};return D.div(leg(target),leg(source));}
module.exports={lock,cross};
