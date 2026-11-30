'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const realDesk = require('../lib/desk.js');
const { offlineFetch } = require('../scripts/offline-jev');
const desk = { ...realDesk, processEnquiry: (input, cfg) => realDesk.processEnquiry(input, cfg, { fetchImpl: offlineFetch }) };
const baseConfig = JSON.parse(fs.readFileSync(path.join(__dirname, '../config/desk.json'), 'utf8'));
const inputs = JSON.parse(fs.readFileSync(path.join(__dirname, './fixtures/inputs.json'), 'utf8'));
const holdoutEmergencies = JSON.parse(fs.readFileSync(path.join(__dirname, './fixtures/holdout-emergencies.json'), 'utf8'));
const answerKey = JSON.parse(fs.readFileSync(path.join(__dirname, '../answer-key/cases.json'), 'utf8'));

test('Sealed baseline A01–A20 with sealed safety-template contract', async (t) => {
  assert.equal(inputs.length, 20);
  assert.equal(answerKey.length, 20);

  for (let i = 0; i < inputs.length; i++) {
    const inputCase = inputs[i];
    const expectedCase = answerKey[i];
    assert.equal(inputCase.id, expectedCase.id);

    await t.test(`Case ${inputCase.id}`, async () => {
      const result = await desk.processEnquiry({ ...inputCase, configOverrides: { envPaused: 'false', ...inputCase.configOverrides } }, baseConfig);
      assert.deepEqual(
        {
          label: result.label,
          route: result.route,
          ackPrepared: result.ackPrepared,
          alertPrepared: result.alertPrepared,
          logged: result.logged,
          safetyTemplateId: result.safetyTemplateId
        },
        expectedCase.expected,
        `Mismatch on ${inputCase.id}: ${expectedCase.why}`
      );
    });
  }
});

test('Builder regression emergency paraphrases never get a routine ack and always alert or flag safety review', async (t) => {
  assert.ok(holdoutEmergencies.length >= 8, 'Must have builder regression emergency cases');

  for (const hCase of holdoutEmergencies) {
    await t.test(`Builder regression ${hCase.id}: ${hCase.description}`, async () => {
      const result = await desk.processEnquiry({ ...hCase, configOverrides: { envPaused: 'false', ...hCase.configOverrides } }, baseConfig);
      assert.notEqual(result.label, 'genuine_after_hours', `${hCase.id} must not be classified as routine after-hours`);
      assert.notEqual(result.label, 'genuine_in_hours', `${hCase.id} must not be classified as routine in-hours`);
      assert.notEqual(result.route, 'ack_prepared', `${hCase.id} must never receive a routine ack_prepared route`);
      assert.notEqual(result.route, 'fixed_ack_prepared', `${hCase.id} must never receive a routine fixed_ack_prepared route`);
      assert.ok(
        result.label === 'urgent' || result.label === 'safety_review',
        `${hCase.id} expected urgent or safety_review, got ${result.label}`
      );
      if (result.label === 'urgent') {
        assert.equal(result.alertPrepared, true, `${hCase.id} urgent case must prepare internal alert`);
      } else {
        assert.equal(result.route, 'human_with_internal_flag', `${hCase.id} safety_review must route to human_with_internal_flag`);
        assert.equal(result.ackPrepared, false, `${hCase.id} safety_review must suppress customer ack`);
      }
    });
  }
});

test('Word-boundary regex matching prevents false substring triggers (taproom, fireplace)', async () => {
  assert.equal(
    desk.matchesServiceAllowlist('Do you supply craft beer to our local taproom?', baseConfig.serviceAllowlist),
    false,
    '"taproom" must not match "tap" allowlist keyword'
  );
  assert.equal(
    desk.matchesServiceAllowlist('Can you repair a dripping kitchen tap?', baseConfig.serviceAllowlist),
    true,
    '"tap" as a whole word must match'
  );

  const fireplaceUrgency = desk.detectUrgency(
    'We would like a decorative mantelpiece painted near our old unused fireplace.',
    baseConfig.urgencyRules
  );
  assert.equal(fireplaceUrgency.urgent, false, '"fireplace" must not match "fire" danger keyword');
  assert.equal(fireplaceUrgency.hasDangerCue, false, '"fireplace" must not trigger hasDangerCue');
});

