'use strict';
const fs = require('node:fs'), path = require('node:path'), { parse, evaluate } = require('./grade'), { execute } = require('./run-holdout'), D = require('./source-digest');
function main(argv) {
  const a = D.flags(argv,['--dev','--sealed','--cases','--labels','--out','--gate-enabled'],['--dev','--sealed']);
  const modes = Number(a.has('--dev')) + Number(a.has('--sealed')) + Number(a.has('--cases') || a.has('--labels'));
  if (modes !== 1 || a.has('--cases') !== a.has('--labels')) throw Error('one dataset mode required');
  const mode = a.has('--dev') ? 'dev' : a.has('--sealed') ? 'sealed' : 'custom', enabled = a.get('--gate-enabled') === 'true'; D.enable(enabled);
  const dir = path.join(D.root,mode === 'dev' ? 'fixtures/dev' : 'answer-key');
  const cases = parse(fs.readFileSync(mode === 'custom' ? a.get('--cases') : path.join(dir,'cases.json'),'utf8'));
  const labels = parse(fs.readFileSync(mode === 'custom' ? a.get('--labels') : path.join(dir,'labels.json'),'utf8'));
  const report = evaluate(cases,labels,execute(cases,{gateEnabled:enabled,mode}));
  D.write(a.get('--out') || path.join(D.root,'evidence/eval-' + mode + '.json'),report);
  console.log(JSON.stringify(report)); return report;
}
if (require.main === module) { try { main(process.argv.slice(2)); } catch { console.error('Evaluation failed; no case contents emitted'); process.exitCode = 1; } }
module.exports = { main };
