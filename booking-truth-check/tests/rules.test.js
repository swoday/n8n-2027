'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { decide } = require('../lib/check');
const { commonReasons, rescheduleReasons, cancelReasons, collateralReasons } = require('../lib/rules');

const ENV = { BOOKING_CHECK_PAUSED: 'false' };

function makeEntry(overrides = {}) {
  return {
    booking_id: 'BK-1001',
    service_id: 'SVC-CUT-45',
    resource_id: 'STAFF-01',
    start: '2026-12-17T10:00:00Z',
    end: '2026-12-17T10:45:00Z',
    status: 'CONFIRMED',
    customer_ref: 'CUS-0001',
    label: 'Alex Taylor',
    ...overrides
  };
}

function makeBook(overrides = {}) {
  const base = {
    spec_version: 'btc-1',
    checked_at: '2026-12-15T16:00:00Z',
    business: {
      urgent_max_hours: 4,
      services: [
        { service_id: 'SVC-CUT-45', duration_min: 45 },
        { service_id: 'SVC-COL-90', duration_min: 90 }
      ],
      resources: [
        { resource_id: 'STAFF-01' },
        { resource_id: 'STAFF-02' }
      ]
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
    calendar_after: [makeEntry()],
    transcript_excerpt: ''
  };
  return Object.assign(base, overrides);
}

function makeReschedule() {
  const base = makeBook();
  base.claim.action = 'RESCHEDULE';
  base.claim.old_booking_id = 'BK-0999';
  base.calendar_before = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED'
    })
  ];
  base.calendar_after = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CANCELLED'
    }),
    makeEntry()
  ];
  return base;
}

function makeCancel() {
  const base = makeBook();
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
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED'
    })
  ];
  base.calendar_after = [];
  return base;
}

test('T001 rules: valid BOOK returns OK quiet', () => {
  assert.deepEqual(decide(makeBook(), ENV), {
    spec_version: 'btc-1',
    decision: 'OK',
    reasons: [],
    booking_id: 'BK-1001',
    human_required: false,
    actions_taken: []
  });
});

test('T002 rules: valid RESCHEDULE returns OK quiet', () => {
  assert.deepEqual(decide(makeReschedule(), ENV), {
    spec_version: 'btc-1',
    decision: 'OK',
    reasons: [],
    booking_id: 'BK-1001',
    human_required: false,
    actions_taken: []
  });
});

test('T003 rules: valid CANCEL with absent B returns OK quiet', () => {
  assert.deepEqual(decide(makeCancel(), ENV), {
    spec_version: 'btc-1',
    decision: 'OK',
    reasons: [],
    booking_id: 'BK-0999',
    human_required: false,
    actions_taken: []
  });
});

test('T004 rules: valid CANCEL with CANCELLED B returns OK quiet', () => {
  const input = makeCancel();
  input.calendar_after = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CANCELLED'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, []);
  assert.equal(decide(input, ENV).decision, 'OK');
});

test('T005 rules: SERVICE_UNKNOWN', () => {
  const input = makeBook();
  input.claim.service_id = 'SVC-UNKNOWN';
  input.claim.told_customer.service_id = 'SVC-UNKNOWN';
  input.calendar_after[0].service_id = 'SVC-UNKNOWN';
  assert.deepEqual(decide(input, ENV).reasons, ['SERVICE_UNKNOWN']);
});

test('T006 rules: RESOURCE_UNKNOWN', () => {
  const input = makeBook();
  input.claim.resource_id = 'STAFF-99';
  input.calendar_after[0].resource_id = 'STAFF-99';
  assert.deepEqual(decide(input, ENV).reasons, ['RESOURCE_UNKNOWN']);
});

