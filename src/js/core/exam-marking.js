const numberIn = v => { const n = +String(v ?? "").replace(/,/g, ""); return v != null && v !== "" && Number.isFinite(n) ? n : null; };
const closeTo = (a, b, tol) => Math.abs(a - b) <= Math.max(+tol || 0, Math.abs(b) * .01, 1e-6);
function numbersIn(text) {
  const t = String(text).replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d)\s*[×x*]\s*10\s*\^?\s*(-?\d+)/g, "$1e$2");
  return (t.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?(?:\/\d+)?/gi) || []).map(n => { const [a, b] = n.split("/"); return b ? +a / +b : +a; });
}
/* A small calculator, so 3/4, 75%, √2/2, 2π and 6.02×10^23 all count as the numbers they are. Variables are letters other than e. */
function evalExpr(src, vars = {}) {
  const s = String(src ?? "").toLowerCase().replace(/[×·∙]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/\*\*/g, "^").replace(/\s+/g, "");
  if (!s || s.length > 120) return null;
  const FN = [["sqrt", Math.sqrt], ["sin", Math.sin], ["cos", Math.cos], ["tan", Math.tan], ["ln", Math.log], ["log", Math.log10], ["exp", Math.exp], ["abs", Math.abs]];
  let i = 0;
  const fail = () => { throw new Error("bad"); };
  const atom = () => {
    if (s[i] === "(") { i++; const v = sum(); if (s[i] !== ")") fail(); i++; return v; }
    const m = /^(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/.exec(s.slice(i)); if (m) { i += m[0].length; return +m[0]; }
    for (const [name, fn] of FN) if (s.startsWith(name, i)) { i += name.length; return fn(s[i] === "(" ? atom() : unary()); }
    if (s.startsWith("pi", i)) { i += 2; return Math.PI; }
    const c = s[i]; if (c && c in vars) { i++; return vars[c]; }
    if (c === "e") { i++; return Math.E; }
    return fail();
  };
  const power = () => { const b = atom(); if (s[i] === "^") { i++; return Math.pow(b, unary()); } return b; };
  const unary = () => s[i] === "-" ? (i++, -unary()) : s[i] === "+" ? (i++, unary()) : power();
  const prod = () => { let v = unary(); for (;;) { if (s[i] === "*") { i++; v *= unary(); } else if (s[i] === "/") { i++; v /= unary(); } else if (s[i] && /[a-z(\d.]/.test(s[i])) v *= unary(); else return v; } };
  const sum = () => { let v = prod(); while (s[i] === "+" || s[i] === "-") { const o = s[i++], r = prod(); v = o === "+" ? v + r : v - r; } return v; };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}
/* Every value an answer could mean: plain numbers, percentages (as written and over 100) and worked expressions. */
function answerValues(text) {
  const t = String(text), out = numbersIn(t);
  (t.match(/-?\d+(?:\.\d+)?\s*%/g) || []).forEach(p => out.push(parseFloat(p) / 100));
  (t.match(/(?:(?<![a-z])(?:sqrt|ln|log|exp|sin|cos|tan|pi)(?![a-z])|[\d.+\-*\/^()×÷·−√π\s])+/gi) || []).map(r => r.trim()).filter(r => r.length > 1 && /\d|π|pi/i.test(r)).forEach(r => { const v = evalExpr(r); if (v !== null) out.push(v); });
  return out;
}
/* Two formulas are the same if they agree at 5 awkward points, such as 2(x + 1) and 2x + 2. */
/* Two formulas match if they agree wherever both are defined. Points where either is undefined, such as √(x − 10) at x = 1.37,
   are skipped instead of failing the answer, and at least 3 points where both are defined must agree. */
function sameFormula(p, q) {
  const side = t => String(t || "").split("=").pop(), names = (side(p) + side(q)).toLowerCase().replace(/sqrt|ln|log|exp|sin|cos|tan|pi|abs/g, "");
  const vars = [...new Set(names.match(/[a-df-z]/g) || [])]; if (!vars.length || vars.length > 3) return false;
  const pts = [1.37, -2.91, 0.43, 5.19, -0.83, 12.7, 0.071, 23.3, -7.4, 3.33, 47.9, 101.3];
  let agree = 0;
  for (let k = 0; k < pts.length; k++) {
    const env = Object.fromEntries(vars.map((n, j) => [n, pts[(k + j) % pts.length]])), a = evalExpr(side(p), env), b = evalExpr(side(q), env);
    if (a === null || b === null || !Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (Math.abs(a - b) > 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))) return false;
    if (++agree >= 5) return true;
  }
  return agree >= 3;
}
function sameAnswer(s, a) {
  const x = numberIn(s.finalValue) ?? evalExpr(s.finalAnswer), y = numberIn(a.finalValue) ?? evalExpr(a.finalAnswer);
  if (x !== null && y !== null) return closeTo(y, x, s.tolerance);
  if (sameFormula(s.finalAnswer, a.finalAnswer)) return true;
  const tidy = t => String(t || "").toLowerCase().replace(/\s+/g, ""), p = tidy(s.finalAnswer), q = tidy(a.finalAnswer); return !!p && !!q && (p === q || p.endsWith(q) || q.endsWith(p));
}
