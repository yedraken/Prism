/* Reads a formula such as "P*(1+r/100)^t" and works it out. It only knows numbers, names and the functions below, so a formula
   written by a model is never run as code. */
/* Between whole numbers a factorial follows the gamma function, so its curve is smooth. */
function factorial(n) {
  if (!(n >= 0) || n > 170) return NaN; const near = Math.round(n); let r = 1;
  if (Math.abs(n - near) < 1e-9) { for (let i = 2; i <= near; i++) r *= i; return r; }
  let z = n + 1; while (z < 9) r *= z++; return Math.sqrt(2 * Math.PI / z) * (z / Math.E) ** z * Math.exp(1 / (12 * z) - 1 / (360 * z ** 3)) / r;
}
const FORMULA_FUNCTIONS = { sin:Math.sin, cos:Math.cos, tan:Math.tan, asin:Math.asin, acos:Math.acos, atan:Math.atan, sinh:Math.sinh, cosh:Math.cosh, tanh:Math.tanh, exp:Math.exp, ln:Math.log, log:Math.log10, log10:Math.log10, log2:Math.log2, sqrt:Math.sqrt, abs:Math.abs, floor:Math.floor, ceil:Math.ceil, round:Math.round, sign:Math.sign, min:Math.min, max:Math.max,
  if:(c, a, b) => c ? a : b, mod:(a, b) => ((a % b) + b) % b, normal:(x, m = 0, s = 1) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)), fact:n => factorial(n), choose:(n, k) => { let r = 1; for (let i = 1; i <= k && i < 400; i++) r *= (n - k + i) / i; return Math.round(r); } };
