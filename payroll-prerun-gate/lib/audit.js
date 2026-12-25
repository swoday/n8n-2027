'use strict';
const N = require('./normalise'), { sha256 } = require('./sha256'), { validLabel } = require('./schema');
const fields = ['runRef','decision_at','status','reasons','gateEnabled','schemaVersion','sourceDigest','configDigest'];
const genesis = '0'.repeat(64), hashOK = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
function validEvent(v) {
  return N.object(v) && fields.every(k => N.own(v,k)) && N.token(v.runRef) !== null && (v.decision_at === null || N.timestamp(v.decision_at) !== null) && validLabel(v) && typeof v.gateEnabled === 'boolean' && (v.status !== 'READY_FOR_PAYROLL_SUBMIT' || v.gateEnabled === true && v.decision_at !== null) && v.schemaVersion === 'PPG-v1' && ['sourceDigest','configDigest'].every(k => typeof v[k] === 'string' && v[k].length > 0);
}
function eventOf(value) { const event = {}; for (const k of fields) event[k] = k === 'reasons' ? value[k].slice() : value[k]; return event; }
function append(event, previousHash = genesis) {
  if (!validEvent(event) || !hashOK(previousHash)) throw Error('invalid receipt data');
  const body = { ...eventOf(event), previousHash }; return { ...body, hash: sha256(N.canonical(body)) };
}
function verify(receipt) {
  try { if (!validEvent(receipt) || !hashOK(receipt.previousHash) || !hashOK(receipt.hash) || Object.keys(receipt).sort().join(',') !== [...fields,'previousHash','hash'].sort().join(',')) return false;
    return receipt.hash === append(eventOf(receipt),receipt.previousHash).hash;
  } catch { return false; }
}
function verifyChain(rows, head) { try { let prior = genesis; for (const row of rows) { if (!verify(row) || row.previousHash !== prior) return false; prior = row.hash; } return hashOK(head) && prior === head; } catch { return false; } }
module.exports = { append, verify, verifyChain, genesis, fields, eventOf, validEvent, canonical: N.canonical };
