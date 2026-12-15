'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../lib/validate');
const { decide } = require('../lib/check');

const ENV = { BOOKING_CHECK_PAUSED: 'false' };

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
        label: 'Alex Taylor'
      }
    ],
    transcript_excerpt: ''
  };
}

function makeValidReschedule() {
  const base = makeValidBook();
  base.claim.action = 'RESCHEDULE';
  base.claim.old_booking_id = 'BK-0999';
  base.calendar_before = [
    {
      booking_id: 'BK-0999',
      service_id: 'SVC-CUT-45',
      resource_id: 'STAFF-01',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED',
      customer_ref: 'CUS-0001',
      label: 'Alex Taylor'
    }
  ];
  return base;
}

function makeValidCancel() {
  const base = makeValidBook();
  base.claim = {
    action: 'CANCEL',
    booking_id: 'BK-0999',
    old_booking_id: null,
    service_id: null,
    resource_id: null,
    start: null,
    urgency: 'ROUTINE',
    keep_old_until_confirmed: false,
    told_customer: null
  };
  base.calendar_before = [
    {
      booking_id: 'BK-0999',
      service_id: 'SVC-CUT-45',
      resource_id: 'STAFF-01',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED',
      customer_ref: 'CUS-0001',
      label: 'Alex Taylor'
    }
  ];
  base.calendar_after = [];
  return base;
}

function assertInvalid(input) {
  assert.deepEqual(validate(input), { ok: false });
  assert.deepEqual(decide(input, ENV), {
    spec_version: 'btc-1',
    decision: 'ALERT',
    reasons: ['INPUT_INVALID'],
    booking_id: null,
    human_required: true,
    actions_taken: []
  });
}

test('T024 validate: non-object null is INPUT_INVALID', () => assertInvalid(null));
test('T025 validate: array input is INPUT_INVALID', () => assertInvalid([]));
test('T026 validate: number input is INPUT_INVALID', () => assertInvalid(42));
test('T027 validate: string input is INPUT_INVALID', () => assertInvalid('btc-1'));
test('T028 validate: boolean input is INPUT_INVALID', () => assertInvalid(true));

test('T029 validate: missing top-level key is INPUT_INVALID', () => {
  const input = makeValidBook();
  delete input.transcript_excerpt;
  assertInvalid(input);
});

test('T030 validate: missing nested key is INPUT_INVALID', () => {
  const input = makeValidBook();
  delete input.claim.told_customer.service_id;
  assertInvalid(input);
});

test('T031 validate: extra top-level key is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.extra = 1;
  assertInvalid(input);
});

test('T032 validate: extra nested key is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.extra = true;
  assertInvalid(input);
});

test('T033 validate: own __proto__ via JSON.parse is INPUT_INVALID', () => {
  const raw = JSON.stringify(makeValidBook());
  const withProto = JSON.parse('{"__proto__":{"x":1},' + raw.slice(1));
  assertInvalid(withProto);
});

test('T034 validate: own constructor key is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.constructor = 'x';
  assertInvalid(input);
});

test('T035 validate: own prototype key is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.prototype = {};
  assertInvalid(input);
});

test('T036 validate: non-plain object via Object.create(null) is INPUT_INVALID', () => {
  const valid = makeValidBook();
  const nullProto = Object.assign(Object.create(null), valid);
  assertInvalid(nullProto);
});

test('T037 validate: urgent_max_hours string "4" is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.urgent_max_hours = '4';
  assertInvalid(input);
});

test('T038 validate: keep_old_until_confirmed string "true" is INPUT_INVALID', () => {
  const input = makeValidReschedule();
  input.claim.keep_old_until_confirmed = 'true';
  assertInvalid(input);
});

test('T039 validate: wrong enum case for action/urgency/status is INPUT_INVALID', () => {
  const a = makeValidBook();
  a.claim.action = 'book';
  assertInvalid(a);
  const b = makeValidBook();
  b.claim.urgency = 'routine';
  assertInvalid(b);
  const c = makeValidBook();
  c.calendar_after[0].status = 'confirmed';
  assertInvalid(c);
});

test('T040 validate: free-text service "intro class" is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services[0].service_id = 'intro class';
  input.claim.service_id = 'intro class';
  assertInvalid(input);
});

test('T041 validate: zero-width character in ID is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.booking_id = 'BK\u200B1001';
  assertInvalid(input);
});

test('T042 validate: full-width character in ID is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.resource_id = '\uFF33TAFF-01';
  assertInvalid(input);
});

test('T043 validate: trailing-space ID is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.booking_id = 'BK-1001 ';
  assertInvalid(input);
});

test('T044 validate: wrong spec_version is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.spec_version = 'btc-2';
  assertInvalid(input);
});

test('T045 validate: ID too short is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.booking_id = 'B';
  assertInvalid(input);
});

test('T046 validate: ID > 32 chars is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.booking_id = 'B' + '1'.repeat(32);
  assertInvalid(input);
});

test('T047 validate: lowercase ID is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.booking_id = 'bk-1001';
  assertInvalid(input);
});

test('T048 validate: wrong transcript_excerpt type is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.transcript_excerpt = null;
  assertInvalid(input);
});

test('T049 validate: transcript_excerpt > 2000 chars is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.transcript_excerpt = 'x'.repeat(2001);
  assertInvalid(input);
});

test('T063 validate: calendar entry end equal start is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_after[0].end = input.calendar_after[0].start;
  assertInvalid(input);
});