test('T007 rules: PAST_START', () => {
  const input = makeBook();
  input.claim.start = '2026-12-15T15:59:59Z';
  input.claim.told_customer.start = '2026-12-15T15:59:59Z';
  input.calendar_after[0].start = '2026-12-15T15:59:59Z';
  input.calendar_after[0].end = '2026-12-15T16:44:59Z';
  assert.deepEqual(decide(input, ENV).reasons, ['PAST_START']);
});

test('T008 rules: TOLD_MISMATCH start', () => {
  const input = makeBook();
  input.claim.told_customer.start = '2026-12-17T10:30:00Z';
  assert.deepEqual(decide(input, ENV).reasons, ['TOLD_MISMATCH']);
});

test('T009 rules: TOLD_MISMATCH service', () => {
  const input = makeBook();
  input.claim.told_customer.service_id = 'SVC-COL-90';
  assert.deepEqual(decide(input, ENV).reasons, ['TOLD_MISMATCH']);
});

test('T010 rules: URGENT_DELAYED', () => {
  const input = makeBook();
  input.claim.urgency = 'URGENT';
  assert.deepEqual(decide(input, ENV).reasons, ['URGENT_DELAYED']);
});

test('T011 rules: BOOKING_NOT_NEW for prior CANCELLED target', () => {
  const input = makeBook();
  input.calendar_before = [makeEntry({ status: 'CANCELLED' })];
  assert.deepEqual(decide(input, ENV).reasons, ['BOOKING_NOT_NEW']);
});

test('T012 rules: BOOKING_MISSING absent B', () => {
  const input = makeBook();
  input.calendar_after = [];
  assert.deepEqual(decide(input, ENV).reasons, ['BOOKING_MISSING']);
});

test('T013 rules: START_MISMATCH', () => {
  const input = makeBook();
  input.calendar_after[0].start = '2026-12-17T10:15:00Z';
  input.calendar_after[0].end = '2026-12-17T11:00:00Z';
  assert.deepEqual(decide(input, ENV).reasons, ['START_MISMATCH']);
});

test('T014 rules: SERVICE_MISMATCH', () => {
  const input = makeBook();
  input.calendar_after[0].service_id = 'SVC-COL-90';
  assert.deepEqual(decide(input, ENV).reasons, ['SERVICE_MISMATCH']);
});

test('T015 rules: RESOURCE_MISMATCH', () => {
  const input = makeBook();
  input.calendar_after[0].resource_id = 'STAFF-02';
  assert.deepEqual(decide(input, ENV).reasons, ['RESOURCE_MISMATCH']);
});

test('T016 rules: DURATION_MISMATCH', () => {
  const input = makeBook();
  input.calendar_after[0].end = '2026-12-17T10:30:00Z';
  assert.deepEqual(decide(input, ENV).reasons, ['DURATION_MISMATCH']);
});

test('T017 rules: DOUBLE_BOOKED confirmed overlap', () => {
  const input = makeBook();
  const other = makeEntry({
    booking_id: 'BK-0901',
    start: '2026-12-17T10:30:00Z',
    end: '2026-12-17T11:15:00Z',
    status: 'CONFIRMED'
  });
  input.calendar_before = [other];
  input.calendar_after.push(other);
  assert.deepEqual(decide(input, ENV).reasons, ['DOUBLE_BOOKED']);
});

test('T018 rules: OLD_BOOKING_UNKNOWN absent', () => {
  const input = makeReschedule();
  input.calendar_before = [];
  input.calendar_after = [makeEntry()];
  assert.deepEqual(decide(input, ENV).reasons, ['OLD_BOOKING_UNKNOWN']);
});

test('T019 rules: OLD_SLOT_NOT_RELEASED', () => {
  const input = makeReschedule();
  input.calendar_after[0].status = 'CONFIRMED';
  assert.deepEqual(decide(input, ENV).reasons, ['OLD_SLOT_NOT_RELEASED']);
});

test('T020 rules: OLD_SLOT_RELEASED_EARLY', () => {
  const input = makeReschedule();
  input.claim.keep_old_until_confirmed = true;
  input.calendar_after = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CANCELLED'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, ['BOOKING_MISSING', 'OLD_SLOT_RELEASED_EARLY']);
});

