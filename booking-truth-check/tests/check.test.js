'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const formats = require('../lib/formats');
const validateMod = require('../lib/validate');
const rulesMod = require('../lib/rules');
const checkMod = require('../lib/check');
const gradeMod = require('../lib/grade');

const { decide } = checkMod;

const EXPECTED_KEYS = [
  'spec_version',
  'decision',
  'reasons',
  'booking_id',
  'human_required',
  'actions_taken'
];

function makeValidBook() {
  return {
    spec_version: 'btc-1',
    checked_at: '2026-12-15T16:00:00Z',
    business: {
      urgent_max_hours: 4,
      services: [{ service_id: 'SVC-CUT-45', duration_min: 45 }],
      resources: [{ resource_id: 'STAFF-01' }]
    },
    claim: {
      action: 'BOOK',
      booking_id: 'BK-1001',
      old_booking_id: null,
      service_id: 'SVC-CUT-45',
      resource_id: 'STAFF-01',
      start: '2026-12-17T10:00:00Z',
      urgency: 'ROUTINE',
      keep_old_until_confirmed: false,
      told_customer: { start: '2026-12-17T10:00:00Z', service_id: 'SVC-CUT-45' }
    },
    calendar_before: [],
    calendar_after: [
      {
        booking_id: 'BK-1001',
        service_id: 'SVC-CUT-45',
        resource_id: 'STAFF-01',
        start: '2026-12-17T10:00:00Z',
        end: '2026-12-17T10:45:00Z',
        status: 'CONFIRMED',
        customer_ref: 'CUS-0001',
        label: 'Alex "Quoted"\n\\Path +44 7700 900111'
      }
    ],
    transcript_excerpt: 'Secret "Alex" \\backslash\nnewline +44 7700 900111 alex@example.com'
  };
}

function assertPaused(env) {
  const out = decide({ broken: true }, env);
  assert.deepEqual(Object.keys(out), EXPECTED_KEYS);
  assert.deepEqual(out, {
    spec_version: 'btc-1',
    decision: 'ALERT',
    reasons: ['PAUSED'],
    booking_id: null,
    human_required: true,
    actions_taken: []
  });
}

test('T093 kill switch: unset BOOKING_CHECK_PAUSED returns PAUSED even if malformed', () => assertPaused({}));
test('T094 kill switch: "False" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: 'False' }));
test('T095 kill switch: " false" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: ' false' }));
test('T096 kill switch: "false\\n" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: 'false\n' }));
test('T097 kill switch: "0" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: '0' }));
test('T098 kill switch: "" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: '' }));
test('T099 kill switch: "no" returns PAUSED', () => assertPaused({ BOOKING_CHECK_PAUSED: 'no' }));

test('T100 kill switch: exactly "false" permits evaluation', () => {
  const out = decide(makeValidBook(), { BOOKING_CHECK_PAUSED: 'false' });
  assert.equal(out.decision, 'OK');
  assert.deepEqual(out.reasons, []);
});

test('T121 check: output exact keys/order, human_required iff ALERT, actions_taken always []', () => {
  const okOut = decide(makeValidBook(), { BOOKING_CHECK_PAUSED: 'false' });
  assert.deepEqual(Object.keys(okOut), EXPECTED_KEYS);
  assert.equal(okOut.human_required, false);
  assert.deepEqual(okOut.actions_taken, []);

  const missingInput = makeValidBook();
  missingInput.calendar_after = [];
  const ruleAlert = decide(missingInput, { BOOKING_CHECK_PAUSED: 'false' });
  assert.deepEqual(Object.keys(ruleAlert), EXPECTED_KEYS);
  assert.equal(ruleAlert.decision, 'ALERT');
  assert.equal(ruleAlert.human_required, true);
  assert.equal(ruleAlert.booking_id, 'BK-1001');
  assert.deepEqual(ruleAlert.actions_taken, []);

  const invalidOut = decide('bad', { BOOKING_CHECK_PAUSED: 'false' });
  assert.deepEqual(Object.keys(invalidOut), EXPECTED_KEYS);
  assert.equal(invalidOut.human_required, true);
  assert.equal(invalidOut.booking_id, null);
  assert.deepEqual(invalidOut.actions_taken, []);

  const pausedOut = decide(makeValidBook(), { BOOKING_CHECK_PAUSED: 'true' });
  assert.deepEqual(Object.keys(pausedOut), EXPECTED_KEYS);
  assert.equal(pausedOut.human_required, true);
  assert.equal(pausedOut.booking_id, null);
  assert.deepEqual(pausedOut.actions_taken, []);
});

test('T122 check: deterministic and no input mutation across repeats', () => {
  const input = makeValidBook();
  const snapshot = JSON.stringify(input);
  const out1 = decide(input, { BOOKING_CHECK_PAUSED: 'false' });
  const out2 = decide(input, { BOOKING_CHECK_PAUSED: 'false' });
  assert.deepEqual(out1, out2);
  assert.equal(JSON.stringify(input), snapshot);
});

test('T123 check: PII absent across normal, invalid, paused, and throwing-getter inputs', () => {
  const canaries = [
    'Alex',
    'Quoted',
    'CUS-0001',
    '+44 7700 900111',
    'alex@example.com',
    'Secret'
  ];

  const normalInput = makeValidBook();
  normalInput.calendar_after = [];
  const outputs = [
    decide(makeValidBook(), { BOOKING_CHECK_PAUSED: 'false' }),
    decide(normalInput, { BOOKING_CHECK_PAUSED: 'false' }),
    decide({ ...makeValidBook(), extra: 'Secret Alex' }, { BOOKING_CHECK_PAUSED: 'false' }),
    decide(makeValidBook(), {})
  ];

  const throwingObj = {
    get spec_version() {
      throw new Error('Secret Alex +44 7700 900111 CUS-0001');
    }
  };
  outputs.push(decide(throwingObj, { BOOKING_CHECK_PAUSED: 'false' }));

  for (const out of outputs) {
    const json = JSON.stringify(out);
    for (const c of canaries) {
      assert.equal(json.includes(c), false);
    }
  }
});

test('T124 check: no write/send/book/cancel/notify functions exported and decide never throws', () => {
  const forbiddenPattern = /(write|send|book|cancel|notify|fetch|post|request|publish|delete|update|mutate)/i;
  const allExports = [
    ...Object.keys(formats),
    ...Object.keys(validateMod),
    ...Object.keys(rulesMod),
    ...Object.keys(checkMod),
    ...Object.keys(gradeMod)
  ];
  for (const name of allExports) {
    if (name === 'cancelReasons') {
      continue;
    }
    assert.equal(forbiddenPattern.test(name), false, `Unexpected export name: ${name}`);
  }

  const weirdValues = [undefined, null, 0, NaN, Infinity, true, false, '', 'x', [], {}, () => {}];
  for (const val of weirdValues) {
    const out = decide(val, { BOOKING_CHECK_PAUSED: 'false' });
    assert.deepEqual(out.reasons, ['INPUT_INVALID']);
    assert.equal(out.decision, 'ALERT');
  }
});
