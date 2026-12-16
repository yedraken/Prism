// Fast tests of the pure logic in src/js/core, in Node, with no browser: node tests/unit.js [name...]
// The data/ and core/ scripts are loaded in their build order into one shared scope, as in the app. The only app state
// core may read is the default discipline (S.discipline) and the tuning thresholds (tune), so those are stood in for here.
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = path.join(__dirname, '../src/js');
const order = fs.readFileSync(path.join(JS, 'order.txt'), 'utf8').split('\n').map(l => l.trim()).filter(l => /^(data|core)\//.test(l));
function loadCore(overrides = {}) {
  const ctx = vm.createContext({ console, S:{ discipline:'lifesci', ai:{ tune:{} }, ...overrides } });
  vm.runInContext(order.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n').replace(/^(?:const|let) /gm, 'var ') + // var, so tests can reach each name
    '\nvar tune = k => { const v = S.ai?.tune?.[k]; return Number.isFinite(+v) && v !== null && v !== "" ? +v : TUNE_DEFAULT[k]; };', ctx, { filename:'core.js' });
  return ctx;
}
let pass = 0, fail = 0;
const test = (name, fn) => { try { fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').join('\n     ')); } };
const eq = (got, want, msg = '') => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) throw new Error(`${msg ? msg + ': ' : ''}got ${g}, want ${w}`); };
const ok = (v, msg = 'expected true') => { if (!v) throw new Error(msg); };
module.exports = { loadCore, test, eq, ok };
if (require.main === module) {
  const want = process.argv.slice(2), dir = path.join(__dirname, 'unit');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.test.js') && (!want.length || want.some(w => f.includes(w)))).sort();
  const t0 = Date.now();
  for (const f of files) { console.log(`\n# ${f}`); require(path.join(dir, f)); }
  console.log(`\n${pass} passed, ${fail} failed, ${files.length} files, ${Date.now() - t0} ms.`);
  process.exit(fail ? 1 : 0);
}