test('T064 validate: calendar entry end earlier than start by instant across offsets is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_after[0].start = '2026-12-17T10:00:00Z';
  input.calendar_after[0].end = '2026-12-17T10:30:00+01:00'; // 09:30Z < 10:00Z
  assertInvalid(input);
});

test('T065 validate: duplicate booking_id in calendar_before is INPUT_INVALID', () => {
  const input = makeValidBook();
  const entry = { ...input.calendar_after[0], booking_id: 'BK-0900' };
  input.calendar_before = [entry, { ...entry }];
  assertInvalid(input);
});

test('T066 validate: duplicate booking_id in calendar_after is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_after.push({ ...input.calendar_after[0] });
  assertInvalid(input);
});

test('T067 validate: duplicate service_id in business.services is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services.push({ service_id: 'SVC-CUT-45', duration_min: 30 });
  assertInvalid(input);
});

test('T068 validate: duplicate resource_id in business.resources is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.resources.push({ resource_id: 'STAFF-01' });
  assertInvalid(input);
});

test('T069 validate: calendar entry label 201 chars is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_after[0].label = 'a'.repeat(201);
  assertInvalid(input);
});

test('T070 validate: calendar entry label 200 chars is accepted', () => {
  const input = makeValidBook();
  input.calendar_after[0].label = 'a'.repeat(200);
  assert.deepEqual(validate(input), { ok: true });
});

test('T071 validate: unknown calendar entry status is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_after[0].status = 'PENDING';
  assertInvalid(input);
});

test('T072 validate: business.services empty is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services = [];
  assertInvalid(input);
});

test('T073 validate: business.services 101 items is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services = Array.from({ length: 101 }, (_, i) => ({
    service_id: `SVC-${String(i).padStart(3, '0')}`,
    duration_min: 30
  }));
  assertInvalid(input);
});

test('T074 validate: business.resources empty is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.resources = [];
  assertInvalid(input);
});

test('T075 validate: business.resources 51 items is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.resources = Array.from({ length: 51 }, (_, i) => ({
    resource_id: `STAFF-${String(i).padStart(2, '0')}`
  }));
  assertInvalid(input);
});

test('T076 validate: calendar_after 201 entries is INPUT_INVALID', () => {
  const input = makeValidBook();
  const base = input.calendar_after[0];
  input.calendar_after = Array.from({ length: 201 }, (_, i) => ({
    ...base,
    booking_id: `BK-${String(i + 1000)}`
  }));
  assertInvalid(input);
});

test('T077 validate: service duration_min 4 is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services[0].duration_min = 4;
  assertInvalid(input);
});

test('T078 validate: service duration_min 601 is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services[0].duration_min = 601;
  assertInvalid(input);
});

test('T079 validate: fractional service duration_min is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.services[0].duration_min = 45.5;
  assertInvalid(input);
});

test('T080 validate: urgent_max_hours 0 is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.urgent_max_hours = 0;
  assertInvalid(input);
});

test('T081 validate: urgent_max_hours 73 is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.urgent_max_hours = 73;
  assertInvalid(input);
});

test('T082 validate: fractional urgent_max_hours is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.business.urgent_max_hours = 4.5;
  assertInvalid(input);
});

test('T083 validate: calendar_before not array is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.calendar_before = {};
  assertInvalid(input);
});

test('T084 validate: BOOK with non-null old_booking_id is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.old_booking_id = 'BK-0999';
  assertInvalid(input);
});

test('T085 validate: BOOK with keep_old_until_confirmed true is INPUT_INVALID', () => {
  const input = makeValidBook();
  input.claim.keep_old_until_confirmed = true;
  assertInvalid(input);
});

for (const field of ['service_id', 'resource_id', 'start', 'told_customer']) {
  test(`T086 validate: BOOK with null claim.${field} is INPUT_INVALID`, () => {
    const input = makeValidBook();
    input.claim[field] = null;
    assertInvalid(input);
  });
}

test('T087 validate: RESCHEDULE with old_booking_id null is INPUT_INVALID', () => {
  const input = makeValidReschedule();
  input.claim.old_booking_id = null;
  assertInvalid(input);
});

test('T088 validate: RESCHEDULE with old_booking_id equal to booking_id is INPUT_INVALID', () => {
  const input = makeValidReschedule();
  input.claim.old_booking_id = input.claim.booking_id;
  assertInvalid(input);
});

for (const field of ['service_id', 'resource_id', 'start', 'told_customer']) {
  test(`T089 validate: RESCHEDULE with null claim.${field} is INPUT_INVALID`, () => {
    const input = makeValidReschedule();
    input.claim[field] = null;
    assertInvalid(input);
  });
}

for (const [field, val] of [
  ['old_booking_id', 'BK-0998'],
  ['service_id', 'SVC-CUT-45'],
  ['resource_id', 'STAFF-01'],
  ['start', '2026-12-17T10:00:00Z'],
  ['told_customer', { start: '2026-12-17T10:00:00Z', service_id: 'SVC-CUT-45' }]
]) {
  test(`T090 validate: CANCEL with non-null claim.${field} is INPUT_INVALID`, () => {
    const input = makeValidCancel();
    input.claim[field] = val;
    assertInvalid(input);
  });
}

test('T091 validate: CANCEL with urgency URGENT is INPUT_INVALID', () => {
  const input = makeValidCancel();
  input.claim.urgency = 'URGENT';
  assertInvalid(input);
});

test('T092 validate: CANCEL with keep_old_until_confirmed true is INPUT_INVALID', () => {
  const input = makeValidCancel();
  input.claim.keep_old_until_confirmed = true;
  assertInvalid(input);
});