const FORMULA_NUMBERS = { pi:Math.PI, π:Math.PI, e:Math.E };
function readFormula(source, names = []) {
  const known = new Set(names), text = plainMath(source, false).replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/√\s*\(/g, "sqrt(").replace(/√\s*([\w.]+)/g, "sqrt($1)").replace(/\*\*/g, "^")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, s => "^(" + [...s].map(c => c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("") + ")");
  if (!text.trim() || text.length > 240) return null;
  const tokens = []; const re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([A-Za-zα-ωΑ-Ω][\wα-ωΑ-Ω₀-₉]*'?)|(<=|>=|==|[-+*/^(),<>=|!]))/giy;
  let at = 0;
  while (at < text.length) {
    if (!text.slice(at).trim()) break;
    re.lastIndex = at; const m = re.exec(text); if (!m) return null; at = re.lastIndex;
    if (m[1]) tokens.push({ n:+m[1] });
    else if (m[2]) {
      let id = m[2];
      if (known.has(id) || Object.hasOwn(FORMULA_FUNCTIONS, id) || Object.hasOwn(FORMULA_NUMBERS, id)) tokens.push({ id });
      else { // "2xy" or "xt": letters run together mean multiplied, when each one is known.
        const parts = []; while (id) { const hit = [...known].sort((a, b) => b.length - a.length).find(k => id.startsWith(k)) || (Object.keys(FORMULA_NUMBERS).find(k => id === k)); if (!hit) return null; parts.push({ id:hit }); id = id.slice(hit.length); }
        tokens.push(...parts);
      }
    } else tokens.push({ op:m[3] });
  }
  if (!tokens.length || tokens.length > 160) return null;
  let i = 0, bars = 0, used = new Set();
  const peek = op => tokens[i]?.op === op, take = op => peek(op) && !!++i;
  const fail = () => { throw Error("formula"); };
  const compare = () => { let a = sum(); const op = tokens[i]?.op; if (["<", ">", "<=", ">=", "=", "=="].includes(op)) { i++; const l = a, r = sum(); a = v => { const x = l(v), y = r(v); return op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : op === ">=" ? x >= y : Math.abs(x - y) < 1e-9; }; } return a; };
  const sum = () => { let a = product(); for (;;) { if (take("+")) { const l = a, r = product(); a = v => l(v) + r(v); } else if (take("-")) { const l = a, r = product(); a = v => l(v) - r(v); } else return a; } };
  const starts = () => { const t = tokens[i]; return !!t && (t.n !== undefined || t.id !== undefined || t.op === "(" || t.op === "|" && !bars); };
  const inside = read => { const was = bars; bars = 0; const x = read(); bars = was; return x; }; // A bracket starts afresh, so |(2|x|)| reads properly.
  const product = () => { let a = minus(); for (;;) { if (take("*")) { const l = a, r = minus(); a = v => l(v) * r(v); } else if (take("/")) { const l = a, r = minus(); a = v => l(v) / r(v); } else if (starts()) { const l = a, r = power(); a = v => l(v) * r(v); } else return a; } };
  const minus = () => take("-") ? (r => v => -r(v))(minus()) : take("+") ? minus() : power();
  const power = () => { let base = atom(); while (take("!")) base = (n => v => factorial(n(v)))(base); if (!take("^")) return base; const up = minus(); return v => base(v) ** up(v); };
  const atom = () => {
    const t = tokens[i++]; if (!t) fail();
    if (t.n !== undefined) return () => t.n;
    if (t.op === "(") { const x = inside(compare); if (!take(")")) fail(); return x; }
    if (t.op === "|") { bars++; const x = sum(); bars--; if (!take("|")) fail(); return v => Math.abs(x(v)); }
    if (t.id === undefined) fail();
    if (known.has(t.id)) { used.add(t.id); return v => +v[t.id]; }
    if (Object.hasOwn(FORMULA_NUMBERS, t.id)) { const n = FORMULA_NUMBERS[t.id]; return () => n; }
    const f = FORMULA_FUNCTIONS[t.id]; if (!f) fail();
    if (!take("(")) { const x = power(); return v => f(x(v)); } // "sin x"
    const args = [inside(compare)]; while (take(",")) args.push(inside(compare)); if (!take(")") || args.length > 6) fail();
    return v => f(...args.map(a => a(v)));
  };
  try { const run = compare(); if (i !== tokens.length) return null; return { run:values => { const x = +run(values); return Math.abs(x) < 1e300 ? x : NaN; }, uses:[...used] }; } catch { return null; }
}
/* A number people can read: 1,234 · 0.052 · 3.2 million. */
function niceNumber(x) {
  if (!Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  if (a === 0) return "0";
  if (a >= 1e15 || a < 1e-4) { const [m, e] = x.toExponential(2).split("e"); return `${+m} × 10${[...String(+e)].map(c => UPPER[c]).join("")}`; }
  for (const [n, word] of [[1e12, " trillion"], [1e9, " billion"], [1e6, " million"]]) if (a >= n) return +(x / n).toPrecision(3) + word;
  return (+x.toPrecision(a >= 1000 ? 6 : a >= 100 ? 4 : 3)).toLocaleString("en-GB", { maximumSignificantDigits:6 }).replace(/^-/, "−");
}
/* What marks along an axis say. Close together, they need more digits than a number usually gets. */
function tickWords(list, year = false) {
  const step = list.length > 1 ? Math.abs(list[1] - list[0]) : 0, most = Math.max(...list.map(Math.abs)); if (!step || most >= 1e6 || step < 1e-4) return list.map(niceNumber);
  let dp = 0; while (dp < 6 && Math.abs(step * 10 ** dp - Math.round(step * 10 ** dp)) > 1e-6 * step * 10 ** dp) dp++; return list.map(x => x.toLocaleString("en-GB", { maximumFractionDigits:dp, useGrouping:!year }).replace(/^-/, "−").replace(/^−0$/, "0"));
}
/* Tidy marks along an axis. */
function niceTicks(lo, hi, want = 5) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / want, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw * .999) || 10 * p, out = [];
  for (let x = Math.ceil(lo / step - 1e-9) * step; x <= hi + step * 1e-6 && out.length < 12; x += step) out.push(+x.toPrecision(12) + 0);
  return out;
}
