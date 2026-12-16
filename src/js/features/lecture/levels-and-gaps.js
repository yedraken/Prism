/* ---------- Levels: every version keeps the same core ---------- */
function coreList(l) {
  if (l.coreIdeas?.length) return l.coreIdeas;
  return (l.mustRemember || []).map((idea, i) => ({ id:"K" + (i + 1), idea, terms:topicWords(idea).slice(0, 3) }));
}
function coreMissing(l, overview, sections) {
  const hay = norm(`${overview} ${(sections || []).map(x => `${x.heading} ${x.teaching}`).join(" ")}`);
  return coreList(l).filter(k => {
    const t = (k.terms?.length ? k.terms : topicWords(k.idea)).map(norm).filter(Boolean);
    return t.length && t.filter(w => hay.includes(w.slice(0, Math.max(4, w.length - 2)))).length < Math.ceil(t.length / 2);
  });
}
/* ---------- Filling what the sources leave out ---------- */
function gapsHtml(l) {
  const gaps = l.gaps || [];
  return `<div class="stack lec-block" id="gapBlock"><h3>What these sources leave out</h3>
    ${gaps.length ? gaps.map((g, i) => `<label class="check"><input type="checkbox" data-gap="${i}" checked><span class="small">${esc(g)}</span></label>`).join("") : `<p class="small muted">No gaps were found. If something important is missing, add it here.</p>`}
    <label class="field"><span>Anything else missing? (optional)</span><input id="gapExtra" type="text" autocomplete="off"></label>
    <div class="row"><button class="btn" data-act="gap-fill">Add what's missing to the lecture</button></div>
    <p class="small muted">Searches for new sources first, then uses 1 AI call. Anything that isn't backed by a source gets labelled.</p></div>`;
}
/* A free search for each gap, so a source can answer it before the AI's memory does. */
async function gapSources(l, gaps) {
  const wiki = async g => {
    try {
      const j = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${l.topic} ${g}`)}&gsrlimit=2&prop=extracts&explaintext=1&exintro=1&format=json&origin=*`, 8000)).json();
      return Object.values(j.query?.pages || {}).map(p => ({ badge:"WIKIPEDIA", label:`WIKIPEDIA: ${p.title}`, url:`https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`, text:String(p.extract || "") })).filter(x => x.text.length > 140 && onTopic(`${x.label} ${x.text}`, l.topic));
    } catch { return []; }
  };
  const found = await Promise.all(gaps.slice(0, 4).map(async g => [...await wiki(g), ...await findEvidence(`${l.topic} ${g}`.slice(0, 120), l.topic)]));
  const have = new Set((l.sourceList || []).map(x => norm(x.label))), used = new Set(), start = (l.sourceList || []).length, out = [];
  found.flat().forEach(x => { const k = norm(x.label); if (have.has(k) || used.has(k) || out.length >= 6) return; used.add(k); out.push({ ...x, id:`S${start + out.length + 1}`, text:x.text.slice(0, 2500) }); });
  return out;
}
async function fillGaps(l, gaps, el) {
  const d = DISCIPLINES[l.discipline || S.discipline]; el.textContent = "Searching for sources…";
  const fresh = await gapSources(l, gaps); el.textContent = "Filling the gaps…";
  const r = await ai(fillGapsPrompt({ l, d, gaps, fresh }), { strong:true, fresh:true });
  const made = (Array.isArray(r.sections) ? r.sections : []).filter(x => String(x.teaching || "").trim() && String(x.heading || "").trim());
  if (!made.length) throw new Error(r.stillOpen?.[0] || "The model didn't add anything. Try again.");
  const ids = new Set(fresh.map(x => x.id)), citing = new Set();
  const first = l.sections.length; scrubIds(l, made, [...fresh.map(x => x.id), ...(l.sourceList || []).map(x => x.id)]);
  made.forEach(x => {
    const { flashcards, ...sec } = x; sec.sources = (sec.sources || []).filter(i => ids.has(i)); sec.sources.forEach(i => citing.add(i));
    sec.added = uid(); sec.fromAI = !sec.sources.length; if (sec.fromAI) sec.confidence = /high/i.test(sec.confidence) ? "medium" : sec.confidence || "medium";
    l.sections.push(sec); // In place, because the saved level versions share this list.
    l.flashcards = [...(l.flashcards || []), ...(flashcards || []).map(c => ({ ...c, section:l.sections.length, addedFrom:sec.added }))];
  });
  const kept = fresh.filter(x => citing.has(x.id));
  if (kept.length) {
    l.source = [l.source, ...kept.map(i => `[${i.id} · ${i.label}]\n${i.text}`)].filter(Boolean).join("\n\n====\n\n");
    l.sourceList = [...(l.sourceList || []), ...kept.map(i => ({ ...i, ...scoreSource(i, l.discipline || S.discipline), text:undefined }))];
  }
  const done = new Set(made.map(x => norm(x.gap))), left = gaps.filter(g => !done.has(norm(g)) && made.length < gaps.length);
  l.gaps = [...(l.gaps || []).filter(g => !gaps.includes(g)), ...left.filter(g => !(r.stillOpen || []).some(o => norm(o).includes(norm(g)))), ...(Array.isArray(r.stillOpen) ? r.stillOpen.map(String) : [])];
  factCheck(l); S.lecKey = null; renderLecture(); saveSession(); packRefresh();
  $("teach-" + first)?.scrollIntoView({ behavior:"smooth", block:"center" });
  if (kept.length && S.ai.verify) backgroundCheck(l);
  return { added:made.length, sourced:made.filter(x => (x.sources || []).length).length };
}
/* A level's rewrite comes back as plain sections, so the labels on additions have to be carried over. */
function carryAdded(to, from) {
  const extra = from.filter(x => x.added);
  if (!extra.length || !to) return;
  if (to.length === from.length) from.forEach((x, i) => { if (x.added) Object.assign(to[i], { added:x.added, fromAI:x.fromAI, gap:x.gap }); });
  else extra.forEach(x => { if (!to.some(y => y.added === x.added)) to.push(x); });
}
async function switchLevel(lvl) {
  const l = S.lecture, d = DISCIPLINES[l.discipline || S.discipline], from = l.level || effectiveLevel();
  l.versions ||= {}; l.versions[from] ||= { overview:l.overview, sections:l.sections }; l.versions[from].claimStat = l.claimStat || null;
  if (!l.versions[lvl]) {
    const core = coreList(l);
    const prompt = levelPrompt({ l, d, lvl, core });
    let r = await ai(prompt), miss = coreMissing(l, r.overview, r.sections);
    if (miss.length) {
      const second = await ai(`${prompt}\n\nYour previous version left these out, so include them:\n- ${miss.map(k => k.idea).join("\n- ")}`, { strong:true });
      const again = coreMissing(l, second.overview, second.sections);
      if (Array.isArray(second.sections) && again.length <= miss.length) { r = second; miss = again; }
    }
    if (!Array.isArray(r.sections) || !r.sections.length) throw new Error("The model didn't return a new version. Try again.");
    (r.sections || []).forEach((x, i) => { const was = (l.versions[from]?.sections || l.sections || [])[i]; if (!x.worked?.input && was?.worked) x.worked = was.worked; if (!x.downstream && was?.downstream) x.downstream = was.downstream; if (!x.move && was?.move) x.move = was.move; if (was?.diagram) x.diagram = was.diagram; if (was?.figure) x.figure = was.figure; if (was?.show) { x.show = was.show; if (was.chart) x.chart = was.chart; } }); // A level change never loses the worked examples.
    l.versions[lvl] = { overview:r.overview || l.overview, sections:r.sections, missing:miss.map(k => k.idea) };
  }
  scrubIds(l, l.versions[lvl]); carryAdded(l.versions[lvl].sections, l.sections);
  Object.assign(l, { overview:l.versions[lvl].overview, sections:l.versions[lvl].sections, level:lvl, claimStat:l.versions[lvl].claimStat || null }); factCheck(l);
  S.lecKey = null; renderLecture(); saveSession(); packRefresh();
}
function levelBar(l) {
  const cur = l.level || "intermediate", made = l.versions || {};
  return `<div class="stack" style="gap:5px"><div class="seg" id="lecLevels">${["beginner", "intermediate", "advanced"].map(v => `<button data-act="lec-level" data-l="${v}" aria-pressed="${v === cur}">${v[0].toUpperCase() + v.slice(1)}${made[v] && v !== cur ? " ✓" : ""}</button>`).join("")}</div></div>`;
}
function coreBlock(l) {
  const core = coreList(l); if (!core.length) return "";
  const miss = l.versions?.[l.level]?.missing || [];
  return `<div class="core"><h3>The core of this topic</h3><p class="small muted">These stay the same at every level.</p><ul>${core.map(k => `<li>${esc(k.idea)}</li>`).join("")}</ul>${miss.length ? `<p class="small sample-tag">This version didn't fully cover: ${esc(miss.join(" "))}</p>` : ""}</div>`;
}

