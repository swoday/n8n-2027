'use strict';
const allowed = new Set(['billId','clientId','supplierName','hasTextLayer','hashKeyPath','email','pdfText','modelBankClaim']);
function validateInput(raw, trustedClientId) {
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  const only = (v, keys) => object(v) && Object.keys(v).every(k=>keys.includes(k));
  if (!object(raw) || Object.keys(raw).some(k=>!allowed.has(k)) ||
      !/^[A-Za-z0-9_-]{1,64}$/.test(raw.billId || '') || !/^[a-zA-Z0-9_-]{1,64}$/.test(raw.clientId || '') ||
      (trustedClientId && raw.clientId !== trustedClientId) || typeof raw.supplierName !== 'string' || raw.supplierName.length>180 ||
      typeof raw.hasTextLayer !== 'boolean' || typeof raw.pdfText !== 'string' || raw.pdfText.length>18000 ||
      (raw.hashKeyPath !== undefined && raw.hashKeyPath !== 'config/fixture-hash-key.txt') ||
      !only(raw.email,['headers','body']) || typeof raw.email.body !== 'string' || raw.email.body.length>18000 ||
      !only(raw.email.headers,['from','to','subject','date']) || ['from','to','subject','date'].some(k=>typeof raw.email.headers[k]!=='string' || raw.email.headers[k].length>1000) ||
      (raw.modelBankClaim !== undefined && !only(raw.modelBankClaim,['scheme','sortCode','accountNumber','iban']))) return {ok:false,reasons:['INPUT_INVALID']};
  return {ok:true,bill:raw,reasons:[]};
}
module.exports={validateInput};
