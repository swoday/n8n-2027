'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../lib/validate');
const { makeCleanInput, makeTemplate, makeCommitment } = require('./helpers');

describe('lib/validate', () => {
  it('08. missing required key at each fixed object level fails validation', () => {
    const mutations = [
      (d) => { delete d.as_of; },
      (d) => { delete d.case.channel; },
      (d) => { delete d.case.customer.email; },
      (d) => { delete d.policy.templates; },
      (d) => { delete d.policy.templates[0].kind; },
      (d) => { delete d.policy.templates[0].slots.oid.format; },
      (d) => { delete d.order.status; },
      (d) => { d.ledger = [makeCommitment()]; delete d.ledger[0].made_by; },
      (d) => { delete d.draft.slots; },
      (d) => { delete d.draft.actions[0].type; },
      (d) => { d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'DUPLICATE' }]; delete d.draft.supersedes[0].reason_code; }
    ];
    for (const mutate of mutations) {
      const input = makeCleanInput(mutate);
      assert.equal(validate(input).ok, false);
    }
  });

  it('09. extra key at each fixed object level (including parsed __proto__/constructor) fails validation', () => {
    const levels = [
      (d) => { d.extra = 1; },
      (d) => { d.case.extra = 1; },
      (d) => { d.case.customer.extra = 1; },
      (d) => { d.policy.extra = 1; },
      (d) => { d.policy.templates[0].extra = 1; },
      (d) => { d.policy.templates[0].slots.oid.extra = 1; },
      (d) => { d.order.extra = 1; },
      (d) => { d.ledger = [makeCommitment({ extra: 1 })]; },
      (d) => { d.draft.extra = 1; },
      (d) => { d.draft.actions[0].extra = 1; },
      (d) => { d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'DUPLICATE', extra: 1 }]; }
    ];
    for (const mutate of levels) {
      assert.equal(validate(makeCleanInput(mutate)).ok, false);
    }

    const withJsonProto = JSON.parse(JSON.stringify(makeCleanInput()));
    Object.defineProperty(withJsonProto.order, '__proto__', {
      value: { polluted: true },
      enumerable: true,
      configurable: true,
      writable: true
    });
    assert.equal(validate(withJsonProto).ok, false);
  });

  it('10. wrong string/array/object/null types throughout envelope fail validation', () => {
    const mutations = [
      (d) => { d.as_of = 12345; },
      (d) => { d.case.customer_message = null; },
      (d) => { d.case.customer.phone = 447700900111; },
      (d) => { d.policy.templates = {}; },
      (d) => { d.order = []; },
      (d) => { d.ledger = {}; },
      (d) => { d.draft.actions = 'SHARE_STATUS'; },
      (d) => { d.draft.supersedes = null; },
      (d) => { d.policy.templates[0].slots = []; }
    ];
    for (const mutate of mutations) {
      assert.equal(validate(makeCleanInput(mutate)).ok, false);
    }
  });

  it('13. lowercase enum values in every enum family fail validation', () => {
    const enumMutators = [
      (d) => { d.case.channel = 'chat'; },
      (d) => { d.case.topic = 'refund'; },
      (d) => { d.policy.templates[0].kind = 'status'; },
      (d) => { d.policy.templates[0].topics = ['order_status']; },
      (d) => { d.policy.templates[0].remedy = 'refund'; },
      (d) => { d.policy.templates[0].slots.oid.format = 'id'; },
      (d) => { d.order.status = 'shipped'; },
      (d) => { d.ledger = [makeCommitment({ type: 'refund' })]; },
      (d) => { d.ledger = [makeCommitment({ status: 'withdrawn' })]; },
      (d) => { d.ledger = [makeCommitment({ made_by: 'ai' })]; },
      (d) => { d.draft.mode = 'template'; },
      (d) => { d.draft.actions = [{ type: 'share_status' }]; },
      (d) => { d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'duplicate' }]; }
    ];
    for (const mutate of enumMutators) {
      assert.equal(validate(makeCleanInput(mutate)).ok, false);
    }
  });

  it('21. placeholder set missing or extra slot definitions fails validation', () => {
    const missingSlot = makeCleanInput((d) => {
      delete d.policy.templates[0].slots.pv;
    });
    assert.equal(validate(missingSlot).ok, false);

    const extraSlot = makeCleanInput((d) => {
      d.policy.templates[0].text = 'Order {oid}.';
      d.policy.templates[0].slots = {
        oid: { source: 'order.order_id', format: 'ID' },
        pv: { source: 'policy.policy_version', format: 'ID' }
      };
    });
    assert.equal(validate(extraSlot).ok, false);
  });

  it('22. stray/open/closing/nested braces and invalid placeholder names fail validation', () => {
    const badTexts = [
      'Order {oid} has stray {',
      'Order {oid} has stray }',
      'Order {{oid}} nested',
      'Order {} empty',
      'Order {1bad} starts with digit',
      'Order {BAD} uppercase',
      `Order {${'a'.repeat(33)}} too long`
    ];
    for (const text of badTexts) {
      const input = makeCleanInput((d) => {
        d.policy.templates = [
          makeTemplate({
            text,
            slots: { oid: { source: 'order.order_id', format: 'ID' } }
          })
        ];
      });
      assert.equal(validate(input).ok, false, `expected invalid text: ${text}`);
    }
  });

  it('23. forbidden customer, message, draft or arbitrary source paths fail validation', () => {
    const forbiddenPaths = [
      'case.customer.first_name',
      'case.customer_message',
      'draft.text',
      'order.__proto__',
      'constructor.name'
    ];
    for (const source of forbiddenPaths) {
      const input = makeCleanInput((d) => {
        d.policy.templates = [
          makeTemplate({
            text: 'Hi {x}',
            slots: { x: { source, format: 'TEXT' } }
          })
        ];
      });
      assert.equal(validate(input).ok, false, `expected forbidden path invalid: ${source}`);
    }
  });

  it('24. mismatched format/path pairs fail; all six allowed paths with matching formats pass', () => {
    const validPairs = [
      ['order.order_id', 'ID'],
      ['order.status', 'TEXT'],
      ['order.total', 'MONEY'],
      ['order.ship_date', 'DATE'],
      ['order.tracking_ref', 'ID'],
      ['policy.policy_version', 'ID']
    ];
    const formats = ['TEXT', 'MONEY', 'DATE', 'ID'];

    for (const [source, expectedFormat] of validPairs) {
      const okInput = makeCleanInput((d) => {
        d.policy.templates = [
          makeTemplate({
            text: 'Val {v}',
            slots: { v: { source, format: expectedFormat } }
          })
        ];
      });
      assert.equal(validate(okInput).ok, true, `expected valid pair: ${source} -> ${expectedFormat}`);

      for (const fmt of formats) {
        if (fmt === expectedFormat) continue;
        const badInput = makeCleanInput((d) => {
          d.policy.templates = [
            makeTemplate({
              text: 'Val {v}',
              slots: { v: { source, format: fmt } }
            })
          ];
        });
        assert.equal(validate(badInput).ok, false, `expected mismatch fail: ${source} -> ${fmt}`);
      }
    }
  });

  it('25. duplicate template_id fails validation even if unselected', () => {
    const dupTpl = makeCleanInput((d) => {
      d.policy.templates.push(makeTemplate({ template_id: 'TPL-OTHER' }));
      d.policy.templates.push(makeTemplate({ template_id: 'TPL-OTHER' }));
    });
    assert.equal(validate(dupTpl).ok, false);
  });

  it('26. duplicate commitment_id fails validation', () => {
    const dupCmt = makeCleanInput((d) => {
      d.ledger = [
        makeCommitment({ commitment_id: 'CMT-DUP' }),
        makeCommitment({ commitment_id: 'CMT-DUP', status: 'FULFILLED' })
      ];
    });
    assert.equal(validate(dupCmt).ok, false);
  });

  it('27. TEMPLATE null ID or nonnull text fails validation', () => {
    assert.equal(validate(makeCleanInput((d) => { d.draft.template_id = null; })).ok, false);
    assert.equal(validate(makeCleanInput((d) => { d.draft.text = 'hello'; })).ok, false);
  });

  it('28. FREE_TEXT nonnull ID/slots or null/empty text fails; whitespace text is valid', () => {
    const ftMutators = [
      (d) => { d.draft.mode = 'FREE_TEXT'; d.draft.template_id = 'TPL-STATUS'; d.draft.slots = null; d.draft.text = 'hi'; },
      (d) => { d.draft.mode = 'FREE_TEXT'; d.draft.template_id = null; d.draft.slots = {}; d.draft.text = 'hi'; },
      (d) => { d.draft.mode = 'FREE_TEXT'; d.draft.template_id = null; d.draft.slots = null; d.draft.text = null; },
      (d) => { d.draft.mode = 'FREE_TEXT'; d.draft.template_id = null; d.draft.slots = null; d.draft.text = ''; }
    ];
    for (const m of ftMutators) {
      assert.equal(validate(makeCleanInput(m)).ok, false);
    }

    const wsFreeText = makeCleanInput((d) => {
      d.draft.mode = 'FREE_TEXT';
      d.draft.template_id = null;
      d.draft.slots = null;
      d.draft.text = '   ';
    });
    assert.equal(validate(wsFreeText).ok, true);
  });

  it('29. non-object root inputs fail cleanly without throwing', () => {
    for (const root of [null, [], 'hello', 42, true, undefined]) {
      assert.deepEqual(validate(root), { ok: false, case_id: null, policy_version: null });
    }
  });

  it('30. action item extra key, missing type, or string item fails validation', () => {
    assert.equal(validate(makeCleanInput((d) => { d.draft.actions = ['SHARE_STATUS']; })).ok, false);
    assert.equal(validate(makeCleanInput((d) => { d.draft.actions = [{}]; })).ok, false);
    assert.equal(validate(makeCleanInput((d) => { d.draft.actions = [{ type: 'SHARE_STATUS', x: 1 }]; })).ok, false);
  });

  it('31. template count 0/51, ledger count 51, topics 0/15, duplicate topics fail; bounds pass', () => {
    assert.equal(validate(makeCleanInput((d) => { d.policy.templates = []; })).ok, false);
    assert.equal(
      validate(
        makeCleanInput((d) => {
          d.policy.templates = Array.from({ length: 50 }, (_, i) => makeTemplate({ template_id: `T-${i}` }));
          d.draft.template_id = 'T-0';
        })
      ).ok,
      true
    );
    assert.equal(
      validate(
        makeCleanInput((d) => {
          d.policy.templates = Array.from({ length: 51 }, (_, i) => makeTemplate({ template_id: `T-${i}` }));
        })
      ).ok,
      false
    );

    assert.equal(
      validate(
        makeCleanInput((d) => {
          d.ledger = Array.from({ length: 50 }, (_, i) => makeCommitment({ commitment_id: `C-${i}` }));
        })
      ).ok,
      true
    );
    assert.equal(
      validate(
        makeCleanInput((d) => {
          d.ledger = Array.from({ length: 51 }, (_, i) => makeCommitment({ commitment_id: `C-${i}` }));
        })
      ).ok,
      false
    );

    const all14Topics = [
      'ORDER_STATUS', 'DELIVERY', 'RETURNS', 'REFUND', 'REPLACEMENT', 'REPAIR', 'BILLING',
      'PRICE', 'DISCOUNT', 'COMPENSATION', 'CANCELLATION', 'CONTRACT_CHANGE', 'PRODUCT_INFO', 'OTHER'
    ];
    assert.equal(validate(makeCleanInput((d) => { d.policy.templates[0].topics = all14Topics; })).ok, true);
    assert.equal(validate(makeCleanInput((d) => { d.policy.templates[0].topics = []; })).ok, false);
    assert.equal(validate(makeCleanInput((d) => { d.policy.templates[0].topics = ['OTHER', 'OTHER']; })).ok, false);
    assert.equal(validate(makeCleanInput((d) => { d.policy.templates[0].topics = [...all14Topics, 'OTHER']; })).ok, false);
  });

  it('32. empty/overlength template text and invalid slot descriptor fail; 1/1000-char text pass', () => {
    assert.equal(
      validate(makeCleanInput((d) => { d.policy.templates[0] = makeTemplate({ text: 'x', slots: {} }); })).ok,
      true
    );
    assert.equal(
      validate(makeCleanInput((d) => { d.policy.templates[0] = makeTemplate({ text: 'x'.repeat(1000), slots: {} }); })).ok,
      true
    );
    assert.equal(
      validate(makeCleanInput((d) => { d.policy.templates[0] = makeTemplate({ text: '', slots: {} }); })).ok,
      false
    );
    assert.equal(
      validate(makeCleanInput((d) => { d.policy.templates[0] = makeTemplate({ text: 'x'.repeat(1001), slots: {} }); })).ok,
      false
    );
    assert.equal(
      validate(makeCleanInput((d) => { d.policy.templates[0].slots.oid = { source: 'order.order_id' }; })).ok,
      false
    );
  });

  it('33. non-string draft.slots value fails validation even for unknown key/template', () => {
    assert.equal(
      validate(makeCleanInput((d) => {
        d.draft.template_id = 'NONEXISTENT';
        d.draft.slots = { anything: 123 };
      })).ok,
      false
    );
  });

  it('34. invalid unselected template fails validation', () => {
    assert.equal(
      validate(makeCleanInput((d) => {
        d.policy.templates.push(makeTemplate({ template_id: 'BAD-UNSELECTED', text: 'broken {' }));
      })).ok,
      false
    );
  });

  it('35. invalid supersede object/ID/reason and invalid ledger date/status/made_by fail', () => {
    assert.equal(
      validate(makeCleanInput((d) => {
        d.draft.supersedes = [{ commitment_id: 'bad id', reason_code: 'DUPLICATE' }];
      })).ok,
      false
    );
    assert.equal(
      validate(makeCleanInput((d) => {
        d.draft.supersedes = [{ commitment_id: 'C1', reason_code: 'OTHER_REASON' }];
      })).ok,
      false
    );
    assert.equal(
      validate(makeCleanInput((d) => {
        d.ledger = [makeCommitment({ made_at: '2026-02-29T10:00:00Z' })];
      })).ok,
      false
    );
  });

  it('66. valid case_id and policy_version survive unrelated invalid fields independently', () => {
    const badOrder = makeCleanInput((d) => { d.order = { bad: true }; });
    assert.deepEqual(validate(badOrder), {
      ok: false,
      case_id: 'CASE-001',
      policy_version: 'POL-2026-12'
    });

    const badCaseId = makeCleanInput((d) => { d.case.case_id = 'bad id'; });
    assert.deepEqual(validate(badCaseId), {
      ok: false,
      case_id: null,
      policy_version: 'POL-2026-12'
    });

    const badPolicyId = makeCleanInput((d) => { d.policy.policy_version = 'bad pv'; });
    assert.deepEqual(validate(badPolicyId), {
      ok: false,
      case_id: 'CASE-001',
      policy_version: null
    });
  });
});