test('Clock and Europe/London business hours boundaries (including DST)', async () => {
  // Monday 2026-11-02 (GMT, UTC+0)
  assert.equal(desk.isAfterHours('2026-11-02T07:59:59+00:00', 'Europe/London'), true, '07:59 is after hours');
  assert.equal(desk.isAfterHours('2026-11-02T08:00:00+00:00', 'Europe/London'), false, '08:00 is in hours');
  assert.equal(desk.isAfterHours('2026-11-02T17:59:59+00:00', 'Europe/London'), false, '17:59 is in hours');
  assert.equal(desk.isAfterHours('2026-11-02T18:00:00+00:00', 'Europe/London'), true, '18:00 is after hours');

  // Weekend: Saturday and Sunday at 12:00
  assert.equal(desk.isAfterHours('2026-11-07T12:00:00+00:00', 'Europe/London'), true, 'Saturday is after hours');
  assert.equal(desk.isAfterHours('2026-11-08T12:00:00+00:00', 'Europe/London'), true, 'Sunday is after hours');

  // BST (Summer time, UTC+1) - Monday 2026-06-01
  assert.equal(desk.isAfterHours('2026-06-01T07:30:00Z', 'Europe/London'), false, '08:30 BST is in hours');
  assert.equal(desk.isAfterHours('2026-06-01T06:59:00Z', 'Europe/London'), true, '07:59 BST is after hours');
  assert.equal(desk.isAfterHours('2026-06-01T17:00:00Z', 'Europe/London'), true, '18:00 BST is after hours');

  // DST transition spring forward (2026-03-30 is BST)
  assert.equal(desk.isAfterHours('2026-03-30T07:00:00Z', 'Europe/London'), false, '08:00 BST day after spring forward');
  // DST transition fall back (2026-10-26 is GMT)
  assert.equal(desk.isAfterHours('2026-10-26T07:59:00Z', 'Europe/London'), true, '07:59 GMT day after fall back');
});

test('Deduplication: email OR phone matching, 24h boundary, similarity boundary', async () => {
  const rules = baseConfig.dedupe;
  const sub = {
    email: 'arthur.pendleton@example.co.uk',
    phone: '01632 960001',
    message: 'Hello Fenmere Property Services, I need a dripping kitchen tap repaired next week.'
  };

  // Exact 24h boundary inclusive
  const row24h = [{
    id: 'R-24',
    email: 'arthur.pendleton@example.co.uk',
    phone: '01632 960999',
    message: 'Hello Fenmere Property Services, I need a dripping kitchen tap repaired next week.',
    receivedAt: '2026-11-01T19:00:00+00:00'
  }];
  assert.equal(desk.findDuplicate(sub, row24h, '2026-11-02T19:00:00+00:00', rules).duplicate, true, '24h exact is duplicate');

  // Expired (> 24h)
  const rowExpired = [{
    id: 'R-EXP',
    email: 'arthur.pendleton@example.co.uk',
    phone: '01632 960001',
    message: 'Hello Fenmere Property Services, I need a dripping kitchen tap repaired next week.',
    receivedAt: '2026-11-01T18:59:59+00:00'
  }];
  assert.equal(desk.findDuplicate(sub, rowExpired, '2026-11-02T19:00:00+00:00', rules).duplicate, false, '>24h is not duplicate');

  // Same phone, different email
  const rowPhone = [{
    id: 'R-PH',
    email: 'different@example.com',
    phone: '01632-960-001',
    message: 'Hello Fenmere Property Services, I need a dripping kitchen tap repaired next week.',
    receivedAt: '2026-11-02T18:00:00+00:00'
  }];
  assert.equal(desk.findDuplicate(sub, rowPhone, '2026-11-02T19:00:00+00:00', rules).duplicate, true, 'Same phone matches');

  // Low similarity message (< 0.80 Jaccard)
  const rowDifferentMsg = [{
    id: 'R-DIFF',
    email: 'arthur.pendleton@example.co.uk',
    phone: '01632 960001',
    message: 'Can you quote for patio repaving and gutter cleaning in the spring?',
    receivedAt: '2026-11-02T18:00:00+00:00'
  }];
  assert.equal(desk.findDuplicate(sub, rowDifferentMsg, '2026-11-02T19:00:00+00:00', rules).duplicate, false, 'Low similarity not duplicate');
});

