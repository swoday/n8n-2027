'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const realDesk = require('../lib/desk');
const { offlineFetch, responseFor, probabilitiesFor } = require('../scripts/offline-jev');
const desk = { ...realDesk, processEnquiry: (input, cfg) => realDesk.processEnquiry(input, cfg, { fetchImpl: offlineFetch }) };
const config = require('../config/desk.json');
const workflow = JSON.parse(fs.readFileSync(require('node:path').join(__dirname, '../workflow.json'), 'utf8'));
const node = name => workflow.nodes.find(n => n.name === name);
const runCode = (name, context) => vm.runInNewContext(`(function(){${node(name).parameters.jsCode}\n})()`, { require, ...context });
const enquiry = message => ({ id: 'r3', receivedAt: '2026-11-30T22:00:00Z', configOverrides: { envPaused: 'false' }, body: { email: 'resident@example.test', message } });
const processMessage = message => desk.processEnquiry(enquiry(message), config);

test('Vulnerability and service loss compose across age, family, health and infant families', async t => {
  const people = ['Our resident is 78', 'Occupant aged 104', 'An 89-year-old lives here', 'A tenant is 71 years old', 'My nan', 'My gran', 'My grandad', 'An elderly pensioner', 'Our newborn is 8 weeks old', 'An infant is 4 months old', 'A pregnant resident', 'A disabled person', 'I am a carer', 'I have a medical condition', 'I am living alone'];
  const faults = ['radiators have failed', 'boiler packed in', 'hot water is off', 'heating stopped', 'heat not working'];
  for (const person of people) {
    for (const fault of faults) {
      const result = await processMessage(`${person}; ${fault}.`);
      assert.equal(result.route, 'alert_and_ack_prepared', `${person}: ${fault}`);
      assert.equal(result.safetyTemplateId, null);
      assert.equal(result.alertPrepared, true);
      assert.equal(result.ack.templateId, 'urgent_ack');
      assert.doesNotMatch(result.ack.body, /stopcock|within|tomorrow/i);
    }
    await t.test(person, async () => {
      const result = await processMessage(`${person}. Hello and thank you.`);
      assert.equal(result.route, 'human_with_internal_flag');
      assert.equal(result.ackPrepared, false);
      assert.equal((await processMessage(`${person}. A window needs repair.`)).alertPrepared, true);
    });
  }
});

test('Hazard families select hazard-specific approved templates, including roots and boundaries', async () => {
  const hazards = {
    gas_safety: ['gas leak', 'CO detector beeping', 'carbon monoxide alarm sounding', 'gas fumes smell strange'],
    water_advice: ['pipe spraying', 'water gushed', 'rain pouring inside', 'flooded hallway', 'burst pipe', 'leak through ceiling', 'rain coming in', 'ceiling collapsed', 'water through the light'],
    fire_electrical_advice: ['smoke', 'fire', 'burning smell', 'socket burnt', 'sparks', 'electric shock', 'scorched fitting'],
    urgent_ack: ['An elderly resident has a broken door']
  };
  for (const [templateId, messages] of Object.entries(hazards)) {
    for (const message of messages) {
      const result = await processMessage(message);
      assert.equal(result.safetyTemplateId, templateId === 'gas_safety' ? 'gas_safety' : null, message);
      assert.equal(result.ack.templateId, templateId, message);
      assert.equal(result.alertPrepared, true, message);
      assert.equal(desk.verifyTemplateApproval(config.templates[templateId], config), true);
      if (templateId !== 'water_advice') assert.doesNotMatch(result.ack.body, /stopcock/);
    }
  }
  for (const message of ['Please clean the fireplace', 'Please check the grass in our garden']) {
    assert.equal(desk.detectUrgency(message, config.urgencyRules).hasDangerCue, false);
  }
});

test('General property requests and marketing solicitation are structural, with safety taking precedence', async () => {
  for (const message of ['Could you clear our gutters?', 'Please replace a cupboard hinge', 'We need someone to check the floor tiles', 'Can you fix a garden gate?', 'I want the fence maintained']) {
    assert.equal((await processMessage(message)).route, 'ack_prepared', message);
  }
  for (const message of ['Our agency provides SEO packages www.alpha.test www.beta.test', 'We offer marketing services to grow traffic', 'Boost rankings: https://a.test https://b.test', 'www.a.test www.b.test www.c.test']) {
    const result = await processMessage(message);
    assert.equal(result.label, 'spam', message);
    assert.equal(result.route, 'log_only');
  }
  const conflict = await processMessage('We offer SEO services; gas escaping https://a.test');
  assert.equal(conflict.route, 'human_with_internal_flag');
  assert.equal(conflict.ackPrepared, false);
  assert.equal((await processMessage('My nan. We offer SEO services')).route, 'human_with_internal_flag');
});

