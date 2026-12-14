'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { resolveSlots, compareDraftSlots, render } = require('../lib/slots');
const { makeCleanInput, makeTemplate } = require('./helpers');

describe('lib/slots', () => {
  it('41. null order makes order slots unresolved', () => {
    const input = makeCleanInput((d) => { d.order = null; });
    const orderTpl = input.policy.templates[0];
    const res = resolveSlots(orderTpl, input.order, input.policy);
    assert.deepEqual(res.unresolved, ['oid', 'ostatus', 'ototal', 'odate']);
  });

  it('42. null order with only policy slots resolves cleanly', () => {
    const input = makeCleanInput((d) => { d.order = null; });
    const policyTpl = makeTemplate({
      template_id: 'TPL-POL',
      text: 'Policy {pv} applies.',
      slots: { pv: { source: 'policy.policy_version', format: 'ID' } }
    });
    const res = resolveSlots(policyTpl, null, input.policy);
    assert.deepEqual(res.unresolved, []);
    assert.equal(render(policyTpl, res.values), 'Policy POL-2026-12 applies.');
  });

  it('43. null ship_date/tracking_ref yield unresolved; unused nulls do not affect other templates', () => {
    const input = makeCleanInput((d) => {
      d.order.ship_date = null;
      d.order.tracking_ref = null;
    });
    const tplWithTrack = makeTemplate({
      text: 'Track {trk} on {odate}.',
      slots: {
        trk: { source: 'order.tracking_ref', format: 'ID' },
        odate: { source: 'order.ship_date', format: 'DATE' }
      }
    });
    const res1 = resolveSlots(tplWithTrack, input.order, input.policy);
    assert.deepEqual(res1.unresolved, ['trk', 'odate']);

    const tplWithoutTrack = makeTemplate({
      text: 'Order {oid} is {ostatus}.',
      slots: {
        oid: { source: 'order.order_id', format: 'ID' },
        ostatus: { source: 'order.status', format: 'TEXT' }
      }
    });
    const res2 = resolveSlots(tplWithoutTrack, input.order, input.policy);
    assert.deepEqual(res2.unresolved, []);
  });

  it('44. repeated placeholders all render and require only one slot definition', () => {
    const input = makeCleanInput();
    const tpl = makeTemplate({
      text: '{oid} / {oid}',
      slots: { oid: { source: 'order.order_id', format: 'ID' } }
    });
    const { values, unresolved } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(unresolved, []);
    assert.equal(render(tpl, values), 'ORD-1001 / ORD-1001');
  });

  it('45. MONEY renders exactly GBP 49.00 preserving string decimals', () => {
    const input = makeCleanInput();
    const tpl = makeTemplate({
      text: 'Total: {ototal}',
      slots: { ototal: { source: 'order.total', format: 'MONEY' } }
    });
    const { values } = resolveSlots(tpl, input.order, input.policy);
    assert.equal(render(tpl, values), 'Total: GBP 49.00');
  });

  it('46. TEXT, DATE and ID render byte-for-byte from approved record paths', () => {
    const input = makeCleanInput();
    const tpl = makeTemplate({
      text: '{oid}|{ostatus}|{odate}|{trk}|{pv}',
      slots: {
        oid: { source: 'order.order_id', format: 'ID' },
        ostatus: { source: 'order.status', format: 'TEXT' },
        odate: { source: 'order.ship_date', format: 'DATE' },
        trk: { source: 'order.tracking_ref', format: 'ID' },
        pv: { source: 'policy.policy_version', format: 'ID' }
      }
    });
    const { values, unresolved } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(unresolved, []);
    assert.equal(render(tpl, values), 'ORD-1001|SHIPPED|2026-12-12|TRK-881|POL-2026-12');
  });

  it('47. draft.slots null, empty map or omitted individual slot values permit code-filled READY', () => {
    const input = makeCleanInput();
    const tpl = input.policy.templates[0];
    const { values } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(compareDraftSlots(null, values, tpl), []);
    assert.deepEqual(compareDraftSlots({}, values, tpl), []);
    assert.deepEqual(compareDraftSlots({ oid: 'ORD-1001' }, values, tpl), []);
  });

  it('48. equal draft slot string passes comparison', () => {
    const input = makeCleanInput();
    const tpl = input.policy.templates[0];
    const { values } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(compareDraftSlots({ ototal: 'GBP 49.00', pv: 'POL-2026-12' }, values, tpl), []);
  });

  it('49. different draft value for resolved known slot yields SLOT_MISMATCH', () => {
    const input = makeCleanInput();
    const tpl = input.policy.templates[0];
    const { values } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(compareDraftSlots({ oid: 'ORD-9999' }, values, tpl), ['SLOT_MISMATCH']);
  });

  it('50. unknown draft slot key emits SLOT_UNKNOWN, including prototype-looking JSON keys', () => {
    const input = makeCleanInput();
    const tpl = input.policy.templates[0];
    const { values } = resolveSlots(tpl, input.order, input.policy);

    const parsed = JSON.parse('{"__proto__":"x","constructor":"y","toString":"z"}');
    assert.deepEqual(compareDraftSlots(parsed, values, tpl), ['SLOT_UNKNOWN']);
  });

  it('51. unresolved known slot with supplied draft value never emits SLOT_MISMATCH for that slot', () => {
    const input = makeCleanInput((d) => { d.order.ship_date = null; });
    const tpl = input.policy.templates[0];
    const { values, unresolved } = resolveSlots(tpl, input.order, input.policy);
    assert.deepEqual(unresolved, ['odate']);
    assert.deepEqual(compareDraftSlots({ odate: '2026-12-99' }, values, tpl), []);
  });

  it('79. replacement values containing $&, $$, $1 stay literal and source selection ignores prototypes', () => {
    const tpl = makeTemplate({
      text: 'Val: {oid} and {oid}',
      slots: { oid: { source: 'order.order_id', format: 'ID' } }
    });
    const fakeValues = Object.create(null);
    fakeValues.oid = '$& $$ $1';
    assert.equal(render(tpl, fakeValues), 'Val: $& $$ $1 and $& $$ $1');

    const badSlotTpl = makeTemplate({
      text: 'Val {x}',
      slots: { x: { source: 'case.customer_message', format: 'TEXT' } }
    });
    const res = resolveSlots(badSlotTpl, makeCleanInput().order, makeCleanInput().policy);
    assert.deepEqual(res.unresolved, ['x']);
  });
});