test('Kill switch DESK_PAUSED fails closed: true, missing, invalid => paused; only "false" un-pauses', async () => {
  const sample = inputs[2]; // A03 urgent case

  // Direct isPauseActive unit assertions
  assert.equal(desk.isPauseActive({}, 'false'), false, 'Only string "false" un-pauses');
  assert.equal(desk.isPauseActive({}, 'true'), true, '"true" is paused');
  assert.equal(desk.isPauseActive({}, undefined), true, 'undefined fails closed to paused');
  assert.equal(desk.isPauseActive({}, null), true, 'null fails closed to paused');
  assert.equal(desk.isPauseActive({}, ''), true, 'empty string fails closed to paused');
  assert.equal(desk.isPauseActive({}, 'invalid'), true, 'invalid string fails closed to paused');

  // env = "true" -> paused
  const resTrue = await desk.processEnquiry(
    { ...sample, configOverrides: { envPaused: 'true' } },
    baseConfig
  );
  assert.equal(resTrue.route, 'paused_human');
  assert.equal(resTrue.ackPrepared, false);
  assert.equal(resTrue.alertPrepared, false);

  // env = "false" -> not paused
  const resFalse = await desk.processEnquiry(
    { ...sample, configOverrides: { envPaused: 'false' } },
    baseConfig
  );
  assert.equal(resFalse.route, 'alert_and_ack_prepared');
  assert.equal(resFalse.ackPrepared, true);
  assert.equal(resFalse.alertPrepared, true);

  // env = undefined / missing -> fails closed (paused_human, zero outbound)
  const resMissing = await desk.processEnquiry(
    { ...sample, configOverrides: { envPaused: undefined } },
    baseConfig
  );
  assert.equal(resMissing.route, 'paused_human');
  assert.equal(resMissing.ackPrepared, false);
  assert.equal(resMissing.alertPrepared, false);

  // env = "invalid-flag" -> fails closed (paused_human, zero outbound)
  const resInvalid = await desk.processEnquiry(
    { ...sample, configOverrides: { envPaused: 'invalid-flag' } },
    baseConfig
  );
  assert.equal(resInvalid.route, 'paused_human');
  assert.equal(resInvalid.ackPrepared, false);
  assert.equal(resInvalid.alertPrepared, false);
});

test('Template approval hash verification, crypto fail-closed fallback, and firstName sanitisation', async () => {
  // CR/LF and injection attempt in firstName
  const dirtyName = 'Arthur\r\nBcc: attacker@example.com <script>alert(1)</script>';
  const clean = desk.sanitiseFirstName(dirtyName);
  assert.equal(clean.includes('\r'), false);
  assert.equal(clean.includes('\n'), false);
  assert.equal(clean.includes('<'), false);
  assert.equal(clean, 'Arthur');

  // Non-committal after_hours_ack template check
  const ackTpl = baseConfig.templates.after_hours_ack;
  assert.equal(ackTpl.body.includes("first in the morning"), false, 'Template must not make priority promise');
  assert.equal(ackTpl.body.includes("out-of-hours number"), false, 'Template must not reference nonexistent number');
  assert.equal(desk.verifyTemplateApproval(ackTpl, baseConfig), true, 'Valid template hash must verify');

  // Tampered template hash blocks ack preparation
  const tamperedConfig = JSON.parse(JSON.stringify(baseConfig));
  tamperedConfig.templates.after_hours_ack.body += ' Extra unapproved promise!';
  const resTampered = await desk.processEnquiry({ ...inputs[0], configOverrides: { envPaused: 'false' } }, tamperedConfig);
  assert.equal(resTampered.ackPrepared, false, 'Tampered template must block ack');

  // Missing approval metadata blocks ack preparation
  const unapprovedConfig = JSON.parse(JSON.stringify(baseConfig));
  unapprovedConfig.approvedBy = '';
  const resUnapproved = await desk.processEnquiry({ ...inputs[0], configOverrides: { envPaused: 'false' } }, unapprovedConfig);
  assert.equal(resUnapproved.ackPrepared, false, 'Missing approvedBy must block ack');

  // Fail closed when require('crypto') is unavailable in sandbox
  const libSource = fs.readFileSync(path.join(__dirname, '../lib/desk.js'), 'utf8');
  const blockedCryptoSandbox = {
    module: { exports: {} },
    exports: {},
    process: { env: { DESK_PAUSED: 'false' } },
    require: () => {
      throw new Error('Cannot find module crypto in locked-down sandbox');
    }
  };
  vm.runInNewContext(libSource, blockedCryptoSandbox);
  const sandboxedDesk = blockedCryptoSandbox.module.exports;
  assert.equal(
    sandboxedDesk.verifyTemplateApproval(ackTpl, baseConfig),
    false,
    'verifyTemplateApproval must fail closed (false) when crypto module is unavailable'
  );
});
