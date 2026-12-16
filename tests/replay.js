// Checks real AI replies against the app. Put AI logs or diagnostics files downloaded from
// Settings > Diagnostics into tests/fixtures, then run: node tests/replay.js
const APP = require('./_app'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
(async () => {
  const dir = path.join(__dirname, 'fixtures'), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
  const entries = files.flatMap(f => { const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return (d.entries || d.aiLog || []).map(e => ({ ...e, file: f })); });
  if (!entries.length) { console.log('No recorded replies in tests/fixtures yet.'); return; }
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(APP);
  const res = await p.evaluate(list => list.map(e => {
    if (e.error && !e.reply) return { ...e, verdict: 'call failed: ' + e.error };
    let v; try { v = parseJson(e.reply); } catch (x) { return { ...e, verdict: 'not valid JSON: ' + x.message }; }
    const probs = shapeProblems(shapeOf(e.prompt), v); return { ...e, verdict: probs.length ? probs.join('; ') : 'ok' };
  }).map(({ file, job, shape, model, effort, ms, verdict }) => ({ file, job, shape, model, effort, ms, verdict })), entries);
  await b.close();
  const by = {}; res.forEach(r => { const k = r.shape || r.job; (by[k] ||= []).push(r); });
  Object.entries(by).forEach(([k, v]) => { const bad = v.filter(r => r.verdict !== 'ok'), t = v.map(r => r.ms).sort((a, b) => a - b);
    console.log(`${k}: ${v.length - bad.length} of ${v.length} usable, usual time ${(t[Math.floor(t.length / 2)] / 1000).toFixed(1)}s`); bad.forEach(r => console.log(`   ${r.model} ${r.effort || ''}: ${r.verdict}`)); });
  const bad = res.filter(r => r.verdict !== 'ok').length; console.log(`\n${res.length - bad} of ${res.length} recorded replies are usable by this version.`);
})();
