/* ---------- Prerequisite map: what a topic sits on, found before the lecture, checked against your own progress ----------
   The candidates arrive with the search's related-titles call, so finding them costs no extra AI call. Each says which part of
   the topic breaks without it, whether a short bridge is enough or it needs a full lecture, and carries a 15-second applied
   check marked on the device. A bridge chosen before the lecture is woven into the same lecture call; one added later reuses
   "Add what's missing" (1 call). A full lecture branches into the prerequisite and leaves the topic waiting on Today, and the
   prerequisite's lecture, drill and workout aim their transfer questions back at the topic that needs it. */
const GENERIC_PREREQ = /^(?:basic |introductory |general |elementary |high[- ]school )?(?:mathematics|maths|math|chemistry|biology|physics|algebra|statistics|critical thinking|reading|writing|logic|history|philosophy|economics|psychology|science|english|literacy|numeracy|study skills|anatomy|physiology|calculus)$/i;
/* Course-sized names, the topic itself and broken checks are dropped; "after" may only point at earlier items, so the map can't loop. */
function cleanPrereqs(raw, topic) {
  const out = [];
  (Array.isArray(raw) ? raw : []).forEach(p => {
    const title = String(p?.title || p?.concept || "").trim().replace(/\s+/g, " ");
    if (!title || title.length > 80 || GENERIC_PREREQ.test(title) || conceptMatch(title, topic) || out.some(x => norm(x.title) === norm(title))) return;
    const g = p.gate, opts = (Array.isArray(g?.options) ? g.options : []).map(x => String(x).trim()).filter(Boolean), ans = Math.round(+g?.answer);
    const gate = String(g?.q || "").trim() && opts.length >= 2 && opts.length <= 4 && new Set(opts.map(norm)).size === opts.length && ans >= 0 && ans < opts.length ? { q:String(g.q).trim(), ...shuffleOptions(g.q, opts, ans) } : null;
    out.push({ title, discipline:DISCIPLINES[p.discipline] ? p.discipline : "", breaks:String(p.breaks || "").trim(), why:String(p.why || "").trim(), depth:/found/i.test(p.depth) ? "foundation" : "bridge", after:(Array.isArray(p.after) ? p.after : []).map(String), gate, sections:[] });
  });
  out.forEach((x, i) => { x.after = [...new Set(x.after.map(a => out.slice(0, i).find(y => norm(y.title) === norm(a))?.title).filter(Boolean))]; });
  return out.slice(0, 5);
}

