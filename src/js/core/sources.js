/* Source ids belong in the reference list, never in sentences. Only ids this lecture really has are touched,
   so a real term like the S1 nerve root or heart sound stays. */
const SAYS = "(?:says?|argues?|notes?|reports?|states?|claims?|suggests?|shows?|finds|found|describes?|explains?|adds?)";
function cleanIds(text, ids) {
  if (!ids.length) return text;
  const id = `(?:${ids.join("|")})`, list = `${id}(?:\\s*(?:,|;|and|&|\\+|·)\\s*${id})*`;
  return String(text)
    .replace(new RegExp(`\\s*[\\[(]\\s*(?:sources?\\s+)?${list}(?:\\s*·[^\\])]*)?\\s*[\\])]`, "gi"), "")
    .replace(new RegExp(`(^|[.!?]\\s+)(?:according to|as (?:stated|noted|shown|described) (?:in|by)|as)\\s+(?:source\\s+)?${list}(?:\\s+${SAYS})?\\b,?\\s*(\\S)`, "gi"), (m, a, c) => a + c.toUpperCase())
    .replace(new RegExp(`,?\\s*\\b(?:according to|as (?:stated|noted|shown|described) (?:in|by)|as)\\s+(?:source\\s+)?${list}(?:\\s+${SAYS})?\\b,?`, "gi"), "")
    .replace(new RegExp(`\\bsources?\\s+${list}\\b`, "gi"), "the sources")
    .replace(new RegExp(`(^|[.!?]\\s+)${list}\\s+(?:and\\s+${list}\\s+)?${SAYS}\\s+(?:that\\s+)?(\\S)`, "g"), (m, a, c) => a + c.toUpperCase())
    .replace(/ +([.,;:])/g, "$1").replace(/ {2,}/g, " ");
}
const NOT_PROSE = new Set(["sources", "source", "sourceList", "quote", "id", "prompt", "cards", "notes", "topic", "sig", "madeBy", "claimStat"]);
function scrubIds(l, node = l, ids = (l.sourceList || []).map(x => x.id)) {
  if (!ids.length || !node || typeof node !== "object") return node;
  Object.keys(node).forEach(k => {
    if (NOT_PROSE.has(k)) return;
    if (typeof node[k] === "string") node[k] = cleanIds(node[k], ids); else if (node[k] && typeof node[k] === "object") scrubIds(l, node[k], ids); // Never undefined: that would fall back to the whole lecture and loop.
  });
  return node;
}
function sourceTier(b = "") {
  if (/STANFORD|INTERNET ENCYCLOPEDIA/.test(b)) return [72, "Scholarly encyclopedia"];
  if (/WIKISOURCE/.test(b)) return [58, "Primary text"];
  if (/ART INSTITUTE/.test(b)) return [60, "Museum record"];
  if (/WIKIBOOKS/.test(b)) return [46, "Open textbook"];
  if (/TRANSCRIPT/.test(b)) return [40, "Video transcript"];
  if (/STATPEARLS/.test(b)) return [66, "Medical reference"];
  if (/CROSSREF|OPENALEX|DOAJ|EUROPE PMC/.test(b)) return [62, "Published paper"];
  if (/^REFERENCE/.test(b)) return [55, "Reference site"];
  if (/PDF/.test(b)) return [50, "Your PDF"];
  if (/WIKIPEDIA/.test(b)) return [45, "Wikipedia"];
  if (/VAULT/.test(b)) return [32, "Your Vault"];
  if (/CLIPPED|SHARED/.test(b)) return [32, "Web clipping"];
  if (/YOUTUBE/.test(b)) return [25, "Video page"];
  return [30, "Your notes"];
}
function scoreSource(s, key) {
  const [base, name] = sourceTier(s.badge), reasons = [`${name}: ${base}`]; let score = base;
  if (s.retracted) { score -= 50; reasons.push("Retracted paper: -50"); }
  if (/CROSSREF|OPENALEX|DOAJ|EUROPE PMC/.test(s.badge || "") && String(s.text || "").length < 1200) { score -= 12; reasons.push("Abstract only: -12"); }
  if (/CROSSREF|OPENALEX|DOAJ|EUROPE PMC/.test(s.badge || "") && /\b(?:meta-analy|systematic review|registered report|multi-?(?:lab|site)|replicat)/i.test(`${s.label || s.title || ""} ${String(s.text || "").slice(0, 700)}`)) { score += 8; reasons.push("Review, meta-analysis or replication: +8"); }
  if (s.fit === "side" || s.fit === "off") { score -= 10; reasons.push("Only touches the topic: -10"); }
  if (s.copyOf) reasons.push(`Likely copied from or shared with ${s.copyOf}`);
  if (s.cited > 0) { const c = Math.round(Math.min(15, Math.log10(s.cited + 1) * 5)); score += c; reasons.push(`${s.cited} citations: +${c}`); }
  if (FAST_MOVING.has(key) && s.year) {
    const age = new Date().getFullYear() - s.year;
    if (age <= 5) { score += 8; reasons.push(`Recent (${s.year}): +8`); } else if (age >= 15) { score -= 8; reasons.push(`Older (${s.year}): -8`); }
  }
  return { score: Math.max(0, Math.min(100, score)), reasons };
}
/* Copies of one publisher count once, so five Wikipedia sections are not five witnesses. */
const family = s => s.fam || (s.badge || s.label || "").split(/[·:]/)[0].trim();
const shingles = t => { const w = norm(t).split(" "), out = new Set(); for (let i = 0; i + 5 <= w.length; i++) out.add(w.slice(i, i + 5).join(" ")); return out; };
const NEGATORS = new Set(["not", "no", "never", "none", "nor", "neither", "without", "cannot", "nothing", "nobody", "isnt", "arent", "wasnt", "werent", "doesnt", "dont", "didnt", "wont", "cant", "couldnt", "shouldnt", "wouldnt", "hasnt", "havent", "hadnt", "fail", "fails", "failed", "lack", "lacks", "lacked"]);
const POLAR = new Set([...NEGATORS, "less", "more", "fewer", "increase", "increases", "increased", "decrease", "decreases", "decreased", "rise", "rises", "fall", "falls", "higher", "lower", "only", "rarely"]);
const joinNt = t => norm(t).replace(/\bcan t\b/g, "cannot").replace(/\bwon t\b/g, "will not").replace(/\b(\w+)n t\b/g, "$1 not").replace(/\bcan not\b/g, "cannot");
/* A quote counts if it's in the source word for word, or if 85% of its words sit close together there.
   Every "not", "more" or "fails" in the quote must be there too, and the source can't add a "not" the quote leaves out. */
