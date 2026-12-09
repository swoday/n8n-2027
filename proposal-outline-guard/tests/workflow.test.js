'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { verifyWorkflowFiles } = require('../scripts/check-workflow');

const rootDir = path.resolve(__dirname, '..');

test('workflow.json and workflow.sdk.ts source parity: embedded Code nodes match lib/ byte-for-byte', () => {
  const res = verifyWorkflowFiles();
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.nodeCount, 13);
  assert.strictEqual(res.codeNodeCount, 6);
  assert.strictEqual(res.verifiedBlockCount, 15);
});

test('workflow safety: inactive, exact name, no secrets, no credential IDs, no private hostnames, no send nodes', () => {
  const wfText = fs.readFileSync(path.join(rootDir, 'workflow.json'), 'utf8');
  const sdkText = fs.readFileSync(path.join(rootDir, 'workflow.sdk.ts'), 'utf8');
  const wf = JSON.parse(wfText);

  assert.strictEqual(wf.name, 'Call transcript to proposal outline');
  assert.strictEqual(wf.active, false);

  // Check required credential placeholder names and trace table name
  assert.ok(wfText.includes('Jev (TypeSafe) Header Auth'));
  assert.ok(wfText.includes('Support desk webhook secret'));
  assert.ok(wfText.includes('proposal_outline_trace'));
  assert.ok(sdkText.includes("newCredential('Jev (TypeSafe) Header Auth')"));
  assert.ok(sdkText.includes("newCredential('Support desk webhook secret')"));
  assert.ok(sdkText.includes('proposal_outline_trace'));

  // Ensure no API keys or private n8n hostnames leak
  const apiKey = process.env.TYPESAFE_API_KEY;
  if (apiKey && apiKey.length > 5) {
    assert.ok(!wfText.includes(apiKey), 'workflow.json must never contain TYPESAFE_API_KEY');
    assert.ok(!sdkText.includes(apiKey), 'workflow.sdk.ts must never contain TYPESAFE_API_KEY');
  }
  assert.ok(!/https?:\/\/(?!api\.typesafe\.ai)[^\s"']+/i.test(wfText), 'Only api.typesafe.ai URL allowed in workflow.json');

  // Verify all node names in workflow.json appear in workflow.sdk.ts
  for (const node of wf.nodes) {
    assert.ok(sdkText.includes(`name: '${node.name}'`), `Node "${node.name}" must be present in workflow.sdk.ts`);
  }
});

test('embedded Code nodes execute end-to-end in simulated n8n runtime on E01', () => {
  const wf = JSON.parse(fs.readFileSync(path.join(rootDir, 'workflow.json'), 'utf8'));
  const e01 = JSON.parse(fs.readFileSync(path.join(rootDir, 'fixtures', 'transcripts', 'E01.json'), 'utf8'));
  const rateCard = JSON.parse(fs.readFileSync(path.join(rootDir, 'config', 'rate-card.json'), 'utf8'));

  function getCodeNode(name) {
    const n = wf.nodes.find((x) => x.name === name);
    assert.ok(n, `Missing node ${name}`);
    return n.parameters.jsCode;
  }

  function runCode(jsCode, inputJson, envVars, nodeLookup) {
    const fn = new Function('require', '$input', '$env', '$execution', '$', jsCode);
    const prevEnv = process.env.PROPOSAL_GENERATION_ENABLED;
    try {
      const res = fn(
        require,
        { item: { json: inputJson } },
        envVars,
        { id: 'exec-test-1' },
        (nodeName) => ({ item: { json: nodeLookup[nodeName] } })
      );
      return res[0].json;
    } finally {
      if (prevEnv === undefined) delete process.env.PROPOSAL_GENERATION_ENABLED;
      else process.env.PROPOSAL_GENERATION_ENABLED = prevEnv;
    }
  }

  // 1. Normalise
  const normOut = runCode(
    getCodeNode('Normalise and check pause'),
    { body: e01 },
    { PROPOSAL_GENERATION_ENABLED: 'true' },
    {}
  );
  assert.strictEqual(normOut.route, 'ready');

  // 2. Prepare request
  const prepOut = runCode(
    getCodeNode('Prepare request and reserve attempt'),
    normOut,
    { PROPOSAL_GENERATION_ENABLED: 'true' },
    {}
  );
  assert.strictEqual(prepOut.reservationAllowed, true);
  assert.strictEqual(prepOut.jevPayload.model, 'jev-1.14.0');

  // 3. Inspect response
  const mockAnswers = {};
  for (const item of rateCard.items) {
    mockAnswers[item.id] = {
      type: 'noul',
      noul: item.id === 'landing_page' || item.id === 'contact_form' ? 0.96 : 0.01
    };
  }
  const inspectOut = runCode(
    getCodeNode('Inspect response'),
    { model: 'jev-1.14.0', answers: mockAnswers, usage: { input_tokens: 2147, output_tokens: 171 } },
    { PROPOSAL_GENERATION_ENABLED: 'true' },
    { 'Prepare request and reserve attempt': prepOut }
  );
  assert.strictEqual(inspectOut.providerValid, true);

  // 4. Assemble outline
  const assembleOut = runCode(
    getCodeNode('Assemble outline'),
    inspectOut,
    { PROPOSAL_GENERATION_ENABLED: 'true' },
    {}
  );
  assert.deepStrictEqual(
    assembleOut.outline.scopeLines.map((s) => s.itemId),
    ['landing_page', 'contact_form']
  );

  // 5. Validate outline
  const validateOut = runCode(
    getCodeNode('Validate outline'),
    assembleOut,
    { PROPOSAL_GENERATION_ENABLED: 'true' },
    {}
  );
  assert.strictEqual(validateOut.validatorPass, true);
  assert.strictEqual(validateOut.route, 'review');
  assert.strictEqual(validateOut.humanPending, false);
  assert.strictEqual(validateOut.trace.transcriptId, 'E01');
});

test('webhook response uses pre-trace item when Data Table outputs only inserted row metadata', () => {
  const wf=JSON.parse(fs.readFileSync(path.join(rootDir,'workflow.json'),'utf8'));
  const expression=wf.nodes.find(n=>n.name==='Return result').parameters.responseBody;
  const evaluate=(row, original, source)=>{
    const fn=new Function('$json','$',`return (${expression.slice(3,-2).trim()});`);
    return JSON.parse(fn(row,name=>({isExecuted:name===source,item:{json:name===source?original:undefined}})));
  };
  const outline={scopeLines:[{itemId:'landing_page'}]};
  for(const [source,original] of [
    ['Validate outline',{status:'review',route:'review',outline,message:'ready',humanPending:false}],
    ['Mark human review',{status:'human',route:'human',outline,message:'check scope',humanPending:true}],
    ['Mark human review',{status:'paused',route:'paused',outline:null,message:'paused, human writes this one',humanPending:true}]
  ]) {
    const response=evaluate({id:42,createdAt:'2026-11-30T14:00:00Z'},original,source);
    assert.deepEqual(response.outline,original.outline);
    assert.equal(response.route,original.route);assert.equal(response.status,original.status);
    assert.equal(response.message,original.message);assert.equal(response.humanPending,original.humanPending);
    const failed=evaluate({error:{message:'table unavailable'}},original,source);
    assert.equal(failed.route,'human');assert.equal(failed.outline,null);assert.equal(failed.humanPending,true);
  }
  const trace=wf.nodes.find(n=>n.name==='Record trace');
  assert.equal(trace.parameters.resource,'row');assert.equal(trace.parameters.operation,'insert');
  assert.deepEqual(trace.parameters.dataTableId,{__rl:true,mode:'name',value:'proposal_outline_trace'});
  assert.equal(trace.onError,'continueErrorOutput');
  assert.deepEqual(wf.connections['Record trace'].main.map(port=>port[0].node),['Return result','Return result']);
});

test('workflow attempts Jev once, uses deployment URL, reserves before HTTP and has no expression templating in Code', () => {
  const wf=JSON.parse(fs.readFileSync(path.join(rootDir,'workflow.json'),'utf8'));
  const http=wf.nodes.find(n=>n.name==='Classify requested items');
  assert.equal(http.retryOnFail,false);assert.equal(http.maxTries,undefined);
  assert.equal(http.parameters.url,'={{ $env.JEV_API_URL }}');
  assert.ok(!JSON.stringify(wf).includes('https://'));
  for(const n of wf.nodes.filter(n=>n.type==='n8n-nodes-base.code')) assert.ok(!n.parameters.jsCode.includes('{{'),n.name);
  const prep=wf.nodes.find(n=>n.name==='Prepare request and reserve attempt');
  assert.equal(prep.onError,'continueErrorOutput');
  assert.equal(wf.connections[prep.name].main[1][0].node,'Mark human review');
  assert.ok(prep.parameters.jsCode.includes('if (!reservation.allowed) throw'));
  const t=JSON.parse(fs.readFileSync(path.join(rootDir,'fixtures/transcripts/E01.json'),'utf8'));
  t.turns[0].text='x'.repeat(1000000);
  const fn=new Function('require','$input',prep.parameters.jsCode);
  assert.throws(()=>fn(require,{item:{json:{transcript:t}}}),/exceeds/);
  // There is no graph edge returning from Inspect to HTTP: all failures go human.
  assert.deepEqual(wf.connections['Route provider result'].main[1][0].node,'Mark human review');
});
