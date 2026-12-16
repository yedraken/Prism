const VAGUE = /\b(?:one|another|a) (?:study|critic|paper|source|author|scholar|review|article|account)\b|\b(?:the|these) sources (?:test|show|say|describe|report|name|suggest|note|argue|find|found|give|put|trace|use)\b|\bin these sources\b/gi;
const vagueCount = t => (String(t || "").match(VAGUE) || []).length;
/* Removes "I" from calculations, which the model sometimes adds when told to say that it calculated. */
const impersonal = t => String(t || "").replace(/,?\s*(?:which|as) I (?:have )?(?:computed|calculated|worked out|derived)(?: (?:it|this|myself))?\b/gi, "").replace(/\bI (?:have )?(?:computed|calculated|worked out) (?:that )?/g, "").replace(/(^|[.!?]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase());
/* ---------- Free checks on length and unexplained abbreviations ---------- */
/* Abbreviations everyone reading in English already knows, so a lecture needn't spell them out. */
const ACRONYM_OK = new Set("NOT AND OR IF THEN ALL NO TRUE FALSE DNA RNA ATP ADP UK US USA EU UN NHS WHO GDP IQ AI PDF HIV AIDS COVID BCE CE AD BC CEO TV PC OK AM PM ID URL USB GPS NASA".split(" "));
const DEF_STOP = new Set(["of", "and", "the", "to", "in", "for", "on", "by", "a", "an", "with", "at"]);
/* An expansion matches an abbreviation when some word starts with its first letter and the rest of its letters follow in order,
   so "antidiuretic hormone" matches ADH and "syndrome of inappropriate antidiuretic hormone secretion" matches SIADH. */
const initialsMatch = (acr, words) => {
  const want = acr.replace(/[^A-Za-z]/g, "").toLowerCase(), ws = String(words).split(/[\s-]+/).filter(Boolean);
  if (want.length < 2 || ws.length > 12) return false;
  return ws.some((w, k) => { if (w[0].toLowerCase() !== want[0] || DEF_STOP.has(w.toLowerCase())) return false; const rest = ws.slice(k).join(" ").toLowerCase(); let i = 0; for (const ch of rest) if (ch === want[i]) i++; return i >= want.length; });
};
const FORMULA_OK = new Set("H2O CO2 O2 N2 H2 NaCl KCl HCl NaOH CaCO3 NH3 CH4 H2SO4 HNO3 C6H12O6 NaHCO3 PhD".split(" "));
function acronymsIn(text, topic = "") {
  const out = [], seen = new Set();
  // A token with at least 2 capitals that starts with two of them or is mostly capitals: SIADH, ENaC, NKCC2, NT-proBNP, FEurate. Not McDonald or DeepSeek.
  for (const m of String(text).matchAll(/\b[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*\b/g)) {
    const a = m[0], core = a.split("-")[0], caps = (a.match(/[A-Z]/g) || []).length, letters = (a.match(/[A-Za-z]/g) || []).length;
    if (caps < 2 || a.length > 14 || !(/^[A-Z]{2}/.test(a) || caps / letters >= .4)) continue;
    if (seen.has(a) || ACRONYM_OK.has(core) || FORMULA_OK.has(a) || /^[IVXLCDM]+$/.test(core) || new RegExp(`\\b${core}\\b`).test(topic)) continue;
    seen.add(a); out.push({ a, at:m.index });
  }
  return out;
}
/* The teaching up to the end of the sentence where an abbreviation first appears must spell it out:
   "antidiuretic hormone (ADH)", "ADH (antidiuretic hormone)", "ADH, short for…", "known as ADH". */
function undefinedTerms(sections, topic = "") {
  const all = (sections || []).map(x => String(x.teaching || "")).join("\n");
  return acronymsIn(all, topic).filter(({ a, at }) => {
    const end = all.slice(at).search(/[.!?](\s|$)/), upto = all.slice(0, end < 0 ? all.length : at + end + 1), esc2 = a.replace(/[-]/g, "\\-");
    const before = new RegExp(`([A-Za-z][A-Za-z\\s'-]{3,80})\\(\\s*${esc2}\\s*\\)`).exec(upto), after = new RegExp(`\\b${esc2}\\s*\\(([^)]{4,90})\\)`).exec(upto);
    if (before && before[1].trim().split(/\s+/).length >= 2) return false; // "the epithelial sodium channel (ENaC)" is the usual way to define one, whatever its letters stand for.
    if (after && /[a-z]{3}/.test(after[1])) return false;
    return !new RegExp(`\\b${esc2},? (?:short for|stands for|meaning|which means|or)\\b|\\b(?:known as|called|abbreviated(?: as| to)?|named) ${esc2}\\b|\\b(?:also called|also known as|known as|or) [^.]{0,60}\\bor ${esc2}\\b`, "i").test(upto);
  }).map(x => x.a);
}
/* The free fix: where the lecture's own key terms give an abbreviation's full name, it is added at first use, with no AI call. */
function spellOut(r, topic = "") {
  const secs = Array.isArray(r?.sections) ? r.sections : [], terms = Array.isArray(r?.keyTerms) ? r.keyTerms : [], fixed = [];
  undefinedTerms(secs, topic).forEach(a => {
    let full = "";
    for (const k of terms) {
      const t = String(k?.term || ""), mean = String(k?.meaning || ""), paren = new RegExp(`^(.+?)\\s*\\(\\s*${a}\\s*\\)$`).exec(t.trim()) || new RegExp(`^${a}\\s*\\((.+?)\\)$`).exec(t.trim());
      if (paren && initialsMatch(a, paren[1])) { full = paren[1].trim(); break; }
      if (t.trim() === a) { const head = mean.split(/[:;,.(—–]/)[0].trim(); if (head.split(/\s+/).length <= 9 && initialsMatch(a, head)) { full = head; break; } }
      if (t.trim() !== a && /\s/.test(t.trim()) && initialsMatch(a, t) && t.split(/\s+/).length <= 9 && !/[()]/.test(t)) { full = t.trim(); break; }
    }
    if (!full || !/\s/.test(full) || full.length <= a.length) return; // An expansion has more than one word, never the abbreviation itself.
    const x = secs.find(s => new RegExp(`\\b${a}\\b`).test(s.teaching || "")); if (!x) return;
    x.teaching = x.teaching.replace(new RegExp(`\\b${a}\\b`), `${a} (${full})`); fixed.push(a);
  });
  return fixed;
}
function checkLecture(r, ids, topic = "") {
  const out = [], secs = Array.isArray(r.sections) ? r.sections : [];
  if (secs.length < 3) out.push("Write at least 3 teaching sections.");
  // Formal and tool topics need to be shown in action, so most sections must carry a worked example.
  if (["formal_procedural", "transfer_tool"].includes(normMode(r.topic_mode, S.discipline)) && secs.filter(x => !x.worked?.input || !x.worked?.output).length > Math.floor(secs.length / 2)) out.push(`topic_mode is ${normMode(r.topic_mode, S.discipline)}, so give each section a "worked" example (input, steps, output) and a "downstream" hook.`);
  const cited = new Set(secs.flatMap(x => x.sources || []).filter(i => ids.includes(i)));
  const missing = ids.filter(i => !cited.has(i));
  if (ids.length > 2 && cited.size < Math.ceil(ids.length * .5)) out.push(`Draw on more of the sources. Not yet used: ${missing.join(", ")}.`);
  // Only a lecture that hides who said what almost everywhere is sent back, since a rewrite costs a whole call.
  const vague = secs.reduce((a, x) => a + vagueCount(x.teaching), 0);
  if (vague >= 6) out.push(`Say who holds each view or found each result. The lecture says "the sources", "one study" or "one critic" ${vague} times. Use the names the sources give.`);
  // Soft problems ride along when a rewrite happens anyway; only a clear miss sends the lecture back on its own.
  // There is no length check: a lecture may run long when the topic needs it to be understood.
  const soft = [], undef = undefinedTerms(secs, topic);
  const spell = `Spell out ${undef.join(", ")} in full the first time ${undef.length === 1 ? "it is" : "each is"} used, as in "antidiuretic hormone (ADH)".`;
  if (undef.length >= 2) out.push(spell); else if (undef.length) soft.push(spell);
  out.soft = soft; return out;
}