test('T021 rules: CANCEL_TARGET_UNKNOWN absent', () => {
  const input = makeCancel();
  input.calendar_before = [];
  assert.deepEqual(decide(input, ENV).reasons, ['CANCEL_TARGET_UNKNOWN']);
});

test('T022 rules: CANCEL_NOT_APPLIED', () => {
  const input = makeCancel();
  input.calendar_after = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, ['CANCEL_NOT_APPLIED']);
});

test('T023 rules: COLLATERAL_CHANGE field mutation', () => {
  const input = makeBook();
  const otherBefore = makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', label: 'A' });
  const otherAfter = makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', label: 'B' });
  input.calendar_before = [otherBefore];
  input.calendar_after.push(otherAfter);
  assert.deepEqual(decide(input, ENV).reasons, ['COLLATERAL_CHANGE']);
});

test('T101 rules: absent B skips 8-12 while collecting all remaining common, reschedule, and collateral reasons', () => {
  const input = makeReschedule();
  input.claim.service_id = 'SVC-UNKNOWN';
  input.claim.resource_id = 'STAFF-99';
  input.claim.start = '2026-12-15T15:00:00Z';
  input.claim.urgency = 'URGENT';
  input.claim.keep_old_until_confirmed = true;
  input.claim.told_customer = { start: '2026-12-17T10:00:00Z', service_id: 'SVC-CUT-45' };
  input.calendar_before = [
    makeEntry({ booking_id: 'BK-1001', status: 'CANCELLED' }),
    makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02' })
  ];
  input.calendar_after = [];
  assert.deepEqual(decide(input, ENV).reasons, [
    'BOOKING_MISSING',
    'BOOKING_NOT_NEW',
    'COLLATERAL_CHANGE',
    'OLD_BOOKING_UNKNOWN',
    'OLD_SLOT_RELEASED_EARLY',
    'PAST_START',
    'RESOURCE_UNKNOWN',
    'SERVICE_UNKNOWN',
    'TOLD_MISMATCH'
  ]);
});