/* The lecture's own prerequisites (with the sections that need them) merged with what the search found (with the checks). */
function mapItems(l) {
  const topic = l?.topic || $("topic")?.value.trim() || "", found = l?.preItems || (S.preMap && S.preMap.topic === norm(topic) ? S.preMap.items : []);
  const items = (l?.prerequisites || []).filter(p => p.concept).map((p, i) => ({ title:String(p.concept), discipline:DISCIPLINES[p.discipline] ? p.discipline : "", why:String(p.why || ""), breaks:String(p.breaks || ""),
    sections:(Array.isArray(p.sections) ? p.sections : []).map(Number).filter(n => n > 0), depth:/found/i.test(p.depth) ? "foundation" : "bridge", essential:!!p.essential, check:p.check, answer:p.answer, gate:null, after:[], lecIndex:i }));
  found.forEach(f => { const m = items.find(x => conceptMatch(x.title, f.title));
    // A lecture's "breaks" like "Section 2" says less than the search's explanation, so the fuller one is kept.
    if (m) Object.assign(m, { gate:m.gate || f.gate, discipline:m.discipline || f.discipline, breaks:m.breaks && !/^sections?\s*\d/i.test(m.breaks) && m.breaks.length >= 25 ? m.breaks : f.breaks || m.breaks, after:f.after, depth:m.lecIndex !== undefined && l.prerequisites[m.lecIndex].depth ? m.depth : f.depth });
    else items.push({ ...f, sections:[], fromSearch:true }); });
  items.forEach((x, i) => { x.after = (x.after || []).map(a => items.slice(0, i).find(y => conceptMatch(y.title, a))?.title).filter(Boolean); });
  return items;
}
const findItem = (l, title) => mapItems(l).find(x => norm(x.title) === norm(title));
/* Your history decides each node's colour, for free: checks you passed or failed, topics studied, what your progress implies. */
function prereqStatus(it, stats = topicStats()) {
  const k = knownMap()[norm(it.title)], st = stats.find(t => conceptMatch(it.title, t.topic));
  if (k === "failed") return { s:"gap", chip:"bad", label:"Check missed" };
  if (k === "suspect") return { s:"suspect", chip:"warn", label:"Your mistakes point here" };
  if (st?.status === "Weak") return { s:"weak", chip:"bad", label:"Weak" };
  if (st?.status === "Fading") return { s:"fading", chip:"warn", label:"Fading" };
  if (k === "passed") return { s:"ok", chip:"good", label:"Passed the check" };
  if (k === "known") return { s:"ok", chip:"good", label:"You know this" };
  if (st?.status === "Strong") return { s:"ok", chip:"good", label:"Strong" };
  if (st) return { s:"learning", chip:"cool", label:"Studied" };
  if (kg().nodes.some(n => !isStub(n) && !n.data.queued && conceptMatch(it.title, n.data.label))) return { s:"ok", chip:"good", label:"In your graph" }; // A graded workout put it there.
  if (k === "implied") return { s:"ok", chip:"good", label:"Implied by your progress" };
  if (k === "gap") return { s:"gap", chip:"bad", label:"Not yet" };
  return { s:"untested", chip:"", label:"Untested" };
}
const hasBridge = (l, title) => (l?.sections || []).some(x => x.bridge && norm(x.heading).includes(norm(title)));
const builtFor = l => !!l && norm(l.topic) === norm($("topic")?.value.trim() || l.topic);
/* One node: what breaks without it, its status, its free check, and the two ways to fill it. */
function nodeHtml(it, l, stats, compact = false) {
  const st = prereqStatus(it, stats), built = !!l, open = S.gateOpen === norm(it.title), solid = st.s === "ok";
  const pick = (S.bridges || []).some(b => norm(b) === norm(it.title)), added = built && hasBridge(l, it.title), t = esc(it.title);
  const sub = built ? (added ? `<button class="btn" disabled>Sub-lecture added</button>` : `<button class="btn ${!solid && (it.depth === "bridge" || st.s === "fading" || st.s === "learning") ? "primary" : ""}" data-act="pm-sub" data-t="${t}">+ Sub-lecture (1 AI call)</button>`)
    : `<button class="btn ${pick ? "primary" : ""}" data-act="pm-bridge" data-t="${t}" aria-pressed="${pick}">${pick ? "Bridge added to the lecture" : "+ Bridge in the lecture (no extra call)"}</button>`;
  const full = `<button class="btn ${!solid && it.depth === "foundation" && (st.s === "gap" || st.s === "weak" || st.s === "suspect") ? "primary" : ""}" data-act="pm-full" data-t="${t}">Full lecture first</button>`;
  const test = it.gate && !["ok"].includes(st.s) ? `<button class="btn ${st.s === "untested" ? "primary" : ""}" data-act="pm-test" data-t="${t}">Test me (15s)</button>` : "";
  const gate = open && it.gate ? `<div class="scn-box small"><b>${esc(it.gate.q)}</b><div class="row">${it.gate.options.map((o, j) => `<button class="chipbtn" data-act="pm-gate" data-t="${t}" data-j="${j}">${esc(o)}</button>`).join("")}</div><p class="muted">Marked on your device. No AI call.</p></div>` : "";
  return `<div class="pm-node ${st.s}${it.after?.length && !compact ? " pm-deep" : ""}"><div class="spread"><strong>${t}</strong><span class="row"><span class="chip ${st.chip}">${esc(st.label)}</span><span class="chip">${it.depth === "foundation" ? "Foundation" : "Quick bridge"}</span></span></div>
    ${it.breaks || it.why ? `<p class="small">${it.breaks ? `Without it: ${esc(it.breaks)}` : esc(it.why)}</p>` : ""}${it.after?.length && !compact ? `<p class="small muted">Builds on ${esc(it.after.join(" and "))}.</p>` : ""}
    ${solid && !compact ? "" : `${gate}<div class="row">${test}${sub}${full}${st.s === "untested" || st.s === "gap" ? `<button class="link" data-act="pm-know" data-t="${t}">I know this</button>` : ""}</div>`}</div>`;
}
const pmLayer = (it, items, seen = new Set()) => { if (!it.after?.length || seen.has(it.title)) return 0; seen.add(it.title); return 1 + Math.max(...it.after.map(a => pmLayer(items.find(y => y.title === a) || {}, items, seen))); };
/* Prerequisites → this topic → what it unlocks. On the lecture page, or in the Sources pane before there's a lecture. */
function topicMapHtml(l) {
  const items = mapItems(l); if (!items.length) return "";
  const stats = topicStats(), sorted = items.map(it => [it, pmLayer(it, items)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const topic = l?.topic || $("topic").value.trim(), bridges = l ? (l.sections || []).filter(x => x.bridge).map(x => x.heading.replace(/^Foundation:\s*/i, "")) : S.bridges || [], down = l ? downstreamOf(l) : [];
  const solid = items.filter(it => prereqStatus(it, stats).s === "ok").length;
  return `<div class="stack lec-block topic-map"><h3>What ${esc(topic)} builds on</h3>
    <p class="small muted">${solid} of ${items.length} look solid from your progress. These come from the AI's general knowledge of the subject, not your sources. ${l ? "" : "Bridges you add are written into the start of the lecture in the same call."}</p>
    <div class="stack pm-layer">${sorted.map(it => nodeHtml(it, l, stats)).join("")}</div>
    <div class="pm-current"><b>${esc(topic)}</b>${bridges.length ? `<span class="small">With bridges: ${esc(bridges.join(", "))}</span>` : ""}${l?.forTarget?.parent ? `<span class="small">You're studying this for ${esc(l.forTarget.parent)}.</span>` : ""}</div>
    ${down.length ? `<div class="row pm-unlocks"><span class="small muted">Leads to:</span>${down.map(u => `<button class="chipbtn" data-act="study-topic" data-t="${esc(u)}">${esc(u)}</button>`).join("")}</div>` : ""}</div>`;
}
function renderPreMap() {
  const box = $("preMap"), panel = $("preMapPanel"); if (!box) return;
  const topic = $("topic").value.trim(), show = S.preMap && S.preMap.topic === norm(topic) && !(S.lecture && norm(S.lecture.topic) === norm(topic));
  panel.hidden = !show; box.innerHTML = show ? topicMapHtml(null) : "";
  renderSeries();
}
/* "Missing background?" under a section that needs a prerequisite you haven't shown you have. */
function missingBgHtml(l, i) {
  const stats = topicStats(), need = mapItems(l).filter(it => it.sections.includes(i + 1) && prereqStatus(it, stats).s !== "ok" && !hasBridge(l, it.title)); if (!need.length) return "";
  return `<details class="small missing-bg"><summary>Missing background?</summary><p class="muted">This section relies on:</p>${need.map(it => nodeHtml(it, l, stats, true)).join("")}</details>`;
}
/* Foundations added after the lecture sit at the end of the list, so nothing is renumbered, but they're shown first. */
const secOrder = l => { const idx = (l.sections || []).map((_, i) => i); return [...idx.filter(i => l.sections[i].bridge && l.sections[i].added), ...idx.filter(i => !(l.sections[i].bridge && l.sections[i].added))]; };

/* ---------- Filling a gap ---------- */
async function subLecture(l, it, el) {
  const gap = `Foundation: ${it.title}. Teach only what "${l.topic}" needs from it${it.breaks ? `, because without it ${it.breaks.replace(/^\w/, c => c.toLowerCase())}` : it.why ? `: ${it.why}` : ""}. Head the section "Foundation: ${it.title}".`;
  const before = l.sections.length, r = await fillGaps(l, [gap], el), made = l.sections.slice(before);
  made.forEach(x => { x.bridge = true; x.noGate = true; x.heading = `Foundation: ${it.title}`; }); // Filed under the prerequisite you asked for, whatever the reply's heading says.
  return { ...r, made:made.length };
}
/* A full lecture on the prerequisite first. The topic waits on Today, and the prerequisite's questions aim back at it. */
function branchFull(it) {
  // The map is for the lecture you're on, or, in Sources before any lecture, for the topic you've typed.
  const l = S.lecture && builtFor(S.lecture) ? S.lecture : null, parent = l?.topic || $("topic").value.trim(); if (!parent) return;
  const list = load("prism_waiting", []).filter(w => !(norm(w.topic) === norm(parent) && norm(w.waitingOn) === norm(it.title)));
  list.unshift({ id:uid(), topic:parent, discipline:l?.discipline || S.discipline, waitingOn:it.title, why:it.breaks || it.why || "", at:Date.now() });
  save("prism_waiting", list.slice(0, 20)); syncSoon();
  S.forTarget = { parent, parentDiscipline:l?.discipline || S.discipline, prereq:it.title, why:it.breaks || it.why || "" };
  if (it.discipline) setDiscipline(it.discipline);
  toast(`${parent} will wait on Today until you've studied ${it.title}.`);
  return startTopic(it.title);
}
/* Passing a topic's drill or workout implies the prerequisites you skipped: they turn light green, never the other way. */
function implyPrereqs(topic) {
  const l = S.lecture && norm(S.lecture.topic) === norm(topic) ? S.lecture : null; if (!l) return 0;
  const k = knownMap(), stats = topicStats(); let n = 0;
  mapItems(l).forEach(it => { if (prereqStatus(it, stats).s === "untested") { k[norm(it.title)] = "implied"; n++; } });
  if (n) save("prism_known", k); return n;
}
/* A drill answer that fails all the way down is traced to the prerequisite behind its section, if you haven't shown you have it. */
function prereqBehind(l, sectionNo) {
  const stats = topicStats(), list = mapItems(l).filter(it => it.sections.includes(sectionNo) && ["untested", "gap", "weak", "fading", "suspect", "learning"].includes(prereqStatus(it, stats).s));
  const it = list.find(x => x.depth === "foundation") || list[0]; if (!it) return null;
  const k = knownMap(); if (!k[norm(it.title)] || k[norm(it.title)] === "gap") { k[norm(it.title)] = "suspect"; save("prism_known", k); }
  return it;
}
/* After the build: woven bridges are marked, and the search's checks and the parent topic travel with the lecture. */
function afterBuildPrereqs(l, topic) {
  const found = S.preMap && S.preMap.topic === norm(topic) ? S.preMap.items : [];
  (l.sections || []).forEach(x => { if (/^Foundation\b/i.test(String(x.heading || ""))) { x.bridge = true; if (!(x.sources || []).length) { x.fromAI = true; if (/high/i.test(x.confidence)) x.confidence = "medium"; } } });
  if (found.length) l.preItems = found;
  if (S.forTarget && conceptMatch(S.forTarget.prereq, topic)) { l.forTarget = { parent:S.forTarget.parent, why:S.forTarget.why }; S.forTarget = null; }
  S.bridges = []; renderPreMap();
}

/* ---------- Waiting on Today ---------- */
/* Going back to a topic by any route clears it from Today. */
function clearWaiting(topic) { const all = load("prism_waiting", []); let n = 0; all.forEach(w => { if (!w.done && norm(w.topic) === norm(topic)) { w.done = true; w.edited = Date.now(); n++; } }); if (n) { save("prism_waiting", all); syncSoon(); } return n; }
function waitingPlan() {
  const studied = load("prism_studied", []);
  return load("prism_waiting", []).filter(w => !w.done).slice(0, 2).map(w => studied.some(x => conceptMatch(w.waitingOn, x.topic) && (x.date || 0) > w.at)
    ? { t:`Back to ${w.topic}`, d:`You've studied ${w.waitingOn}, which it was waiting on.`, b:"Resume", a:"wait-resume", v:w.id }
    : { t:`${w.topic} is waiting on ${w.waitingOn}`, d:w.why ? `Without it, ${w.why.replace(/^\w/, c => c.toLowerCase())}` : "Study the prerequisite first, then come back.", b:"Study it", a:"wait-study", v:w.id });
}

Object.assign(actions, {
  "pm-test": el => { const k = norm(el.dataset.t); S.gateOpen = S.gateOpen === k ? null : k; refreshMaps(); },
  "pm-gate": el => {
    const it = findItem(S.lecture && builtFor(S.lecture) ? S.lecture : null, el.dataset.t) || findItem(null, el.dataset.t); if (!it?.gate) return;
    const right = +el.dataset.j === it.gate.answer, k = knownMap(); k[norm(it.title)] = right ? "passed" : "failed"; save("prism_known", k); S.gateOpen = null; syncSoon();
    toast(right ? `Right. ${it.title} looks solid, so you can skip it.` : `Not quite: the answer is “${it.gate.options[it.gate.answer]}”. ${it.depth === "foundation" ? "A full lecture on it first is recommended." : "A quick bridge is recommended."}`);
    refreshMaps();
  },
  "pm-know": el => { const k = knownMap(); k[norm(el.dataset.t)] = "known"; save("prism_known", k); syncSoon(); refreshMaps(); },
  "pm-bridge": el => { const t = el.dataset.t, b = S.bridges ||= []; const i = b.findIndex(x => norm(x) === norm(t)); if (i >= 0) b.splice(i, 1); else b.push(t); saveSession(); refreshMaps(); },
  "pm-sub": el => {
    const l = S.lecture, it = l && findItem(l, el.dataset.t); if (!it) return;
    return busy(el, "Writing the bridge…", async () => {
      await reserveCalls(1, "This sub-lecture");
      const r = await subLecture(l, it, el); S.lecKey = null; renderLecture(); saveSession(); packRefresh();
      toast(r.made ? `Added a short section on ${it.title} at the start of the lecture${r.sourced ? ", from new sources" : ", from the AI's knowledge"}.` : "Nothing reliable could be added on that. Try a full lecture instead.");
    });
  },
  "pm-full": el => { const it = findItem(S.lecture, el.dataset.t) || findItem(null, el.dataset.t) || { title:el.dataset.t }; return branchFull(it); },
  "wait-study": el => { const w = load("prism_waiting", []).find(x => x.id === el.dataset.v); if (w) { S.forTarget = { parent:w.topic, parentDiscipline:w.discipline, prereq:w.waitingOn, why:w.why }; showTab("workbench"); startTopic(w.waitingOn); } },
  "wait-resume": el => {
    const all = load("prism_waiting", []), w = all.find(x => x.id === el.dataset.v); if (!w) return;
    clearWaiting(w.topic); setDiscipline(w.discipline); return actions["tp-open"]({ dataset:{ t:w.topic, k:`${w.discipline}|${norm(w.topic)}` } });
  }
});
function refreshMaps() { renderPreMap(); if (S.lecture && S.view === "lecture") { S.lecKey = null; renderLecture(); } if (S.tab === "today") renderToday(); if (S.soc) renderSocratic(); }
