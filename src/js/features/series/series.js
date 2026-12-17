const SERIES_MIN = 3, SERIES_MAX = 6, LEDGER_CAP = { notation:20, terms:30, examples:6 };
const seriesAll = () => load("prism_series", []);
const saveSeries = all => { save("prism_series", all); syncSoon(); };
const seriesById = id => seriesAll().find(s => s.id === id);
/* 2.1: an offer is remembered per topic, so leaving the topic and coming back brings the syllabus back. */
const offersAll = () => load("prism_series_offers", []);
function keepOffer(o) { if (!o) return; save("prism_series_offers", [o, ...offersAll().filter(x => !(x.key === o.key && x.discipline === o.discipline))].slice(0, 12)); }
function dropOffer(o) { if (o) save("prism_series_offers", offersAll().filter(x => !(x.key === o.key && x.discipline === o.discipline))); }
/* The series this topic belongs to, as its whole topic or as one of its lectures. */
const seriesOfTopic = topic => { const k = norm(topic); return seriesAll().find(s => norm(s.topic) === k || s.lectures.some(x => norm(x.title) === k)); };
const seriesNext = s => s.lectures.findIndex(x => !["built", "done", "placed"].includes(x.status));
/* A lecture list from the model, cleaned: real titles, no repeats, no lecture that is just the whole topic again, and checks that work. */
function cleanSeries(raw, topic) {
  const out = [];
  (Array.isArray(raw) ? raw : []).forEach(x => {
    const title = String(x?.title || "").trim().replace(/\s+/g, " ").slice(0, 90);
    if (!title || norm(title) === norm(topic) || out.some(y => norm(y.title) === norm(title))) return;
    const g = x.check, opts = (Array.isArray(g?.options) ? g.options : []).map(o => String(o).trim()).filter(Boolean), ans = Math.round(+g?.answer);
    const check = String(g?.q || "").trim() && opts.length >= 2 && opts.length <= 4 && new Set(opts.map(norm)).size === opts.length && ans >= 0 && ans < opts.length ? { q:String(g.q).trim(), ...shuffleOptions(g.q, opts, ans) } : null;
    out.push({ id:uid(), title, covers:String(x.covers || "").trim().slice(0, 140), check, status:"" });
  });
  return out.slice(0, SERIES_MAX);
}
/* Called with what the related-titles call found. Only the topic you're searching gets an offer, and never a lecture already inside a series. */
function seriesFound(topic, key, scope, raw) {
  if (S.seriesCtx || norm($("topic").value) !== norm(topic)) return;
  const sc = String(scope || "").toLowerCase().trim(), lectures = sc === "series" ? cleanSeries(raw, topic) : [];
  if (sc === "series" && lectures.length >= SERIES_MIN) S.seriesOffer = { topic, key:norm(topic), discipline:key, scope:"series", lectures, at:Date.now() };
  else if (sc === "field") S.seriesOffer = { topic, key:norm(topic), discipline:key, scope:"field", lectures:[], at:Date.now() };
  else return;
  keepOffer(S.seriesOffer); saveSession(); renderSeries(); log(sc === "field" ? `This looks like a whole field, so a route of topics may suit it better` : `This topic is big enough for a ${lectures.length}-lecture series`);
}
/* The topic you've typed has an open offer you haven't answered yet: a series or field isn't crammed into one lecture without asking. */
const seriesHold = topic => { const o = S.seriesOffer; return !!o && !o.dismissed && o.key === norm(topic) && !S.seriesCtx && (o.scope === "field" || o.lectures.length >= SERIES_MIN) && !seriesAll().some(s => norm(s.topic) === o.key && s.discipline === o.discipline); };
/* The series and lecture you're in, if this topic is one of its lectures. */
function seriesFor(topic) {
  const c = S.seriesCtx; if (!c) return null;
  const s = seriesById(c.id), k = s ? s.lectures.findIndex(x => norm(x.title) === norm(topic)) : -1;
  return k >= 0 ? { s, k, lec:s.lectures[k] } : null;
}

