/* ---------- Free checks on every reply ---------- */
/* Figures and formulas compare as values (a formula at 5 awkward points); words compare as stems, and a "not" just before one counts against it. */
/* Words that deny the term after them. "Fails" and "lacks" don't: "the rule fails at extremes" still names the extremes. */
const ANCHOR_NEG = new Set([...NEGATORS].filter(w => !/^(?:fail|lack)/.test(w)));
const CLAUSE_NEG = /\b(?:(?:it|this|that) (?:is|s|was) (?:a myth|false|not true|untrue|wrong|a mistake|a misconception) that|myth that|contrary to|unlike|rather than|instead of|not because|wrongly|mistakenly)\b/;
function anchorIn(reply, a) {
  const r = supers(reply), b = supers(a);
  if (/\d|[=^√π]/.test(b)) {
    const want = answerValues(b);
    if (want.length && answerValues(r).some(v => want.some(w => closeTo(v, w, 0)))) return true;
    if (b.includes("=")) return r.split(/[,;]|\band\b/).some(seg => seg.includes("=") && sameFormula(seg, b));
    if (!/[a-z]{3,}/i.test(b)) return factFound(b, plain(r));
  }
  const want = stemsOf([a]); if (!want.length) return norm(r).includes(norm(a)) && norm(a).length > 0;
  // Sentence by sentence, so "It's a myth that X…" and "Unlike X…" count against X, not just a "not" right beside it.
  let neg = false;
  for (const sen of sentences(r)) {
    const ws = norm(sen).replace(/\b(\w+n) t\b/g, "$1t").split(" "), st = ws.map(w => stemsOf([w])[0] || "");
    const found = want.filter(x => st.includes(x)); if (found.length < Math.ceil(want.length * .6)) continue;
    if (/\b(?:not|no|never|without|non)\b/i.test(a)) return true;
    const at = st.indexOf(found[0]);
    if (ws.slice(Math.max(0, at - 3), at).some(w => ANCHOR_NEG.has(w)) || CLAUSE_NEG.test(ws.slice(0, at).join(" "))) neg = true; else return true;
  }
  return neg ? "neg" : false;
}
function socCheck(reply, anchors, l, o = {}) {
  const notes = [], min = o.min ?? 6;
  if (socWords(reply) < min) return { pass:false, score:0, hits:[], notes:[min > 3 ? "Write a full sentence or two." : "Give an answer, even a short one."] };
  const hits = [], negated = [], syn = o.syn || {};
  // In a defence, rejecting a term is part of the argument, so it still counts as using it.
  anchors.forEach(a => { const ms = [a, ...(syn[a] || [])].map(x => anchorIn(reply, x)); if (ms.includes(true) || (o.negOk && ms.includes("neg"))) hits.push(a); else if (ms.includes("neg")) negated.push(a); });
  const trapped = (o.traps || []).filter(t => anchorIn(reply, t) === true);
  const need = o.need ?? (o.strict ? Math.ceil(anchors.length * 2 / 3) : Math.max(1, Math.ceil(anchors.length / 2)));
  // Figures from the question's own case count as sourced, since application questions bring new numbers.
  const own = `${lectureText(l)} ${(l.coreIdeas || []).map(k => k.idea).join(" ")} ${o.extra || ""}`, hay = `${l.source || ""} ${own}`, bad = factsMissing(reply, l.source || "", own).filter(f => !derived(f, reply, plain(hay)) && !rounded(f, hay));
  if (bad.length) notes.push(`Check ${bad.length === 1 ? "this figure" : "these figures"}: ${bad.slice(0, 3).join(", ")}. ${bad.length === 1 ? "It isn't" : "They aren't"} in your sources.`);
  if (o.negOk) negated.length = 0; // In a defence, rejecting a term is part of the argument.
  negated.forEach(a => notes.push(`You wrote “${a}” in a sentence that denies it. Check that's what you mean.`));
  trapped.forEach(t => notes.push(`“${t}” is the rival or mistaken idea here. Is that what your sources say?`));
  // Naming a scholar, study or place makes sense for an argument or a mechanism, not for working a truth table.
  // Only an argument or interpretation needs a named scholar, study or text; a mechanism answered in plain words is fine.
  // Names from the question's own case count too.
  const caseNames = (String(o.extra || "").match(/\b[A-Z][a-z]{3,}\b/g) || []).filter(w => !/^(?:The|This|That|What|When|Which|Using|Explain|Give|Suppose|Imagine|Here)$/.test(w));
  const named = topicMode(l) === "discursive" || (["psychology", "socsci", "history"].includes(l.discipline || S.discipline) && !appliedMode(l)); // Evidence-led fields name their studies.
  const vague = o.strict && named && !anchored(reply) && ![...namesIn(l), ...caseNames].some(n => new RegExp(`\\b${n}\\b`).test(reply)); if (vague) notes.push("Name something specific: a scholar, study, figure, place or text.");
  const pass = hits.length >= need && !bad.length && !negated.length && !trapped.length && !vague;
  // Only missing the expected words, with nothing wrong found, is the one fail a person's own phrasing might overturn.
  return { pass, score:pass ? 100 : hits.length ? 50 : 0, hits, notes, wordsOnly:!pass && hits.length < need && !bad.length && !negated.length && !trapped.length };
}
/* "1.6449" and "around 67" are fair roundings of 1.644934 and 67.4, so they aren't reported as missing. */
function rounded(f, hay) {
  const m = /^(\d+)(?:\.(\d+))?/.exec(String(f)); if (!m) return false;
  const v = parseFloat(m[0]), tol = .5 * 10 ** -(m[2]?.length || 0) + 1e-9;
  return (String(hay).replace(/(\d),(?=\d)/g, "$1").match(/\d+(?:\.\d+)?/g) || []).slice(0, 4000).some(n => Math.abs(+n - v) <= tol && n.length >= m[0].length);
}
/* Names the lecture uses: capitalised words it never writes in lower case. So "Baumeister's model…" counts as specific even at the start of an answer. */
const namesIn = l => l._names ||= (t => [...new Set(t.match(/\b[A-Z][a-z]{3,}/g) || [])].filter(w => !new RegExp(`\\b${w.toLowerCase()}\\b`).test(t)).slice(0, 80))(`${lectureText(l)} ${(l.coreIdeas || []).map(k => k.idea).join(" ")}`);
const CAUSAL = /\b(?:because|since|so that|therefore|thus|hence|which means|leads? to|led to|causes?|caused|due to|as a result|in order to|explains?|means that)\b|→|->/i;
function socCheckWhy(reply, c, l) {
  if (socWords(reply) < 10 || !CAUSAL.test(reply)) return { pass:false, score:0, hits:[], notes:["Say why: give the reason or mechanism, with a word like “because”."] };
  const r = socCheck(reply, c.anchors, l, { need:1, min:10, syn:c.syn, traps:c.traps });
  if (!r.pass && !r.notes.length) { const m = new Set(stemsOf([c.model])), got = stemsOf([reply]).filter(w => m.has(w)).length; if (got >= 3) return { pass:true, score:100, hits:[], notes:[] }; }
  return r;
}
function socCheckNarrow2(reply, c, l) {
  const want = stemsOf([c.narrow2Answer]), got = new Set(stemsOf([reply]));
  if (want.length && want.filter(w => got.has(w)).length >= Math.ceil(want.length * .6)) return { pass:true, score:100, hits:[], notes:[] };
  if (!want.length && c.narrow2Answer && norm(reply).includes(norm(c.narrow2Answer))) return { pass:true, score:100, hits:[], notes:[] };
  return socCheck(reply, c.anchors, l, { need:1, min:1, syn:c.syn });
}
function socCheckDevil(reply, dv, s, l) {
  if (dv.misuse) return socCheck(reply, dv.terms, l, { need:Math.max(1, Math.ceil(dv.terms.length / 2)), min:12, negOk:true, extra:`${dv.q} ${dv.model || ""}` });
  if (socWords(reply) < 25) return { pass:false, score:0, hits:[], notes:["Take the challenge on in at least 3 or 4 sentences."] };
  const pool = [...new Set([...s.cart.skills.flatMap(c => c.anchors), ...dv.terms])], r = socCheck(reply, pool, l, { need:1, strict:true, min:25, negOk:true, extra:dv.q });
  if (r.pass && !/\b(?:because|however|but|whereas|although|flaw|assum|method|defin|sample|measure|evidence|data|confound|replicat|scope|reading|text)/i.test(reply)) return { pass:false, score:50, hits:r.hits, notes:["Engage with the argument itself: its evidence, method, definitions or reading."] };
  return r;
}
/* Exact, free checks a question can declare: equivalence by truth table, a countermodel, or a value. */
function socExact(reply, chk) {
  const fail = note => ({ pass:false, score:0, hits:[], notes:[note], exact:true }), ok = { pass:true, score:100, hits:[], notes:[], exact:true };
  if (chk.kind === "formula") {
    const fs = formulasIn(reply); if (!fs.length) return fail("Write the formula in symbols, such as (P ∧ Q) → R. You can type not, and, or, -> and <->.");
    if (fs.some(f => boolEquiv(f, chk.target))) return ok;
    const d = boolDiff(fs[fs.length - 1], chk.target); return fail(d && !d.bad ? `Your formula gives the wrong truth value when ${rowText(d)}.` : "That formula isn't equivalent to the right one.");
  }
  if (chk.kind === "countermodel") {
    const ps = chk.premises.map(parseBool), c = parseBool(chk.conclusion), vars = new Set([...boolVars(c), ...ps.flatMap(p => [...boolVars(p)])]), env = assignmentIn(reply, vars), miss = [...vars].filter(v => !(v in env));
    if (miss.length) return fail(`Give a true or false value for ${miss.join(", ")}, written like "${miss[0]} = T".`);
    const bad = ps.findIndex(p => !evalBool(p, env)); if (bad >= 0) return fail(`With your values, premise ${bad + 1} (${chk.premises[bad]}) is false.`);
    return evalBool(c, env) ? fail("With your values every premise is true, but so is the conclusion.") : ok;
  }
  const want = answerValues(chk.target);
  const hit = want.length ? answerValues(reply).some(v => want.some(w => closeTo(v, w, 0))) : supers(reply).split(/[,;]|\band\b/).some(seg => sameFormula(seg, chk.target));
  return hit ? ok : fail("That isn't the right value. Work it through again.");
}
const socDiagScore = (it, reply) => { const want = stemsOf([it.a]), got = new Set(stemsOf([reply])); return want.length && want.filter(w => got.has(w)).length / want.length >= .5 ? 1 : 0; };
const socWords = t => String(t || "").trim().split(/\s+/).filter(Boolean).length;
const supers = t => String(t || "").replace(/²/g, "^2").replace(/³/g, "^3");
