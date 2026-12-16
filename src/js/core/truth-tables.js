/* ---------- Truth tables: exact, free checks for logic answers ---------- */
/* Formulas use capital letters (and lower-case p, q, r, s) with ¬ ∧ ∨ → ↔ ⊕, or not, and, or, ->, <->, xor. The words true and false, 1 and 0, ⊤ and ⊥ are constants. */
function boolTokens(src) {
  let t = String(src || "").replace(/\bif and only if\b|\biff\b|<->|<=>|⇔|≡/gi, "↔").replace(/\bimplies\b|->|=>|⇒|⊃/gi, "→").replace(/\bxor\b|⊻/gi, "⊕")
    .replace(/&&|&|·|\band\b/gi, "∧").replace(/\|\||\||\bor\b/gi, "∨").replace(/\bnot\b|~|!/gi, "¬").replace(/\btrue\b|⊤/gi, "1").replace(/\bfalse\b|⊥/gi, "0")
    .replace(/(^|[^A-Za-z])([pqrs])(?![A-Za-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/([A-Z0-9)])\s*\bv\b\s*(?=[A-Z0-9(¬])/g, "$1∨");
  const out = [];
  for (const ch of t.replace(/\s+/g, "")) {
    if ("¬∧∨→↔⊕()".includes(ch)) out.push(ch);
    else if (ch === "1") out.push({ c:true }); else if (ch === "0") out.push({ c:false }); // T and F are letters like any other: questions use them for "trains" or "frozen".
    else if (/[A-Z]/.test(ch)) out.push({ v:ch }); else return null;
  }
  return out;
}
function parseBool(src) {
  const tk = boolTokens(src); if (!tk || !tk.length) return null;
  let i = 0;
  const bin = (op, next, right) => () => { let a = next(); if (!a) return null; while (tk[i] === op) { i++; const b = right ? bin(op, next, right)() : next(); if (!b) return null; a = { op, a, b }; if (right) break; } return a; };
  const atom = () => {
    const t = tk[i]; if (t === undefined) return null;
    if (t === "¬") { i++; const a = atom(); return a && { op:"¬", a }; }
    if (t === "(") { i++; const a = iff(); if (tk[i] !== ")") return null; i++; return a; }
    if (typeof t === "object") { i++; return t; }
    return null;
  };
  const and = bin("∧", atom), xor = bin("⊕", and), or = bin("∨", xor), imp = bin("→", or, true), iff = bin("↔", imp);
  const ast = iff(); return ast && i === tk.length ? ast : null;
}
const boolVars = (ast, s = new Set()) => { if (!ast) return s; if (ast.v) s.add(ast.v); if (ast.a) boolVars(ast.a, s); if (ast.b) boolVars(ast.b, s); return s; };
function evalBool(n, env) {
  if ("c" in n) return n.c; if (n.v) return !!env[n.v];
  const a = evalBool(n.a, env); if (n.op === "¬") return !a;
  const b = evalBool(n.b, env);
  return { "∧":a && b, "∨":a || b, "→":!a || b, "↔":a === b, "⊕":a !== b }[n.op];
}
/* Every row of the truth table, up to 6 letters (64 rows). */
function boolRows(vars) { const v = [...vars].sort().slice(0, 6), rows = []; for (let m = 0; m < 1 << v.length; m++) rows.push(Object.fromEntries(v.map((x, j) => [x, !!(m >> (v.length - 1 - j) & 1)]))); return rows; }
/* Returns null when the two formulas agree on every row, or the first row where they differ. */
function boolDiff(a, b) {
  const x = typeof a === "string" ? parseBool(a) : a, y = typeof b === "string" ? parseBool(b) : b; if (!x || !y) return { bad:true };
  const vars = new Set([...boolVars(x), ...boolVars(y)]); if (vars.size > 6) return { bad:true };
  return boolRows(vars).find(env => evalBool(x, env) !== evalBool(y, env)) || null;
}
const boolEquiv = (a, b) => boolDiff(a, b) === null;
/* Rows where every premise is true and the conclusion false. An empty list means the argument is valid. */
function countermodels(premises, conclusion) {
  const ps = premises.map(parseBool), c = parseBool(conclusion); if (!c || ps.some(p => !p)) return null;
  const vars = new Set([...boolVars(c), ...ps.flatMap(p => [...boolVars(p)])]); if (vars.size > 6) return null;
  return boolRows(vars).filter(env => ps.every(p => evalBool(p, env)) && !evalBool(c, env));
}
const rowText = env => Object.entries(env).map(([k, v]) => `${k} ${v ? "true" : "false"}`).join(", ");
/* Formulas written anywhere in a free answer: "I'd write it as ¬Q → P, since…" finds ¬Q → P. */
function formulasIn(text) {
  const t = String(text || "").replace(/\([^()]*[a-z]{3,}[^()]*\)/gi, " ; ") /* "(premise)", "(from 1 and 2)" are notes, not formula brackets. */.replace(/\bif and only if\b|\biff\b/gi, " ↔ ").replace(/\bimplies\b/gi, " → ").replace(/\bnot\b/gi, " ¬ ").replace(/\band\b/gi, " ∧ ").replace(/\bor\b/gi, " ∨ ").replace(/\bxor\b/gi, " ⊕ ")
    .replace(/<->|<=>/g, "↔").replace(/->|=>/g, "→").replace(/([A-Z)])\s+v\s+(?=[A-Z(¬~])/g, "$1 ∨ ").replace(/\b[A-Za-z]{2,}\b/g, ";")
    .replace(/(^|[^A-Za-z])([pqrs])(?![A-Za-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b[a-z]\b/g, ";").replace(/[^A-Z01¬∧∨→↔⊕()\s~!&|]/g, ";");
  return t.split(";").map(x => x.trim()).filter(x => /[A-Z]/.test(x)).map(x => parseBool(x)).filter(Boolean);
}
/* "P = T, Q false, R: 0" → { P:true, Q:false, R:false }. Only letters the question uses are read, so "a false start" is ignored. */
function assignmentIn(text, vars) {
  const env = {}, re = /\b([A-Za-z])\s*(?:=|:|is|be|as|→|->)?\s*(true|false|T|F|1|0|⊤|⊥)\b/gi; let m;
  while ((m = re.exec(String(text || "")))) { const k = m[1].toUpperCase(); if (vars.has(k)) env[k] = /^(true|t|1|⊤)$/i.test(m[2]); }
  return env;
}
/* ---------- Free checks against disguised recall ---------- */
const grams4 = t => { const w = norm(t).split(" ").filter(Boolean), s = new Set(); for (let i = 0; i + 3 < w.length; i++) s.add(w.slice(i, i + 4).join(" ")); return s; };
/* The lecture passage an answer copies: more than 65% of the answer's 4-word runs come from one sentence, or from two sentences
   in a row, so a two-sentence copy can't slip through by spreading across a full stop. */
function recallCopy(answer, lectureTxt) {
  const a = grams4(answer); if (a.size < 3) return "";
  const sens = sentences(String(lectureTxt || "").replace(/\n+/g, ". "));
  for (let i = 0; i < sens.length; i++) for (const win of [sens[i], `${sens[i]} ${sens[i + 1] || ""}`]) {
    const g = grams4(win); if (g.size < 3) continue; let n = 0; a.forEach(x => { if (g.has(x)) n++; }); if (n / a.size > .65) return sens[i].trim();
  }
  return "";
}
/* An application prompt needs a concrete case or input that isn't one of the lecture's own examples:
   a figure, a formula, a name, a quotation or code, plus at least 2 specifics the lecture never uses, and no copied sentence. */
function freshCase(text, lectureTxt) {
  const t = String(text || ""), hay = plain(lectureTxt || "");
  if (recallCopy(t, lectureTxt)) return false;
  const marked = anchored(t) || formulasIn(t).some(f => f.op) || /[{}<>=]|\bif\b.*\bthen\b/i.test(t);
  const specifics = [...new Set([...(t.match(/\d+(?:\.\d+)?/g) || []), ...(t.match(/\b[A-Z][a-z]{2,}\b/g) || []).map(w => w.toLowerCase()), ...contentWords(t)])];
  // In a formal topic the fresh input is a formula, not words: one the lecture never writes counts as 2 new specifics.
  const seen = lectureFormulas(lectureTxt), fs = formulasIn(t).filter(f => f.op), newFormulas = fs.filter(f => !seen.has(fmtBool(f))).length;
  // A derivation of 3 or more formula lines is itself a concrete input to work on.
  const novel = specifics.filter(w => !hay.includes(plain(w))).length + 2 * newFormulas + (fs.length >= 3 ? 2 : 0);
  // A figure, formula, name, quotation or code plus 2 new specifics, or a plain-words case with at least 4.
  return marked ? novel >= 2 : novel >= 4;
}
const fmtBool = n => !n ? "" : "c" in n ? (n.c ? "1" : "0") : n.v ? n.v : n.op === "¬" ? `¬${fmtBool(n.a)}` : `(${fmtBool(n.a)}${n.op}${fmtBool(n.b)})`;
let lecFormulaCache = { text:null, set:new Set() };
const lectureFormulas = txt => { if (lecFormulaCache.text !== txt) lecFormulaCache = { text:txt, set:new Set(formulasIn(txt).map(fmtBool)) }; return lecFormulaCache.set; };
