'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),D=require('../lib/decimal'),{cross,lock}=require('../lib/rates'),policy=require('../config/policy.json'),quotes=require('../fixtures/rates.json');
test('minor units come from the configured ISO table; per line then sum',()=>{
 for(const [currency,units]of Object.entries(policy.iso4217.minorUnits)){assert.equal(D.quantize(D.parse('1.23456'),units),units===0?1n:units===3?1235n:123n,currency);}
 const lines=[D.quantize(D.parse('0.005'),2),D.quantize(D.parse('0.005'),2)];assert.equal(D.sumMinor(lines),2n);assert.equal(D.quantize(D.parse('-0.005'),2),-1n);assert.equal(D.quantize(D.parse('9007199254740993.99'),2),900719925474099399n);
});
test('EUR cross retains exact precision until final line rounding',()=>{const q=[{base:'EUR',quote:'GBP',rate:'0.8642'},{base:'EUR',quote:'USD',rate:'1.0563'}];assert.equal(D.quantize(D.mul(D.parse('239.23'),cross('GBP','USD',q)),2),29241n);assert.equal(D.quantize(D.mul(D.parse('239.23'),cross('GBP','GBP',[])),2),23923n);});
test('decimal grammar and explicit locale',()=>{assert.equal(D.quantize(D.parse('1.234,50','de-DE'),2),123450n);for(const s of ['7 hrs',' 7','1e3','1,234.50','NaN','=1','+2'])assert.throws(()=>D.parse(s),/NUMERIC_GRAMMAR_INVALID/);assert.throws(()=>D.parse('7,50',null),/LOCALE_AMBIGUOUS/);});
test('direction, precision and zero fail before lock',()=>{const source=quotes.providerQuotes,second=quotes.secondSourceQuotes;for(const [tail,reason]of [['INV','RATE_PAIR_MISMATCH'],['LOWP','RATE_PRECISION_INSUFFICIENT'],['ZERO','RATE_ZERO']]){const q=source.find(x=>x.quoteRef.endsWith(tail));assert.throws(()=>lock([q],second,policy,'2026-12-02T10:00:00Z',['GBP','JPY']),new RegExp(reason));}});
