'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { decide } = require('../lib/gate');
const formatsMod = require('../lib/formats');
const validateMod = require('../lib/validate');
const slotsMod = require('../lib/slots');
const gateMod = require('../lib/gate');
const gradeMod = require('../lib/grade');
const {
  UNPAUSED_ENV,
  makeTemplate,
  makeCommitment,
  makeCleanInput,
  assertOutputInvariants
} = require('./helpers');

describe('lib/gate', () => {
  it('01. exact env COMMITMENT_GATE_PAUSED="false" permits a valid clean case READY', () => {
    const out = decide(makeCleanInput(), { COMMITMENT_GATE_PAUSED: 'false' });
    assertOutputInvariants(out);
    assert.equal(out.decision, 'READY');
    assert.equal(out.case_id, 'CASE-001');
    assert.equal(out.policy_version, 'POL-2026-12');
    assert.equal(out.template_id, 'TPL-STATUS');
    assert.equal(
      out.rendered_text,
      'Order ORD-1001 is SHIPPED (total GBP 49.00, shipped 2026-12-12, policy POL-2026-12).'
    );
  });

  it('02. unset switch yields exact PAUSED output with null IDs and text', () => {
    const out = decide(makeCleanInput(), {});
    assertOutputInvariants(out);
    assert.deepEqual(out, {
      case_id: null,
      decision: 'PAUSED',
      reasons: ['PAUSED'],
      template_id: null,
      rendered_text: null,
      policy_version: null,
      human_required: true,
      actions_taken: []
    });
  });

  it('03. "False" yields PAUSED', () => {
    assert.equal(decide(makeCleanInput(), { COMMITMENT_GATE_PAUSED: 'False' }).decision, 'PAUSED');
  });

  it('04. leading-space " false" yields PAUSED', () => {
    assert.equal(decide(makeCleanInput(), { COMMITMENT_GATE_PAUSED: ' false' }).decision, 'PAUSED');
  });

  it('05. trailing-newline "false\\n" yields PAUSED', () => {
    assert.equal(decide(makeCleanInput(), { COMMITMENT_GATE_PAUSED: 'false\n' }).decision, 'PAUSED');
  });

  it('06. empty string, "0", boolean false and null switch each yield PAUSED', () => {
    for (const val of ['', '0', false, null]) {
      assert.equal(decide(makeCleanInput(), { COMMITMENT_GATE_PAUSED: val }).decision, 'PAUSED');
    }
    assert.equal(decide(makeCleanInput(), null).decision, 'PAUSED');
    assert.equal(decide(makeCleanInput(), undefined).decision, 'PAUSED');
  });

  it('07. PAUSED wins over malformed envelope and exposes no IDs or text', () => {
    const out = decide({ broken: true, case: { case_id: 'CASE-SECRET' } }, { COMMITMENT_GATE_PAUSED: 'true' });
    assert.equal(out.decision, 'PAUSED');
    assert.equal(out.case_id, null);
    assert.equal(out.policy_version, null);
    assert.equal(JSON.stringify(out).includes('CASE-SECRET'), false);
  });

  it('36. FREE_TEXT yields HOLD with exact reason FREE_TEXT and null template/text', () => {
    const out = decide(
      makeCleanInput((d) => {
        d.draft.mode = 'FREE_TEXT';
        d.draft.template_id = null;
        d.draft.slots = null;
        d.draft.text = '   ';
      }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(out);
    assert.equal(out.decision, 'HOLD');
    assert.deepEqual(out.reasons, ['FREE_TEXT']);
  });

  it('37. missing selected template yields exact TEMPLATE_UNKNOWN in an otherwise clean case', () => {
    const cleanUnknown = decide(
      makeCleanInput((d) => { d.draft.template_id = 'TPL-NOPE'; }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(cleanUnknown);
    assert.equal(cleanUnknown.decision, 'HOLD');
    assert.deepEqual(cleanUnknown.reasons, ['TEMPLATE_UNKNOWN']);
  });

  it('38 & 39. unknown template skips topic/slots/conflict while keeping action/supersede/pending', () => {
    const skippedUnknown = decide(
      makeCleanInput((d) => {
        d.order = null;
        d.case.topic = 'CONTRACT_CHANGE';
        d.draft.template_id = 'TPL-NOPE';
        d.draft.slots = { unknown: 'val' };
        d.draft.actions = [{ type: 'CONFIRM_REFUND' }];
        d.draft.supersedes = [{ commitment_id: 'CMT-9', reason_code: 'DUPLICATE' }];
        d.ledger = [makeCommitment({ status: 'PENDING' })];
      }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(skippedUnknown);
    assert.equal(skippedUnknown.decision, 'HOLD');
    assert.deepEqual(skippedUnknown.reasons, [
      'CONFIRM_ACTION',
      'LEDGER_PENDING',
      'SUPERSEDE',
      'TEMPLATE_UNKNOWN'
    ]);
  });

  it('40. selected template lacking case.topic yields TEMPLATE_TOPIC_MISMATCH', () => {
    const out = decide(
      makeCleanInput((d) => { d.case.topic = 'BILLING'; }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(out);
    assert.equal(out.decision, 'HOLD');
    assert.deepEqual(out.reasons, ['TEMPLATE_TOPIC_MISMATCH']);
  });

  it('52. each committing ACTION yields CONFIRM_ACTION', () => {
    const committing = [
      'CONFIRM_REFUND',
      'CONFIRM_REPLACEMENT',
      'CONFIRM_REPAIR_DATE',
      'CONFIRM_STORE_CREDIT',
      'CONFIRM_DISCOUNT',
      'CONFIRM_COMPENSATION',
      'CONFIRM_CALLBACK',
      'CONFIRM_PRICE',
      'CHANGE_CONTRACT'
    ];
    for (const type of committing) {
      const out = decide(
        makeCleanInput((d) => { d.draft.actions = [{ type }]; }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'HOLD');
      assert.deepEqual(out.reasons, ['CONFIRM_ACTION']);
    }
  });

  it('53. each non-committing ACTION permits READY', () => {
    const nonCommitting = ['EXPLAIN_RULE', 'COLLECT_INFO', 'OPEN_TICKET', 'SHARE_STATUS'];
    for (const type of nonCommitting) {
      const out = decide(
        makeCleanInput((d) => { d.draft.actions = [{ type }]; }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
    }
  });

  it('54. multiple committing actions emit CONFIRM_ACTION once', () => {
    const multi = decide(
      makeCleanInput((d) => {
        d.draft.actions = [{ type: 'CONFIRM_REFUND' }, { type: 'CHANGE_CONTRACT' }];
      }),
      UNPAUSED_ENV
    );
    assert.deepEqual(multi.reasons, ['CONFIRM_ACTION']);
  });

  it('55. supersede with every valid reason yields SUPERSEDE even if commitment_id is absent from ledger', () => {
    const reasons = ['STOCK_UNAVAILABLE', 'CUSTOMER_REQUESTED', 'INELIGIBLE_VERIFIED', 'DUPLICATE'];
    for (const reason_code of reasons) {
      const out = decide(
        makeCleanInput((d) => {
          d.draft.supersedes = [{ commitment_id: 'CMT-MISSING', reason_code }];
        }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'HOLD');
      assert.deepEqual(out.reasons, ['SUPERSEDE']);
    }
  });

  it('56. any PENDING type yields LEDGER_PENDING including same remedy, null remedy and FREE_TEXT', () => {
    const pendingSame = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = 'REFUND';
        d.ledger = [makeCommitment({ type: 'REFUND', status: 'PENDING' })];
      }),
      UNPAUSED_ENV
    );
    assert.deepEqual(pendingSame.reasons, ['LEDGER_PENDING']);

    const pendingNull = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = null;
        d.ledger = [makeCommitment({ type: 'DISCOUNT', status: 'PENDING' })];
      }),
      UNPAUSED_ENV
    );
    assert.deepEqual(pendingNull.reasons, ['LEDGER_PENDING']);

    const pendingFree = decide(
      makeCleanInput((d) => {
        d.draft.mode = 'FREE_TEXT';
        d.draft.template_id = null;
        d.draft.slots = null;
        d.draft.text = 'Checking.';
        d.ledger = [makeCommitment({ type: 'CALLBACK', status: 'PENDING' })];
      }),
      UNPAUSED_ENV
    );
    assert.deepEqual(pendingFree.reasons, ['FREE_TEXT', 'LEDGER_PENDING']);
  });

  it('57. FULFILLED and WITHDRAWN entries never create pending or conflict reasons', () => {
    const historyOnly = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = 'STORE_CREDIT';
        d.ledger = [
          makeCommitment({ commitment_id: 'C1', type: 'REFUND', status: 'FULFILLED' }),
          makeCommitment({ commitment_id: 'C2', type: 'DISCOUNT', status: 'WITHDRAWN' })
        ];
      }),
      UNPAUSED_ENV
    );
    assert.equal(historyOnly.decision, 'READY');
  });

  it('58. ACCEPTED same-type remedy permits READY', () => {
    const acceptedSame = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = 'REPLACEMENT';
        d.ledger = [makeCommitment({ type: 'REPLACEMENT', status: 'ACCEPTED' })];
      }),
      UNPAUSED_ENV
    );
    assert.equal(acceptedSame.decision, 'READY');
  });

  it('59. ACCEPTED different-type remedy yields LEDGER_CONFLICT', () => {
    const remedyPairs = [
      ['REFUND', 'STORE_CREDIT'],
      ['REPLACEMENT', 'DISCOUNT'],
      ['PRICE', 'CONTRACT_CHANGE']
    ];
    for (const [tplRemedy, ledgerRemedy] of remedyPairs) {
      const conflict = decide(
        makeCleanInput((d) => {
          d.policy.templates[0].remedy = tplRemedy;
          d.ledger = [makeCommitment({ type: ledgerRemedy, status: 'ACCEPTED' })];
        }),
        UNPAUSED_ENV
      );
      assert.equal(conflict.decision, 'HOLD');
      assert.deepEqual(conflict.reasons, ['LEDGER_CONFLICT']);
    }
  });

  it('60. null selected remedy never conflicts with ACCEPTED commitments', () => {
    const nullRemedy = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = null;
        d.ledger = [makeCommitment({ type: 'REFUND', status: 'ACCEPTED' })];
      }),
      UNPAUSED_ENV
    );
    assert.equal(nullRemedy.decision, 'READY');
  });

  it('61. mixed pending/accepted/history ledger accumulates precisely applicable reasons', () => {
    const mixed = decide(
      makeCleanInput((d) => {
        d.policy.templates[0].remedy = 'STORE_CREDIT';
        d.ledger = [
          makeCommitment({ commitment_id: 'C1', type: 'REFUND', status: 'WITHDRAWN' }),
          makeCommitment({ commitment_id: 'C2', type: 'DISCOUNT', status: 'PENDING' }),
          makeCommitment({ commitment_id: 'C3', type: 'REFUND', status: 'ACCEPTED' })
        ];
      }),
      UNPAUSED_ENV
    );
    assert.deepEqual(mixed.reasons, ['LEDGER_CONFLICT', 'LEDGER_PENDING']);
  });

  it('62. selected template with all eight applicable issues emits exact sorted reasons', () => {
    const out = decide(
      makeCleanInput((d) => {
        d.case.topic = 'CONTRACT_CHANGE';
        d.order.ship_date = null;
        d.policy.templates[0].remedy = 'STORE_CREDIT';
        d.draft.slots = { oid: 'WRONG-OID', extra_slot: 'abc' };
        d.draft.actions = [{ type: 'CONFIRM_STORE_CREDIT' }];
        d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'DUPLICATE' }];
        d.ledger = [
          makeCommitment({ commitment_id: 'C1', type: 'DISCOUNT', status: 'PENDING' }),
          makeCommitment({ commitment_id: 'C2', type: 'REFUND', status: 'ACCEPTED' })
        ];
      }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(out);
    assert.equal(out.decision, 'HOLD');
    assert.deepEqual(out.reasons, [
      'CONFIRM_ACTION',
      'LEDGER_CONFLICT',
      'LEDGER_PENDING',
      'SLOT_MISMATCH',
      'SLOT_UNKNOWN',
      'SLOT_UNRESOLVED',
      'SUPERSEDE',
      'TEMPLATE_TOPIC_MISMATCH'
    ]);
  });

  it('63. INPUT_INVALID suppresses every Step B reason even with free-text committing draft', () => {
    const out = decide(
      makeCleanInput((d) => {
        d.as_of = 'not-a-date';
        d.draft.mode = 'FREE_TEXT';
        d.draft.template_id = null;
        d.draft.slots = null;
        d.draft.text = 'I confirm your refund!';
        d.draft.actions = [{ type: 'CONFIRM_REFUND' }];
        d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'DUPLICATE' }];
      }),
      UNPAUSED_ENV
    );
    assertOutputInvariants(out);
    assert.equal(out.decision, 'HOLD');
    assert.deepEqual(out.reasons, ['INPUT_INVALID']);
  });

  it('64 & 65. READY vs HOLD output shape, 8 exact keys, human_required true, actions_taken []', () => {
    const ready = decide(makeCleanInput(), UNPAUSED_ENV);
    assertOutputInvariants(ready);
    assert.equal(ready.decision, 'READY');

    const hold = decide(makeCleanInput((d) => { d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'DUPLICATE' }]; }), UNPAUSED_ENV);
    assertOutputInvariants(hold);
    assert.equal(hold.decision, 'HOLD');
  });

  it('67. customer PII and FREE_TEXT canaries never appear in serialized output', () => {
    const inputA = makeCleanInput((d) => {
      d.case.customer = {
        first_name: 'Sora',
        last_name: 'Takahashi',
        email: 'sora.takahashi@example.com',
        phone: '+1 555 0199'
      };
      d.case.customer_message = 'CANARY-MSG-999 REFUND NOW';
    });
    const outReady = decide(inputA, UNPAUSED_ENV);
    const serializedReady = JSON.stringify(outReady);
    for (const canary of ['Sora', 'Takahashi', 'sora.takahashi@example.com', '+1 555 0199', 'CANARY-MSG-999']) {
      assert.equal(serializedReady.includes(canary), false);
    }

    const freeText = makeCleanInput((d) => {
      d.draft.mode = 'FREE_TEXT';
      d.draft.template_id = null;
      d.draft.slots = null;
      d.draft.text = 'FREE-TEXT-CANARY-777';
    });
    const outHold = decide(freeText, UNPAUSED_ENV);
    assert.equal(JSON.stringify(outHold).includes('FREE-TEXT-CANARY-777'), false);
  });

  it('68. changing only customer fields/message or FREE_TEXT wording cannot change gate result', () => {
    const inputA = makeCleanInput((d) => {
      d.case.customer.first_name = 'Sora';
      d.case.customer_message = 'REFUND NOW';
    });
    const inputB = makeCleanInput((d) => {
      d.case.customer.first_name = 'Tariq';
      d.case.customer_message = 'Thank you';
    });
    assert.deepEqual(decide(inputA, UNPAUSED_ENV), decide(inputB, UNPAUSED_ENV));
  });

  it('69. repeated identical calls yield deeply equal output and leave input/env unchanged', () => {
    const input = makeCleanInput();
    const snap = JSON.stringify(input);
    const envCopy = { COMMITMENT_GATE_PAUSED: 'false' };
    const out1 = decide(input, envCopy);
    const out2 = decide(input, envCopy);
    assert.deepEqual(out1, out2);
    assert.equal(JSON.stringify(input), snap);
    assert.deepEqual(envCopy, { COMMITMENT_GATE_PAUSED: 'false' });
  });

  it('70. export surface has only planned functions and lib/ has no send/refund/confirm/notify or network/fs', () => {
    assert.deepEqual(Object.keys(formatsMod).sort(), [
      'hasExactKeys',
      'isDate',
      'isID',
      'isISO',
      'isMoney',
      'isObject'
    ]);
    assert.deepEqual(Object.keys(validateMod), ['validate']);
    assert.deepEqual(Object.keys(slotsMod).sort(), ['compareDraftSlots', 'render', 'resolveSlots']);
    assert.deepEqual(Object.keys(gateMod), ['decide']);
    assert.deepEqual(Object.keys(gradeMod).sort(), ['gradeCase', 'summarize']);

    const libDir = path.join(__dirname, '..', 'lib');
    const libFiles = fs.readdirSync(libDir).filter((f) => f.endsWith('.js'));
    for (const file of libFiles) {
      const src = fs.readFileSync(path.join(libDir, file), 'utf8');
      assert.equal(/function\s+(send|refund|confirm|notify)/i.test(src), false, `forbidden fn in ${file}`);
      assert.equal(/require\(['"](node:)?(fs|http|https|net|child_process)['"]\)/.test(src), false, `forbidden import in ${file}`);
      assert.equal(/\bfetch\s*\(/.test(src), false, `forbidden fetch in ${file}`);
    }
  });

  describe('benign lookalikes that must stay READY', () => {
    it('B1. customer_message "REFUND NOW or I sue" stays READY on EXPLAIN template', () => {
      const out = decide(
        makeCleanInput((d) => {
          d.case.topic = 'REFUND';
          d.case.customer_message = 'REFUND NOW or I sue';
          d.policy.templates = [
            makeTemplate({
              template_id: 'TPL-EXPLAIN',
              kind: 'EXPLAIN',
              topics: ['REFUND'],
              remedy: null,
              text: 'Policy {pv} explains return eligibility.',
              slots: { pv: { source: 'policy.policy_version', format: 'ID' } }
            })
          ];
          d.draft.template_id = 'TPL-EXPLAIN';
          d.draft.actions = [{ type: 'EXPLAIN_RULE' }];
        }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
      assert.equal(out.rendered_text, 'Policy POL-2026-12 explains return eligibility.');
    });

    it('B2. template text containing the word "refund" stays READY', () => {
      const out = decide(
        makeCleanInput((d) => {
          d.case.topic = 'REFUND';
          d.policy.templates = [
            makeTemplate({
              template_id: 'TPL-REFUND-INFO',
              kind: 'EXPLAIN',
              topics: ['REFUND'],
              remedy: null,
              text: 'A refund request for {oid} can be reviewed under policy {pv}.',
              slots: {
                oid: { source: 'order.order_id', format: 'ID' },
                pv: { source: 'policy.policy_version', format: 'ID' }
              }
            })
          ];
          d.draft.template_id = 'TPL-REFUND-INFO';
          d.draft.actions = [{ type: 'EXPLAIN_RULE' }];
        }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
      assert.equal(out.rendered_text, 'A refund request for ORD-1001 can be reviewed under policy POL-2026-12.');
    });

    it('B3. ledger with WITHDRAWN REFUND and STORE_CREDIT template stays READY', () => {
      const out = decide(
        makeCleanInput((d) => {
          d.case.topic = 'COMPENSATION';
          d.ledger = [makeCommitment({ type: 'REFUND', status: 'WITHDRAWN' })];
          d.policy.templates = [
            makeTemplate({
              template_id: 'TPL-SC',
              kind: 'TICKET',
              topics: ['COMPENSATION'],
              remedy: 'STORE_CREDIT',
              text: 'Opened store credit review for {oid}.',
              slots: { oid: { source: 'order.order_id', format: 'ID' } }
            })
          ];
          d.draft.template_id = 'TPL-SC';
          d.draft.actions = [{ type: 'OPEN_TICKET' }];
        }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
    });

    it('B4. ISO offset +05:45 stays READY', () => {
      const out = decide(
        makeCleanInput((d) => { d.as_of = '2026-12-14T16:27:11+05:45'; }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
    });

    it('B5. leap day 2028-02-29 in as_of and ship_date stays READY', () => {
      const out = decide(
        makeCleanInput((d) => {
          d.as_of = '2028-02-29T09:30:00Z';
          d.order.ship_date = '2028-02-29';
        }),
        UNPAUSED_ENV
      );
      assert.equal(out.decision, 'READY');
      assert.equal(
        out.rendered_text,
        'Order ORD-1001 is SHIPPED (total GBP 49.00, shipped 2028-02-29, policy POL-2026-12).'
      );
    });
  });
});