/* ---------- The syllabus card, in the Sources pane ---------- */
function seriesListHtml(o, editable) {
  return `<ol class="series-list">${o.lectures.map((x, i) => `<li class="series-row ${x.status || ""}"><b class="num">${i + 1}</b>
    <div class="grow">${editable ? `<input type="text" data-series-title="${i}" value="${esc(x.title)}" aria-label="Lecture ${i + 1} title">` : `<b>${esc(x.title)}</b>`}${x.covers ? `<span class="small muted">${esc(x.covers)}</span>` : ""}
      ${x.status === "placed" ? `<span class="chip good">You know this: skip it</span>` : x.status === "missed" ? `<span class="chip warn">Placement missed: start here</span>` : ""}</div>
    ${editable ? `<span class="row series-tools"><button class="btn icon" data-act="series-move" data-i="${i}" data-d="-1" aria-label="Move up" ${i ? "" : "disabled"}>↑</button><button class="btn icon" data-act="series-move" data-i="${i}" data-d="1" aria-label="Move down" ${i < o.lectures.length - 1 ? "" : "disabled"}>↓</button><button class="btn icon" data-act="series-drop" data-i="${i}" aria-label="Remove lecture ${i + 1}" ${o.lectures.length > 2 ? "" : "disabled"}>✕</button></span>` : ""}</li>`).join("")}</ol>`;
}
function placementHtml(o) {
  const p = o.placing; if (!p) return "";
  const i = o.lectures.findIndex((x, j) => j >= p.at && x.check), x = o.lectures[i];
  if (!x) return "";
  return `<div class="scn-box stack" style="gap:8px"><p class="small muted">Placement, lecture ${i + 1} of ${o.lectures.length}. Marked on your device, no AI call.</p><b>${esc(x.check.q)}</b><div class="row">${x.check.options.map((t, j) => `<button class="chipbtn" data-act="series-place" data-i="${i}" data-j="${j}">${esc(t)}</button>`).join("")}</div><button class="link" data-act="series-place-stop">Stop here</button></div>`;
}
const firstToStudy = o => Math.max(0, o.lectures.findIndex(x => x.status !== "placed"));
function renderSeries() {
  const box = $("seriesBox"), panel = $("seriesPanel"); if (!box) return;
  const topic = $("topic").value.trim(), key = norm(topic);
  if (topic && (!S.seriesOffer || S.seriesOffer.key !== key)) { const kept = offersAll().find(x => x.key === key && x.discipline === S.discipline); if (kept) S.seriesOffer = kept; }
  const started = topic && seriesOfTopic(topic);
  if (started && !S.lecture?.series) { panel.hidden = false; box.innerHTML = trackerHtml(started, key); return; }
  const o = S.seriesOffer, show = o && !o.dismissed && o.key === key && !S.seriesCtx && !started;
  panel.hidden = !show; if (!show) { box.innerHTML = ""; return; }
  if (o.scope === "field") {
    box.innerHTML = `<div class="stack"><h3>${esc(o.topic)} is a whole field</h3><p class="small">One lecture would only skim it, and even a series would be short. A route of topics in order suits it better, with the next one offered on Today once its prerequisites are done.</p>
      <div class="row"><button class="btn primary" data-act="series-field">Plan it as a route (1 AI call)</button><button class="btn" data-act="series-one">Teach one overview lecture</button></div></div>`; return;
  }
  const start = firstToStudy(o), placeable = o.lectures.some(x => x.check && !x.status);
  box.innerHTML = `<div class="stack"><div><h3>${esc(o.topic)}: a ${o.lectures.length}-lecture series</h3><p class="small muted">One lecture would have to cram all of this. Here's a route where each lecture builds on the last, sharing its notation and examples. Rename, reorder or remove lectures, or add one, before you start. What to know before Lecture 1 is in the map below.</p></div>
    ${seriesListHtml(o, true)}
    <form class="row" id="seriesAddForm"><input id="seriesAdd" class="grow" type="text" placeholder="Add a lecture" aria-label="Add a lecture"><button class="btn" type="submit">Add</button></form>
    ${placementHtml(o)}
    <div class="row"><button class="btn primary" data-act="series-start">Start lecture ${start + 1}${start ? `: ${esc(o.lectures[start].title)}` : ""}</button>${placeable && !o.placing ? `<button class="btn" data-act="series-place-go">Placement check: skip what I know (free)</button>` : ""}<button class="link" data-act="series-one">Just one overview lecture</button></div></div>`;
}

