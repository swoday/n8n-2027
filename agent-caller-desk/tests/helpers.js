'use strict';
const {mockStore}=require('../lib/adapters');
function seed(){return {register:{version:'mock-v1',updatedAt:'2026-12-15T08:00:00Z',hoursText:'Tuesday to Saturday 09:00-17:30.',servicePriceRegisterText:'Quotes are provided in studio after inspection.'},controls:{staffPaused:false},contacts:structuredClone(require('../fixtures/contacts.json')),bookings:structuredClone(require('../fixtures/bookings.json')),slots:structuredClone(require('../fixtures/slots.json'))};}
function input(patch={}){return {ref:'test-request',channel:'email',kind:'request',text:'Please move my booking to the new slot.',language:'en',claimedCustomerRef:'HT-C001',bookingRef:'HT-B001',targetSlotRef:'HT-S002',...patch};}
function envelope(channel='email'){return {transportAuthenticated:true,channel,verifiedSender:channel==='email'?'mina.patel@example.co.uk':channel==='text'?'07700 900101':'01632 960101',customerRef:'HT-C001',firstPerson:true,contactRef:channel==='email'?'HT-K001':channel==='text'?'HT-K002':'HT-K011'};}
function options(patch={}){return {store:mockStore(seed()),clock:()=>Date.parse('2026-12-16T10:00:00Z'),env:{AGENTDESK_PAUSED:'false'},trustedMockEnvelope:envelope(),...patch};}
const empty={holds:0,confirmations:0,releases:0};
module.exports={seed,input,envelope,options,empty};
