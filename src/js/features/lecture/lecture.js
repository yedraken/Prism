/* ---------- Lecture: collate, cross-check, teach ---------- */
function sourceSig() {
  const t = `${S.discipline}|${$("topic").value.trim()}|${packet()}`; let h = 5381;
  for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0;
  return h + ":" + t.length;
}
const lectureFresh = () => !!S.lecture && S.lecture.sig === sourceSig();
/* The study side follows the lecture, not the sidebar. */
const studyKey = () => S.lecture?.discipline || S.discipline;
function lectureState() {
  const l = S.lecture, side = $("topic").value.trim(); if (!l) return "none";
  if (side && (norm(side) !== norm(l.topic) || (l.discipline && l.discipline !== S.discipline))) return "other";
  // An empty sidebar, as after a reload, has nothing to conflict with the lecture.
  const empty = !S.cards.length && !$("notes").value.trim();
  return !side || empty || lectureFresh() ? "fresh" : "changed";
}
function renderStudyHead() {
  const d = DISCIPLINES[studyKey()];
  $("workEyebrow").textContent = S.lecture ? `${d.name}: ${S.lecture.topic}` : d.name; $("workTitle").textContent = d.model;
}
/* The workout belongs to one lecture, so a new lecture retires it. */
function clearWorkout() { S.cartridge = null; S.cartFor = null; S.answers = []; S.quality = ""; S.isSample = false; renderCartridge(); $("evaluation").hidden = true; }
/* Wikipedia-style numbers: in order of first use in the lecture, with every cited source listed at the end. */
function refNumbers(l) {
  const known = new Set((l.sourceList || []).map(x => x.id)), map = new Map(), add = i => { if (known.has(i) && !map.has(i)) map.set(i, map.size + 1); };
  (l.sections || []).forEach(x => (x.sources || []).forEach(add));
  (l.conflicts || []).forEach(c => Array.isArray(c.positions) && c.positions.forEach(p => (p.sources || []).forEach(add)));
  return map;
}
const refMarks = (l, ids, sec = -1) => { const m = refNumbers(l), nums = [...new Set(ids || [])].map(i => m.get(i)).filter(Boolean).sort((a, b) => a - b); return nums.map(n => `<sup class="ref"><button data-act="ref-go" data-n="${n}" data-s="${sec}" aria-label="Reference ${n}">[${n}]</button></sup>`).join(""); };
function refText(l, x) {
  const { title, from } = refParts(x), date = l.at ? `Retrieved ${new Date(l.at).toLocaleDateString("en-GB", { day:"numeric", month:"long", year:"numeric" })}.` : "";
  return [`${title}.`, from ? `${from}.` : "", x.url || "", x.url ? date : ""].filter(Boolean).join(" ");
}
/* Opens the source next to a claim, with the passage that matches it best highlighted. */
function openSource(n, sec) {
  const l = S.lecture, id = [...refNumbers(l).entries()].find(([, k]) => k === n)?.[0], x = l.sections?.[sec]; if (!id || !x) return false;
  const text = String(l.source || "").split("\n\n====\n\n").find(p => p.startsWith(`[${id} `)); if (!text) return false;
  const want = new Set(stemsOf([x.teaching])), paras = text.split(/\n+/).slice(1).filter(p => p.trim().length > 40);
  const score = p => norm(p).split(" ").map(stem2).filter(w => want.has(w)).length / Math.sqrt(Math.max(20, p.length / 6));
  const best = paras.reduce((a, p) => score(p) > score(a) ? p : a, paras[0] || "");
  const mark = p => esc(p).replace(/[^.!?]+[.!?]*/g, sent => norm(sent).split(" ").map(stem2).filter(w => want.has(w)).length >= 4 ? `<mark>${sent}</mark>` : sent);
  $("srcTitle").textContent = refParts((l.sourceList || []).find(s => s.id === id) || { label:id }).title;
  $("srcBody").innerHTML = `<p class="small muted">The passage that best matches “${esc(x.heading)}”.</p><p>${mark(best)}</p>`;
  $("srcFoot").innerHTML = `<button class="link" data-act="src-ref" data-n="${n}">Go to the reference</button>`;
  $("srcDlg").showModal(); return true;
}
function referencesHtml(l) {
  if (l.aiOnly || !l.sourceList?.length) return "";
  const m = refNumbers(l), cited = [...m.entries()].map(([id, n]) => ({ n, x:l.sourceList.find(s => s.id === id) })), rest = l.sourceList.filter(x => !m.has(x.id));
  const line = x => { const { title, from } = refParts(x); return `${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(title)}</a>` : esc(title)}.${from ? ` ${esc(from)}.` : ""}${x.copyOf ? ` <span class="muted">Repeats another source.</span>` : ""}`; };
  return `<div class="stack lec-block refs" id="references"><h3>References</h3>
    ${cited.length ? `<ol>${cited.map(({ n, x }) => `<li id="ref-${n}" class="small">${line(x)}</li>`).join("")}</ol>` : ""}
    ${rest.length ? `<p class="small muted"><b>Also read:</b> ${rest.map(x => esc(refParts(x).title)).join("; ")}</p>` : ""}
    <details><summary class="small">How these sources were rated</summary>${l.sourceList.map(x => `<p class="small">${esc(refParts(x).title)}${x.score != null ? ` <span class="mono">${x.score}/100</span>` : ""}${x.reasons ? `<br><span class="muted">${esc(x.reasons.join(", "))}</span>` : ""}</p>`).join("")}</details></div>`;
}
/* What goes into your notes: plain text, numbered references, and the list at the end. */
function lectureNote(l) {
  const m = refNumbers(l), mark = ids => [...new Set(ids || [])].map(i => m.get(i)).filter(Boolean).sort((a, b) => a - b).map(n => `[${n}]`).join("");
  const body = [l.overview, ...(l.sections || []).map(x => `${x.heading}\n${x.teaching}${mark(x.sources) ? " " + mark(x.sources) : ""}`),
    ...(l.conflicts || []).filter(c => Array.isArray(c.positions)).map(c => `Disputed: ${c.issue}\n${c.positions.map(p => `${p.claim} ${mark(p.sources)}`.trim()).join("\n")}${c.why ? `\nWhy they differ: ${c.why}` : ""}`),
    ...(l.debates || []).map(x => `Expert debate: ${x.issue}\n${x.summary}`), (l.gaps || []).length ? `What the sources leave out\n${l.gaps.join("\n")}` : ""].filter(Boolean).join("\n\n");
  const refs = [...m.entries()].map(([id, n]) => `[${n}] ${refText(l, l.sourceList.find(s => s.id === id))}`).join("\n");
  return { body, refs:refs ? `\n\nReferences\n${refs}` : "" };
}
const CAUSES = { definition:"Different definitions", scope:"Different scope or population", time:"Different dates or eras", method:"Different methods", data:"Different data", interpretation:"Different interpretation", error:"Likely error", apparent:"Only an apparent conflict", confidence:"Same direction, different certainty" };
const COMPATIBLE = new Set(["definition", "scope", "apparent"]);
/* Flags sources that share long runs of wording, so a copied page isn't counted as a second witness. */
function markCopies(items) {
  const sets = items.map(i => shingles(i.text));
  items.forEach((a, i) => {
    if (sets[i].size < 30) return;
    for (let j = 0; j < i; j++) {
      if (sets[j].size < 30) continue;
      const small = sets[i].size < sets[j].size ? sets[i] : sets[j], big = small === sets[i] ? sets[j] : sets[i];
      let same = 0; small.forEach(x => { if (big.has(x)) same++; });
      if (same / small.size >= tune("copyOverlap")) {
        const b = items[j], strength = x => scoreSource({ ...x, text:x.full || x.text }, S.discipline).score + Math.min(10, String(x.full || x.text).length / 2000);
        if (strength(a) > strength(b) && !b.copyOf) { b.copyOf = a.id; b.fam = family(a); } else { a.copyOf = b.id; a.fam = family(b); } // The fuller, more trusted source stays the witness.
        break;
      }
    }
  });
  return items;
}
function effectiveLevel() {
  if (S.ai.level !== "auto") return S.ai.level;
  const name = DISCIPLINES[S.discipline].name, recent = load("prism_calibration", []).filter(x => x.discipline === name).slice(0, 5);
  if (!recent.length) return "intermediate";
  const avg = recent.reduce((a, b) => a + b.score, 0) / recent.length;
  return avg >= 80 ? "advanced" : avg >= 55 ? "intermediate" : "beginner";
}
const LEVEL_TEXT = { beginner:"Assume no background. Define every term, use everyday analogies and go one idea at a time.", intermediate:"Assume the basics are known. Focus on mechanisms and connections.", advanced:"Assume strong background. Skip basics and focus on edge cases, debates and fine distinctions." };
function renderLevel() { const n = $("levelNote"); if (n) n.textContent = S.ai.level === "auto" ? `Auto is using ${effectiveLevel()}, based on your recent ${DISCIPLINES[S.discipline].name} scores.` : ""; }

/* ---------- Topics you've studied ---------- */
const studiedKey = l => `${l.discipline || S.discipline}|${norm(l.topic)}`;
function saveStudied(l) {
  const key = `${l.discipline}|${norm(l.topic)}`, had = load("prism_studied", []), old = had.find(x => x.key === key), all = had.filter(x => !(x.topic.toLowerCase() === l.topic.toLowerCase() && x.discipline === l.discipline));
  revive(key); // Studying it again brings it back after a progress reset. Earlier lectures in a series count as prerequisites, so passing a later one credits them.
  all.unshift({ key, topic:l.topic, discipline:l.discipline, prereqs:[...new Set([...(l.prerequisites || []).map(p => p.concept), ...(l.series?.prev || [])].filter(Boolean))], creditAt:old?.creditAt, socratic:old?.socratic, mode:topicMode(l), modeSet:l.modeSet || undefined, transferAt:old?.transferAt, date:Date.now() });
  kv.set("material:" + key, { text:lectureWords(l), at:Date.now() }); save("prism_studied", all.slice(0, 80));
}