/* A series you've started: every lecture, where you are, and the way on. Shown in Sources and in the Library. */
function trackerHtml(s, here = "") {
  const next = seriesNext(s), done = s.lectures.filter(x => ["built", "done", "placed"].includes(x.status)).length, mark = x => x.status === "done" ? "✓" : x.status === "built" ? "●" : x.status === "placed" ? "↷" : "○";
  return `<div class="stack" style="gap:10px"><div class="spread"><div><h3>${esc(s.topic)}</h3><p class="small muted">Lecture series · ${done} of ${s.lectures.length} ${done === 1 ? "lecture" : "lectures"} ready</p></div>${next >= 0 ? `<button class="btn primary" data-act="series-open" data-v="${esc(s.id)}" data-k="${next}">${done ? "Continue" : "Start"}: lecture ${next + 1}</button>` : seriesComplete(s) ? `<button class="btn primary" data-act="series-exam" data-v="${esc(s.id)}">Series exam</button>` : ""}</div>
    <ol class="series-list">${s.lectures.map((x, i) => `<li class="series-row ${x.status || ""}${norm(x.title) === here ? " here" : ""}"><b class="num">${mark(x)}</b><div class="grow"><b>${i + 1}. ${esc(x.title)}</b>${x.covers ? `<span class="small muted">${esc(x.covers)}</span>` : ""}</div><button class="link" data-act="series-open" data-v="${esc(s.id)}" data-k="${i}">${["built", "done"].includes(x.status) ? "Open" : x.status === "placed" ? "Study anyway" : "Build"}</button></li>`).join("")}</ol>
    <p class="small muted">✓ passed · ● built · ↷ skipped by placement · ○ not built yet. Each lecture is saved when it's built, so you can stop and come back.</p></div>`;
}
function renderSeriesLib() {
  const box = $("seriesList"), wrap = $("seriesLib"); if (!box) return;
  const all = seriesAll(), offers = offersAll().filter(o => o.scope === "series" && !o.dismissed && !all.some(s => norm(s.topic) === o.key && s.discipline === o.discipline));
  wrap.hidden = !all.length && !offers.length;
  box.innerHTML = all.map(s => `<div class="item">${trackerHtml(s)}<div class="row"><button class="link" data-act="series-delete" data-v="${esc(s.id)}">Delete this series</button></div></div>`).join("")
    + offers.map(o => `<div class="item spread"><div><strong>${esc(o.topic)}</strong><p class="small muted">Planned as ${o.lectures.length} lectures, not started</p></div><button class="btn" data-act="series-resume" data-v="${esc(o.key)}" data-d="${esc(o.discipline)}">Look at the plan</button></div>`).join("");
}