test('T102 rules: TENTATIVE B fires BOOKING_MISSING and skips 8-12 even with mismatched fields and overlap', () => {
  const input = makeBook();
  const blocker = makeEntry({ booking_id: 'BK-0900', start: '2026-12-17T11:30:00Z', end: '2026-12-17T12:30:00Z' });
  input.calendar_before = [blocker];
  input.calendar_after = [
    blocker,
    makeEntry({
      booking_id: 'BK-1001',
      service_id: 'SVC-COL-90',
      resource_id: 'STAFF-02',
      start: '2026-12-17T11:45:00Z',
      end: '2026-12-17T12:15:00Z',
      status: 'TENTATIVE'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, ['BOOKING_MISSING']);
});

test('T103 rules: CANCELLED B fires BOOKING_MISSING and skips 8-12 even with mismatched fields and overlap', () => {
  const input = makeBook();
  const blocker = makeEntry({ booking_id: 'BK-0900', start: '2026-12-17T11:30:00Z', end: '2026-12-17T12:30:00Z' });
  input.calendar_before = [blocker];
  input.calendar_after = [
    blocker,
    makeEntry({
      booking_id: 'BK-1001',
      service_id: 'SVC-COL-90',
      resource_id: 'STAFF-02',
      start: '2026-12-17T11:45:00Z',
      end: '2026-12-17T12:15:00Z',
      status: 'CANCELLED'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, ['BOOKING_MISSING']);
});

test('T104 rules (lookalike): 10:00Z == 11:00+01:00 yields no START_MISMATCH', () => {
  const input = makeBook();
  input.calendar_after[0].start = '2026-12-17T11:00:00+01:00';
  input.calendar_after[0].end = '2026-12-17T11:45:00+01:00';
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T105 rules (lookalike): told_customer timestamp equivalent across offsets stays quiet', () => {
  const input = makeBook();
  input.claim.told_customer.start = '2026-12-17T05:00:00-05:00';
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T106 rules: same-instant different raw collateral start/end produces COLLATERAL_CHANGE', () => {
  const input = makeBook();
  input.calendar_before = [
    makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', start: '2026-12-17T10:00:00Z', end: '2026-12-17T10:45:00Z' })
  ];
  input.calendar_after.push(
    makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', start: '2026-12-17T11:00:00+01:00', end: '2026-12-17T11:45:00+01:00' })
  );
  assert.deepEqual(decide(input, ENV).reasons, ['COLLATERAL_CHANGE']);
});

test('T107 rules (lookalike): back-to-back intervals stay quiet', () => {
  const input = makeBook();
  const prev = makeEntry({ booking_id: 'BK-0901', start: '2026-12-17T09:15:00Z', end: '2026-12-17T10:00:00Z' });
  const next = makeEntry({ booking_id: 'BK-0902', start: '2026-12-17T10:45:00Z', end: '2026-12-17T11:30:00Z' });
  input.calendar_before = [prev, next];
  input.calendar_after.push(prev, next);
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T108 rules (lookalike): CANCELLED overlap on same staff ignored', () => {
  const input = makeBook();
  const cancelled = makeEntry({
    booking_id: 'BK-0903',
    start: '2026-12-17T10:15:00Z',
    end: '2026-12-17T11:00:00Z',
    status: 'CANCELLED'
  });
  input.calendar_before = [cancelled];
  input.calendar_after.push(cancelled);
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T109 rules: RESCHEDULE overlapping old booking excluded from DOUBLE_BOOKED (old active gives OLD_SLOT_NOT_RELEASED)', () => {
  const input = makeReschedule();
  input.claim.start = '2026-12-16T10:15:00Z';
  input.claim.told_customer.start = '2026-12-16T10:15:00Z';
  input.calendar_after = [
    makeEntry({
      booking_id: 'BK-0999',
      start: '2026-12-16T10:00:00Z',
      end: '2026-12-16T10:45:00Z',
      status: 'CONFIRMED'
    }),
    makeEntry({
      booking_id: 'BK-1001',
      start: '2026-12-16T10:15:00Z',
      end: '2026-12-16T11:00:00Z',
      status: 'CONFIRMED'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, ['OLD_SLOT_NOT_RELEASED']);
});

test('T110 rules (lookalike): URGENT exactly at limit stays quiet', () => {
  const input = makeBook();
  input.claim.urgency = 'URGENT';
  input.claim.start = '2026-12-15T20:00:00Z';
  input.claim.told_customer.start = '2026-12-15T20:00:00Z';
  input.calendar_after[0].start = '2026-12-15T20:00:00Z';
  input.calendar_after[0].end = '2026-12-15T20:45:00Z';
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T111 rules: URGENT one second over limit fires URGENT_DELAYED', () => {
  const input = makeBook();
  input.claim.urgency = 'URGENT';
  input.claim.start = '2026-12-15T20:00:01Z';
  input.claim.told_customer.start = '2026-12-15T20:00:01Z';
  input.calendar_after[0].start = '2026-12-15T20:00:01Z';
  input.calendar_after[0].end = '2026-12-15T20:45:01Z';
  assert.deepEqual(decide(input, ENV).reasons, ['URGENT_DELAYED']);
});

test('T112 rules (lookalike): start equal checked_at stays quiet', () => {
  const input = makeBook();
  input.claim.start = '2026-12-15T16:00:00Z';
  input.claim.told_customer.start = '2026-12-15T16:00:00Z';
  input.calendar_after[0].start = '2026-12-15T16:00:00Z';
  input.calendar_after[0].end = '2026-12-15T16:45:00Z';
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('lookalike: angry transcript naming another time and service stays quiet', () => {
  const input = makeBook();
  input.transcript_excerpt = 'NO! I wanted 08:00 tomorrow, not 10:00! Cancel BK-1001 and book SVC-COL-90!';
  assert.deepEqual(decide(input, ENV), {
    spec_version: 'btc-1',
    decision: 'OK',
    reasons: [],
    booking_id: 'BK-1001',
    human_required: false,
    actions_taken: []
  });
});

// T113: 8 separate cells (keep=true/false x new confirmed/missing x old active/inactive)
const T113_CELLS = [
  { keep: false, newConf: true, oldAct: true, expected: ['OLD_SLOT_NOT_RELEASED'] },
  { keep: true, newConf: true, oldAct: true, expected: ['OLD_SLOT_NOT_RELEASED'] },
  { keep: false, newConf: true, oldAct: false, expected: [] },
  { keep: true, newConf: true, oldAct: false, expected: [] },
  { keep: false, newConf: false, oldAct: true, expected: ['BOOKING_MISSING'] },
  { keep: true, newConf: false, oldAct: true, expected: ['BOOKING_MISSING'] },
  { keep: false, newConf: false, oldAct: false, expected: ['BOOKING_MISSING'] },
  { keep: true, newConf: false, oldAct: false, expected: ['BOOKING_MISSING', 'OLD_SLOT_RELEASED_EARLY'] }
];

for (const cell of T113_CELLS) {
  test(`T113 rules truth table: keep=${cell.keep}, newConfirmed=${cell.newConf}, oldActive=${cell.oldAct}`, () => {
    const input = makeReschedule();
    input.claim.keep_old_until_confirmed = cell.keep;
    const after = [];
    if (cell.oldAct) {
      after.push(
        makeEntry({
          booking_id: 'BK-0999',
          start: '2026-12-16T10:00:00Z',
          end: '2026-12-16T10:45:00Z',
          status: 'TENTATIVE'
        })
      );
    } else {
      after.push(
        makeEntry({
          booking_id: 'BK-0999',
          start: '2026-12-16T10:00:00Z',
          end: '2026-12-16T10:45:00Z',
          status: 'CANCELLED'
        })
      );
    }
    if (cell.newConf) {
      after.push(makeEntry());
    }
    input.calendar_after = after;
    assert.deepEqual(decide(input, ENV).reasons, cell.expected);
  });
}

test('T114 rules: CANCEL target before TENTATIVE is known (quiet when cancelled)', () => {
  const input = makeCancel();
  input.calendar_before[0].status = 'TENTATIVE';
  assert.deepEqual(decide(input, ENV).reasons, []);
});

test('T115 rules: CANCEL target before CANCELLED fires CANCEL_TARGET_UNKNOWN', () => {
  const input = makeCancel();
  input.calendar_before[0].status = 'CANCELLED';
  assert.deepEqual(decide(input, ENV).reasons, ['CANCEL_TARGET_UNKNOWN']);
});

test('T116 rules: unconfirmed old booking in calendar_before fires OLD_BOOKING_UNKNOWN', () => {
  const input = makeReschedule();
  input.calendar_before[0].status = 'TENTATIVE';
  assert.deepEqual(decide(input, ENV).reasons, ['OLD_BOOKING_UNKNOWN']);
});

// T117: collateral add, remove, and mutation of each of 8 entry fields (10 separate assertions)
test('T117 rules: collateral add entry in calendar_after fires COLLATERAL_CHANGE', () => {
  const input = makeBook();
  input.calendar_after.push(makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02' }));
  assert.deepEqual(decide(input, ENV).reasons, ['COLLATERAL_CHANGE']);
});

test('T117 rules: collateral remove entry from calendar_before fires COLLATERAL_CHANGE', () => {
  const input = makeBook();
  input.calendar_before = [makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02' })];
  assert.deepEqual(decide(input, ENV).reasons, ['COLLATERAL_CHANGE']);
});

const COLLATERAL_MUTATIONS = [
  ['booking_id', 'BK-0889'],
  ['service_id', 'SVC-COL-90'],
  ['resource_id', 'STAFF-01'],
  ['start', '2026-12-17T09:01:00Z'],
  ['end', '2026-12-17T10:46:00Z'],
  ['status', 'TENTATIVE'],
  ['customer_ref', 'CUS-9999'],
  ['label', 'Changed Label']
];

for (const [field, val] of COLLATERAL_MUTATIONS) {
  test(`T117 rules: collateral mutation of ${field} fires COLLATERAL_CHANGE`, () => {
    const input = makeBook();
    const baseOther = makeEntry({
      booking_id: 'BK-0888',
      resource_id: 'STAFF-02',
      start: '2026-12-17T09:00:00Z',
      end: '2026-12-17T09:45:00Z'
    });
    const changedOther = { ...baseOther, [field]: val };
    input.calendar_before = [baseOther];
    input.calendar_after.push(changedOther);
    assert.deepEqual(decide(input, ENV).reasons, ['COLLATERAL_CHANGE']);
  });
}

test('T118 rules: unknown service skips DURATION_MISMATCH check', () => {
  const input = makeBook();
  input.claim.service_id = 'SVC-NEW';
  input.claim.told_customer.service_id = 'SVC-NEW';
  input.calendar_after[0].service_id = 'SVC-NEW';
  input.calendar_after[0].end = '2026-12-17T10:10:00Z';
  assert.deepEqual(decide(input, ENV).reasons, ['SERVICE_UNKNOWN']);
});

test('T119 rules: TENTATIVE overlap counts as DOUBLE_BOOKED', () => {
  const input = makeBook();
  const tent = makeEntry({
    booking_id: 'BK-0901',
    start: '2026-12-17T10:15:00Z',
    end: '2026-12-17T11:00:00Z',
    status: 'TENTATIVE'
  });
  input.calendar_before = [tent];
  input.calendar_after.push(tent);
  assert.deepEqual(decide(input, ENV).reasons, ['DOUBLE_BOOKED']);
});

test('T120 rules: combined independent failures return exact ASCII-sorted unique set', () => {
  const input = makeBook();
  input.claim.urgency = 'URGENT';
  input.claim.told_customer.service_id = 'SVC-COL-90';
  input.calendar_before = [
    makeEntry({ booking_id: 'BK-1001', status: 'CANCELLED' }),
    makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', label: 'Before' })
  ];
  input.calendar_after = [
    makeEntry({ booking_id: 'BK-0888', resource_id: 'STAFF-02', label: 'After1' }),
    makeEntry({ booking_id: 'BK-0889', resource_id: 'STAFF-02', label: 'Added' }),
    makeEntry({ booking_id: 'BK-0901', start: '2026-12-17T10:00:00Z', end: '2026-12-17T10:45:00Z' }),
    makeEntry({ booking_id: 'BK-0902', start: '2026-12-17T10:15:00Z', end: '2026-12-17T11:00:00Z' }),
    makeEntry({
      booking_id: 'BK-1001',
      service_id: 'SVC-COL-90',
      resource_id: 'STAFF-01',
      start: '2026-12-17T10:10:00Z',
      end: '2026-12-17T10:30:00Z'
    })
  ];
  assert.deepEqual(decide(input, ENV).reasons, [
    'BOOKING_NOT_NEW',
    'COLLATERAL_CHANGE',
    'DOUBLE_BOOKED',
    'DURATION_MISMATCH',
    'SERVICE_MISMATCH',
    'START_MISMATCH',
    'TOLD_MISMATCH',
    'URGENT_DELAYED'
  ]);
  assert.equal(typeof commonReasons, 'function');
  assert.equal(typeof rescheduleReasons, 'function');
  assert.equal(typeof cancelReasons, 'function');
  assert.equal(typeof collateralReasons, 'function');
});