test('Library entry point with unset environment and no override pauses; exact false alone activates env', async () => {
  const before = process.env.DESK_PAUSED;
  try {
    delete process.env.DESK_PAUSED;
    const input = enquiry('Please check a window');
    delete input.configOverrides;
    const result = await desk.processEnquiry(input, config);
    assert.equal(result.route, 'paused_human');
    assert.equal(result.ackPrepared, false);
    assert.equal(result.alertPrepared, false);
    assert.equal(result.logged, true);
    for (const invalid of [undefined, null, '', 'FALSE', ' false ', 0, false]) {
      assert.equal(desk.isPauseActive({}, invalid), true);
    }
    process.env.DESK_PAUSED = 'false';
    assert.equal((await desk.processEnquiry(input, config)).route, 'ack_prepared');
  } finally {
    if (before === undefined) delete process.env.DESK_PAUSED;
    else process.env.DESK_PAUSED = before;
  }
});

test('Real Code node excludes numeric system-id self-row by ref and retains other duplicate candidates', async () => {
  const body = enquiry('Please replace a cupboard hinge').body;
  const intake = runCode('Config and Validation', {
    $env: { DESK_PAUSED: 'false' }, $execution: { id: 'execution-r3' },
    $input: { first: () => ({ json: { body } }) }
  })[0];
  assert.equal(intake.json.ref, 'execution-r3');
  assert.equal(intake.json.id, undefined);
  const self = { json: { ...intake.json, id: 457, createdAt: intake.json.receivedAt, updatedAt: intake.json.receivedAt } };
  const execute = rows => {
    const response = { statusCode: 200, body: responseFor(probabilitiesFor(body.message, config.serviceAllowlist)) };
    const prepared = runCode('Code Safety and Judge Request', {
      $: name => name === 'Config and Validation' ? { first: () => intake } : { all: () => rows },
      $input: { all: () => rows }
    })[0];
    return runCode('Dedupe, Classify and Prepare', {
      $: name => ({ first: () => name === 'Config and Validation' ? intake : prepared }),
      $input: { first: () => ({ json: response }), all: () => [] }
    })[0].json;
  };
  const routine = execute([self]);
  assert.equal(routine.route, 'ack_prepared');
  assert.equal(routine.ackPrepared, true);
  assert.equal(routine.ref, 'execution-r3');
  assert.equal(execute([self, { json: { ...self.json, id: 456, ref: 'older-execution' } }]).label, 'duplicate');
});

test('Lookup parameters AND the date with nonempty contact; finalisation never matches execution ref against id', async () => {
  for (const record of workflow.nodes.filter(n => n.type === 'n8n-nodes-base.dataTable')) {
    assert.equal(record.parameters.columns?.value?.id, undefined);
    assert.equal(record.parameters.columns?.schema?.some(column => column.id === 'id'), record.parameters.columns ? false : undefined);
  }
  const expression = (value, intake) => value.startsWith('=') ? vm.runInNewContext(value.slice(3, -2), { $: () => ({ first: () => ({ json: intake }) }) }) : value;
  const names = ['Candidate Lookup (24h)', 'Phone Candidate Lookup (24h)'];
  for (const contact of [{ email: 'one@example.test', phone: '' }, { email: '', phone: '07700900000' }, { email: 'two@example.test', phone: '07700900001' }]) {
    const intake = { ...contact, receivedAt: '2026-11-30T22:00:00.000Z' };
    const keys = [];
    for (const name of names) {
      const params = node(name).parameters;
      assert.equal(params.matchType, 'allConditions');
      const conditions = params.filters.conditions.map(c => Object.fromEntries(Object.entries(c).map(([key, value]) => [key, expression(value, intake)])));
      assert.equal(conditions[0].condition, 'gte');
      assert.equal(conditions[0].keyValue, '2026-11-29T22:00:00.000Z');
      assert.ok(conditions[1].keyValue);
      keys.push(conditions[1].keyName);
    }
    if (contact.email && contact.phone) assert.deepEqual(keys, ['email', 'phone']);
  }
  assert.equal(node('Audit Finalisation').parameters.filters.conditions[0].keyName, 'ref');
  assert.equal(node('Audit Finalisation').parameters.filters.conditions[0].keyValue, '={{ $json.ref }}');
  assert.equal(workflow.connections['Candidate Lookup (24h)'].main[0][0].node, 'Phone Candidate Lookup (24h)');
});