/* ---------- Running a series ---------- */
async function seriesStart(o) {
  const sources = S.cards.filter(c => c.checked && !c.retracted).map(c => ({ badge:c.badge, title:c.title, text:String(c.text || "").slice(0, 20000), url:c.url, year:c.year, doi:c.doi, cited:c.cited }));
  const s = { id:uid(), topic:o.topic, discipline:o.discipline, lectures:o.lectures.map(x => ({ ...x })), ledger:{ notation:[], terms:[], examples:[] }, at:Date.now(), edited:Date.now(), rev:1 };
  await kv.set("seriessrc:" + s.id, sources); // The series' own sources, sliced for each lecture by its title, so terms stay consistent.
  saveSeries([s, ...seriesAll()]); dropOffer(o); S.seriesOffer = null; saveSession(); renderSeries(); renderSeriesLib();
  return seriesOpen(s.id, firstToStudy(s));
}
/* Opens lecture k: its saved pack if it has one, otherwise a search for its title plus the series' sources, then the lecture. */
async function seriesOpen(id, k) {
  const s = seriesById(id), x = s?.lectures[k]; if (!x) return;
  S.seriesCtx = { id, k }; setDiscipline(s.discipline); saveSession();
  const pack = (await packs()).find(p => p.key === `${s.discipline}|${norm(x.title)}` && p.lecture);
  if (pack) return packOpen(pack);
  $("topic").value = x.title; S.cards = []; S.visuals = []; S.lecture = null; S.cartridge = null; S.cartFor = null; S.answers = []; S.quality = ""; S.lecKey = null; S.sideTopic = x.title; $("notes").value = "";
  renderStudyHead(); renderCards(); renderGallery(); renderCartridge(); renderLecture(); showTab("workbench"); setPane("sources"); setView("lecture"); saveSession();
  await busy($("fetchBtn"), "Searching…", fetchSources);
  const shared = (await kv.get("seriessrc:" + id)) || [], have = new Set(S.cards.map(c => norm(c.title)));
  shared.filter(c => !have.has(norm(c.title))).forEach(c => S.cards.push({ id:uid(), checked:true, fromTopic:s.topic, seriesSource:true, ...c }));
  renderCards(); setPane("workout");
  return actions["lecture-build"]($("lecBtn"));
}
/* After a series lecture is built: the ledger grows, the lecture is marked built, and its place in the series travels with it. */
function seriesAfterBuild(l, sc, ledger) {
  if (!sc) return;
  const all = seriesAll(), s = all.find(x => x.id === sc.s.id); if (!s) return;
  const L = s.ledger ||= { notation:[], terms:[], examples:[] }, add = (k, list) => { (Array.isArray(list) ? list : []).map(v => String(v).trim().slice(0, 140)).filter(Boolean).forEach(v => { if (!L[k].some(y => norm(y) === norm(v))) L[k].push(v); }); L[k] = L[k].slice(-LEDGER_CAP[k]); };
  add("notation", ledger?.notation); add("terms", ledger?.terms); add("examples", ledger?.examples);
  const x = s.lectures[sc.k]; if (x.status !== "done") x.status = "built"; x.lectureId = l.id;
  s.edited = Date.now(); s.rev = (s.rev || 0) + 1; saveSeries(all);
  l.series = { id:s.id, k:sc.k, n:s.lectures.length, topic:s.topic, prev:s.lectures.slice(0, sc.k).map(y => y.title) };
}
/* Passing a lecture's workout or drill marks it done. Earlier lectures are its prerequisites, so they're credited the usual way. */
function seriesMark(topic) {
  const all = seriesAll(); let n = 0;
  all.forEach(s => s.lectures.forEach(x => { if (norm(x.title) === norm(topic) && x.status !== "done") { x.status = "done"; s.edited = Date.now(); s.rev = (s.rev || 0) + 1; n++; } }));
  if (n) saveSeries(all);
}
const seriesComplete = s => s.lectures.every(x => ["built", "done", "placed"].includes(x.status)) && s.lectures.some(x => x.status !== "placed");
/* The bar on a series lecture: where you are, every lecture's state, and the way on. */
function lectureResult(id){
 const paper=id&&load("prism_exams",[]).find(p=>p.lectureId===id);
 return paper?paper.percent+"%":"";
}
function seriesBarHtml(l) {
  const s = l?.series && seriesById(l.series.id); if (!s) return "";
  const k = s.lectures.findIndex(x => x.lectureId === l.id || norm(x.title) === norm(l.topic));
  const mark = x => x.status === "done" ? "✓" : x.status === "built" ? "●" : x.status === "placed" ? "↷" : "○";
  return `<div class="series-bar stack" style="gap:6px"><p class="small"><b>Lecture ${k + 1} of ${s.lectures.length}</b> in your series on <b>${esc(s.topic)}</b></p>
    <div class="row series-steps">${s.lectures.map((x, i) => `<button class="chipbtn" data-act="series-open" data-v="${esc(s.id)}" data-k="${i}" aria-pressed="${i === k}" title="${esc(x.title)}">${mark(x)} ${i + 1}. ${lectureResult(x.lectureId)} ${esc(x.title.length > 28 ? x.title.slice(0, 27) + "…" : x.title)}</button>`).join("")}</div></div>`;
}
function seriesNextHtml(l) {
  const s = l?.series && seriesById(l.series.id); if (!s) return "";
  const k = s.lectures.findIndex(x => x.lectureId === l.id || norm(x.title) === norm(l.topic)), next = s.lectures.findIndex((x, i) => i > k && !["built", "done", "placed"].includes(x.status));
  return `<div class="item stack series-next">
    <strong>Check lecture ${k+1} of ${s.lectures.length}${lectureResult(l.id)?" · Last mark "+lectureResult(l.id):""}</strong>
    <button class="btn" data-act="series-check">Test this lecture only · 15 min · 4+ calls</button>
    ${next >= 0 ? `<p class="small muted">Next in the series, building on this one:</p><button class="btn primary" data-act="series-open" data-v="${esc(s.id)}" data-k="${next}">Lecture ${next + 1}: ${esc(s.lectures[next].title)}</button>`
    : seriesComplete(s) ? `<p class="small"><b>You've worked through every lecture in ${esc(s.topic)}.</b> One exam mixes them all, so you have to tell which lecture's method each part needs.</p><button class="btn primary" data-act="series-exam" data-v="${esc(s.id)}">Take the series exam (30 min)</button>` : ""}</div>`;
}
/* Today: the next lecture of each series you're part-way through, or its exam. */
function seriesPlan() {
  const out = seriesAll().map(s => {
    const k = seriesNext(s);
    if (k >= 0) return { t:`Next in ${s.topic}: lecture ${k + 1} of ${s.lectures.length}`, d:s.lectures[k].title, b:k || s.lectures.some(x => x.status) ? "Continue" : "Start", a:"series-open", v:s.id, k:String(k) };
    if (seriesComplete(s) && !s.examAt) return { t:`Series exam on ${s.topic}`, d:`All ${s.lectures.length} lectures are done. One paper mixes them.`, b:"Set up", a:"series-exam", v:s.id };
    return null;
  }).filter(Boolean);
  // A plan you didn't start yet isn't forgotten.
  const o = offersAll().find(x => x.scope === "series" && !x.dismissed && Date.now() - (x.at || Date.now()) < 21 * DAY && !seriesAll().some(s => norm(s.topic) === x.key && s.discipline === x.discipline));
  if (o) out.push({ t:`You planned a ${o.lectures.length}-lecture series on ${o.topic}`, d:"Pick it up where you left off.", b:"Look at the plan", a:"series-resume", v:o.key, k:o.discipline });
  return out.slice(0, 3);
}
async function seriesExam(el, id) {
  const s = seriesById(id); if (!s) return;
  const pool = await examPool(), sel = s.lectures.map(x => pool.find(t => t.key === `${s.discipline}|${norm(x.title)}`)).filter(Boolean);
  if (sel.length < 2) return toast("Build at least two of the series' lectures first.");
  const all = seriesAll(), me = all.find(x => x.id === id); me.examAt = Date.now(); me.edited = Date.now(); me.rev = (me.rev || 0) + 1; saveSeries(all);
  showTab("exam"); return setPaper(el, sel, 30, null, courseLevel(sel[0].discipline));
}
/* Asked for: one call that splits the typed topic into a series, when the search didn't, or related searches are off. */
async function seriesPlanCall(topic, key) {
  const d = DISCIPLINES[key];
  const r = await ai(seriesPlanPrompt({ topic, d }), { job:"quick", fresh:true });
  const lectures = cleanSeries(r.series, topic);
  if (lectures.length < SERIES_MIN) throw new Error("The plan came back too short to be a series. One lecture should cover it.");
  S.seriesOffer = { topic, key:norm(topic), discipline:key, scope:"series", lectures, at:Date.now() }; saveSession(); renderSeries();
  $("seriesPanel").scrollIntoView({ behavior:"smooth", block:"start" });
}