function quoteFound(q, text) {
  const a = joinNt(q), t = joinNt(text); if (a.length < 12) return false;
  if (t.includes(a)) return true;
  const qw = a.split(" "), need = [...new Set(qw.filter(w => w.length > 3 || POLAR.has(w)))]; if (need.length < 3) return false;
  const tw = t.split(" "), want = new Set(need), span = qw.length * 2;
  for (let i = 0; i < tw.length; i++) {
    if (!want.has(tw[i])) continue;
    const got = new Set(); let end = i;
    for (let j = i; j < Math.min(tw.length, i + span); j++) if (want.has(tw[j])) { got.add(tw[j]); end = j; }
    if (got.size / need.length < tune("quoteMatch") || need.some(w => POLAR.has(w) && !got.has(w))) continue;
    if (tw.slice(i, end + 1).some(w => NEGATORS.has(w) && !qw.includes(w))) continue;
    return true;
  }
  return false;
}
const BADGE_NAMES = { WIKIPEDIA:"Wikipedia", WIKIBOOKS:"Wikibooks", OPENALEX:"OpenAlex", CROSSREF:"Crossref", "EUROPE PMC":"Europe PMC", DOAJ:"DOAJ", STATPEARLS:"StatPearls", PDF:"PDF", "STANFORD ENCYCLOPEDIA OF PHILOSOPHY":"Stanford Encyclopedia of Philosophy", "INTERNET ENCYCLOPEDIA OF PHILOSOPHY":"Internet Encyclopedia of Philosophy" };
function refParts(x) {
  const label = String(x.label || ""), at = label.indexOf(": "), badge = at > 0 ? label.slice(0, at).split(" · ")[0].trim() : "", title = at > 0 ? label.slice(at + 2) : label;
  return { title, from:BADGE_NAMES[badge] || (badge && badge !== badge.toUpperCase() ? badge : badge.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())) };
}
function lectureText(l) {
  if (!l) return "";
  return [`Overview: ${l.overview}`, `Breadth: ${(l.breadth || []).map(b => `${b.angle} (${b.why})`).join("; ")}`,
    ...(l.sections || []).map(x => `${x.heading}: ${x.teaching}${x.worked?.input ? ` Worked example: ${x.worked.input} → ${x.worked.steps || ""} → ${x.worked.output}.` : ""}`),
    ...(l.conflicts || []).map(c => `Disputed: ${c.issue}. ${Array.isArray(c.positions) ? c.positions.map(p => `${(p.sources || []).map(i => refParts((l.sourceList || []).find(x => x.id === i) || { label:"One source" }).title).join(" and ")} says ${p.claim}`).join("; ") : c.positions}${c.why ? ` Why they differ: ${c.why}` : ""} Status: ${c.verdict || "unresolved"}.`),
    ...(l.debates || []).map(x => `Expert debate: ${x.issue}. ${x.summary}`),
    ...(l.gaps || []).map(g => `Gap: ${g}`)].join("\n");
}
/* ---------- Disagreement search ----------
   Heuristic: scoreSource and rankPositions rate how well supported each side is.
   Search: iterative deepening over disputes. Depth 1 is the two sides, each with a verified quote.
   Depth 2 asks why they differ. Depth 3 looks for outside evidence. Each round expands only the
   highest-priority open disputes, and settled ones are pruned, so calls go where they change the answer.
   Results are kept between rounds, so no level is searched twice. */
const FAST_MOVING = new Set(["lifesci", "psychology", "wellbeing", "physsci"]);
/* A model sometimes writes where a quote is from inside the quote ("Section 2: …"), or puts quotation marks round it. The words themselves are what has to match. */
const bareQuote = q => typeof q === "string" ? q.trim().replace(/^(?:section|passage|part)\s*\d+\s*[:.,–—-]+\s*/i, "").replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").replace(/\s+/g, " ").trim() : "";
/* Which text a quote comes from, trying the one it was said to be from first. -1 if none has it. */
function quoteHome(q, texts, said = -1) {
  const find = bareQuote(q), has = t => bareQuote(find) && String(t || "").replace(/\s+/g, " ").includes(find); if (find.length < 12) return -1;
  return has(texts[said]) ? said : texts.findIndex(has);
}
