// Joins the source files in src/ into the single-file app.
// Writes app/src/main/assets/index.html (for the Android app) and prism.html (for a browser).
// Usage: node build.js          builds
//        node build.js --check  fails if the built files are out of date
//
// The scripts share one global scope, so their order matters. src/js/order.txt lists every script once, in load order
// (lines starting with # are notes). The build refuses a script that is missing from the list, or listed but missing.
// It also keeps the code easy to change:
//   - a script over 32 KB is reported, so files stay small enough to read whole;
//   - scripts in core/ must be pure logic: no page, storage or network. They run in Node, in tests/unit.js.
const fs = require('fs'), path = require('path'), at = (...p) => path.join(__dirname, ...p);
const JS = at('src/js'), read = f => fs.readFileSync(f, 'utf8').replace(/\n$/, '');
const walk = d => fs.readdirSync(d, { withFileTypes:true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.relative(JS, path.join(d, e.name))] : []);
const order = read(path.join(JS, 'order.txt')).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
const files = walk(JS).map(f => f.split(path.sep).join('/')), fail = m => { console.error(m); process.exit(1); };
const unlisted = files.filter(f => !order.includes(f)), missing = order.filter(f => !files.includes(f)), twice = order.filter((f, i) => order.indexOf(f) !== i);
if (unlisted.length || missing.length || twice.length) fail(`src/js/order.txt is out of step.${unlisted.length ? `\n  Not listed: ${unlisted.join(', ')}` : ''}${missing.length ? `\n  Listed but missing: ${missing.join(', ')}` : ''}${twice.length ? `\n  Listed twice: ${twice.join(', ')}` : ''}`);
const IMPURE = /\bdocument\.|\bwindow\.|\blocalStorage\b|\bfetch\(|\bawait ai\(|\$\(\s*["'`]|\bnavigator\./;
const impure = order.filter(f => f.startsWith('core/')).flatMap(f => read(path.join(JS, f)).split('\n').map((l, i) => IMPURE.test(l.replace(/\/\*.*?\*\/|\/\/.*$/g, '')) ? `${f}:${i + 1}` : null).filter(Boolean));
if (impure.length) fail('core/ must be pure logic, but these lines touch the page, storage or network:\n  ' + impure.join('\n  '));
const broken = order.flatMap(f => { try { new Function(read(path.join(JS, f))); return []; } catch (e) { return [`${f}: ${e.message}`]; } });
if (broken.length) fail('Each script must parse on its own, so a file never ends half way through a statement:\n  ' + broken.join('\n  '));
// A function defined in two files is silently replaced by the later one, for every script on the page.
const owner = new Map(), clash = [];
order.forEach(f => { for (const [, name] of read(path.join(JS, f)).matchAll(/^(?:async )?function\*? ([\w$]+)/gm)) { if (owner.has(name)) clash.push(`${name}: ${owner.get(name)} and ${f}`); owner.set(name, f); } });
if (clash.length) fail('Each function name must be used once, because the scripts share one page and the later one wins:\n  ' + clash.join('\n  '));
const js = order.map(f => read(path.join(JS, f))).join('\n'), css = read(at('src/styles.css'));
const html = fs.readFileSync(at('src/index.html'), 'utf8').replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
try { new Function(js); } catch (e) { fail('The combined script has a syntax error: ' + e.message); }
const big = order.map(f => [f, fs.statSync(path.join(JS, f)).size]).filter(([, n]) => n > 32 * 1024);
const targets = [at('app/src/main/assets/index.html'), at('prism.html')];
if (process.argv.includes('--check')) {
  const stale = targets.filter(t => !fs.existsSync(t) || fs.readFileSync(t, 'utf8') !== html);
  if (stale.length) fail('Out of date, run node build.js: ' + stale.map(t => path.relative(__dirname, t)).join(', '));
  console.log('Built files are up to date.');
} else {
  targets.forEach(t => fs.writeFileSync(t, html));
  console.log(`Built ${order.length} script files and the styles into ${(html.length / 1024).toFixed(0)} KB.`);
}
if (big.length) console.log(`Over 32 KB, worth splitting: ${big.map(([f, n]) => `${f} (${(n / 1024).toFixed(0)} KB)`).join(', ')}`);