Object.assign(actions, {
  "series-move": el => { const o = S.seriesOffer, i = +el.dataset.i, j = i + +el.dataset.d; if (!o || j < 0 || j >= o.lectures.length) return; [o.lectures[i], o.lectures[j]] = [o.lectures[j], o.lectures[i]]; keepOffer(o); saveSession(); renderSeries(); },
  "series-drop": el => { const o = S.seriesOffer; if (!o || o.lectures.length <= 2) return; o.lectures.splice(+el.dataset.i, 1); keepOffer(o); saveSession(); renderSeries(); },
  "series-resume": el => { const o = offersAll().find(x => x.key === el.dataset.v && (!el.dataset.k || x.discipline === el.dataset.k || x.discipline === el.dataset.d)); if (!o) return; S.seriesCtx = null; S.seriesOffer = o; setDiscipline(o.discipline); $("topic").value = o.topic; showTab("workbench"); setPane("sources"); saveSession(); renderSeries(); $("seriesPanel").scrollIntoView({ behavior:"smooth", block:"start" }); },
  "series-delete": async el => { const s = seriesById(el.dataset.v); if (!s || !await ask(`Delete the series on ${s.topic}? Lectures you built stay in Saved for offline.`, "Delete")) return; saveSeries(seriesAll().filter(x => x.id !== s.id)); kv.del("seriessrc:" + s.id); renderSeriesLib(); renderSeries(); },
  "series-one": () => { const o = S.seriesOffer; if (o) { o.dismissed = true; keepOffer(o); } saveSession(); renderSeries(); toast("One overview lecture, then. Build it when you're ready."); },
  "series-field": el => { const o = S.seriesOffer; if (!o) return; return busy(el, "Planning…", async () => { const p = await makePlan(o.topic); o.dismissed = true; saveSession(); renderSeries(); showTab("today"); toast(`Planned ${p.topics.length} topics for ${p.goal}. The first is on Today.`); }); },
  "series-place-go": () => { const o = S.seriesOffer; if (!o) return; o.placing = { at:0 }; renderSeries(); },
  "series-place-stop": () => { const o = S.seriesOffer; if (o) o.placing = null; saveSession(); renderSeries(); },
  "series-place": el => {
    const o = S.seriesOffer, i = +el.dataset.i, x = o?.lectures[i]; if (!x?.check) return;
    const right = +el.dataset.j === x.check.answer; x.status = right ? "placed" : "missed";
    toast(right ? `Right, so lecture ${i + 1} can be skipped.` : `The answer is “${x.check.options[x.check.answer]}”, so the series starts here.`);
    o.placing = right ? { at:i + 1 } : null; if (right && !o.lectures.some((y, j) => j > i && y.check)) o.placing = null; // Stop at the first miss: everything after builds on it.
    keepOffer(o); saveSession(); renderSeries();
  },
  "series-start": el => { const o = S.seriesOffer; if (!o) return; o.lectures.forEach(x => { if (x.status === "missed") x.status = ""; }); return busy(el, "Starting…", () => seriesStart(o)); },
  "series-check": async el=>{
    const l=S.lecture;
    if(!l?.series)return;
    if(S.exam&&!S.exam.result){showTab("exam");return;}
    const k=l.discipline||S.discipline;
    await setPaper(el,[{topic:l.topic,discipline:k,material:lectureText(l),mode:l.topicMode==="formal_procedural"?"formal":null}],15,l.id,l.level||courseLevel(k));
    if(S.exam?.lectureId===l.id&&!S.exam.result)showTab("exam");
  },
  "series-open": el => seriesOpen(el.dataset.v, +el.dataset.k),
  "series-exam": el => seriesExam(el, el.dataset.v),
  "series-plan": el => { const topic = $("topic").value.trim(); if (!topic) return toast("Enter a topic first."); return busy(el, "Planning…", () => seriesPlanCall(topic, S.discipline)); }
});
document.addEventListener("submit", e => { if (e.target.id !== "seriesAddForm") return; e.preventDefault(); const o = S.seriesOffer, t = $("seriesAdd").value.trim(); if (!o || !t || o.lectures.length >= 8) return; o.lectures.push({ id:uid(), title:t.slice(0, 90), covers:"", check:null, status:"" }); keepOffer(o); saveSession(); renderSeries(); });
document.addEventListener("change", e => { const i = e.target.dataset?.seriesTitle; if (i === undefined || !S.seriesOffer) return; const v = e.target.value.trim(); if (v) { S.seriesOffer.lectures[+i].title = v.slice(0, 90); keepOffer(S.seriesOffer); saveSession(); } });
