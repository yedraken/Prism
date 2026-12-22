// Runs every test against the built app, several at a time. A test that fails is tried once more on its own.
// Usage: node tests/run.js [name ...]
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const skip = new Set(['run.js', 'replay.js']);
const all = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !f.startsWith('_') && !skip.has(f)).map(f => f.slice(0, -3));
const wanted = process.argv.slice(2), tests = wanted.length ? all.filter(t => wanted.includes(t)) : all;
const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
const run = name => new Promise(done => {
  const p = spawn(process.execPath, [path.join(__dirname, name + '.js')], { cwd: out }); let text = '';
  const timer = setTimeout(() => p.kill(), 150000);
  p.stdout.on('data', d => text += d); p.stderr.on('data', d => text += d);
  p.on('close', code => { clearTimeout(timer); fs.writeFileSync(path.join(out, name + '.log'), text); done({ name, ok: code === 0 && !/^FAIL\b/m.test(text) && !/errs \[\s*['"]/.test(text) }); });
});
(async () => {
  const queue = [...tests], results = [];
  await Promise.all(Array.from({ length: Math.min(6, queue.length) }, async () => { while (queue.length) results.push(await run(queue.shift())); }));
  for (const r of results.filter(r => !r.ok)) { const again = await run(r.name); r.ok = again.ok; r.retried = true; }
  results.sort((a, b) => a.name.localeCompare(b.name)).forEach(r => console.log(`${r.ok ? 'pass' : 'FAIL'}  ${r.name}${r.retried ? '  (second try)' : ''}`));
  const bad = results.filter(r => !r.ok);
  // The end of each failed log is shown here, so a failure on GitHub can be read without downloading anything.
  for (const r of bad) console.log(`\n--- ${r.name}\n${fs.readFileSync(path.join(out, r.name + '.log'), 'utf8').replace(/\x1b\[\d+m/g, '').slice(-2500)}`);
  console.log(`\n${results.length - bad.length} of ${results.length} passed.${bad.length ? ' Logs are in tests/out.' : ''}`);
  process.exit(bad.length ? 1 : 0);
})();
