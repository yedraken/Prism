/* ---------- Making a course ----------
   The first lesson needs only its own goal and skills, so it is researched and written while the rest of the plan is still arriving.
   It gets the same instructions it would get afterwards. The plan is saved the moment it's complete, so closing PRISM loses nothing. */
let making = null;
/* The lesson names, and the first lesson once it has arrived whole, from a plan that may still be arriving. */
function planSoFar(text) {
  const at = text.indexOf('"lessons"'), head = at < 0 ? text : text.slice(0, at), o = head.indexOf('"outline"'), names = [];
  for (let i = o < 0 ? -1 : head.indexOf("[", o) + 1, m; i > 0 && (m = /^\s*,?\s*("(?:[^"\\]|\\.)*")(?=\s*[,\]])/.exec(head.slice(i))); i += m[0].length) { try { names.push(JSON.parse(m[1])); } catch {} }
  const open = at < 0 ? -1 : text.indexOf("[", at);
  return { names, first:open < 0 ? null : jsonAt(text, open) };
}
/* Stands in for the button that long steps report to, so progress shows in the page and survives a change of tab. */
const reporter = (set, signal) => ({ isConnected:true, signal, set textContent(v) { set({ note:v }); }, get textContent() { return ""; }, draft:(text, whole) => set({ draft:text, whole }) });
function makeSet(x) { if (!making) return; Object.assign(making, x); makeDraw(); }
function draftHtml(text) {
  const heads = liveFields(text, "heading");
  return `<div class="lede">${lessonText(liveFields(text, "overview")[0] || "")}</div>${liveFields(text, "teaching").map((p, i) => `<section><h3><span>${String(i + 1).padStart(2, "0")}</span> ${esc(heads[i] || "")}</h3>${lessonText(p)}</section>`).join("")}`;
}
function makePanel() {
  const m = making, reading = !!m.draft;
  return `<div id="makePanel" class="learning stack"><div class="spread"><span class="eyebrow">${m.single ? "Making your lesson" : "Making your course"}</span><button class="btn" data-act="make-stop">Stop</button></div>
    <h2>${esc(m.title)}</h2>${m.names.length > 1 ? `<details${reading ? "" : " open"}><summary>${m.planned ? `${m.names.length} lessons` : "Lessons so far"}</summary><ol class="make-list">${m.names.map(n => `<li>${esc(n)}</li>`).join("")}</ol></details>` : ""}
    <p class="muted" role="status">${esc(makeNote(m))}</p>
    <div id="makeDraft" class="journal">${reading ? draftHtml(m.draft) : ""}</div></div>`;
}
const makeNote = m => m.whole ? "You can read this now. PRISM is checking it, and any corrections will be made in place." : m.draft ? "Writing your first lesson. You can start reading." : m.note || "Planning your lessons…";
let makeAt = 0, makeLater = 0;
function makeDraw(now = false) {
  if (!making || S.tab !== "guided") return; clearTimeout(makeLater);
  if (!now && !making.whole && Date.now() - makeAt < 220) { makeLater = setTimeout(() => makeDraw(true), 230); return; }
  makeAt = Date.now(); const box = $("makePanel"); if (!box) { $("guidedView").innerHTML = makePanel(); return; }
  const open = box.querySelector("details")?.open, was = box.dataset.list; box.querySelector('[role="status"]').textContent = makeNote(making);
  const list = making.names.join("|") + making.planned; if (was !== list) { box.outerHTML = makePanel(); const d = $("makePanel").querySelector("details"); if (d && open != null) d.open = open && !making.draft; $("makePanel").dataset.list = list; return; }
  if (making.draft) $("makeDraft").innerHTML = draftHtml(making.draft);
}
/* A topic from "Plan a whole field" counts as started once it has a course, so the plan moves on. */
function planBegun(title) {
  const g = kg(), n = g.nodes.find(x => x.data.queued && norm(x.data.label) === norm(title)); if (!n) return;
  n.data.queued = false; n.data.edited = Date.now(); n.rev = (n.rev || 0) + 1; save("prism_kg", g);
}
/* Where you are in a draft, so the finished lesson opens at the same place. */
function readingPlace() {
  const box = $("makeDraft") || $("guidedPreview") || $("aheadDraft"); if (!box || S.tab !== "guided" || window.scrollY < 60) return null;
  const heads = [...box.querySelectorAll("h3")]; let n = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 160) n = i; });
  return { n, top:n < 0 ? null : heads[n].getBoundingClientRect().top };
}
function returnTo(place) {
  if (!place) return window.scrollTo(0, 0);
  const h = $("guidedView").querySelectorAll(".journal > section > h3")[place.n]; if (!h) return window.scrollTo(0, 0);
  window.scrollTo(0, Math.max(0, window.scrollY + h.getBoundingClientRect().top - place.top));
}
async function makeCourse(title, discipline, single, options = {}) {
  const ctrl = new AbortController(), id = uid(), quick = !options.checkFirst; let early = null;
  // The plan comes in two parts, so the first lesson isn't kept waiting for the details of the others. A plan written without thinking is
  // too quick to be worth splitting, and a model on your own computer answers one request at a time.
  const mode = options.mode || "balanced", staged = quick && !single && !(mode === "fast" && S.ai.active === "deepseek") && !provCfg(S.ai.active).def.noKey;
  if (quick) await reserveCalls(staged ? 7 : 6, "A plan and its first lesson");
  making = { title, single, names:[], note:"Planning your lessons…", draft:"", whole:false, planned:false, ctrl }; makeDraw(true);
  // Reading and writing for one lesson. c may still be only its first lesson.
  const write = (c, u, live = () => true) => teachCourse(c, u, reporter(x => { if (!ctrl.signal.aborted && live()) makeSet(x); }, ctrl.signal));
  const start = (raw, shell, names) => {
    const u = planLesson(raw, curriculum({ lessons:[raw] })[0]), c = { ...shell, lessons:[u, ...names.slice(1).map(name => ({ name, goal:"", skills:[], requires:[] }))] };
    u.basis = "Check skipped · " + (c.basis || "course settings");
    early = { raw:JSON.stringify(raw), c, u, job:null };
    const me = early; if (quick) me.job = write(c, u, () => early === me).then(() => null, e => e); else readingCache(c, u).catch(() => {});
  };
  try {
    const c = await designCourse(title, discipline, single, options.level || null, { ...options, id, staged, signal:ctrl.signal, onFirst:start, onNames:names => { if (names.length > making?.names.length) makeSet({ names }); } });
    if (ctrl.signal.aborted) throw aborted();
    c.manualSubject = !!options.manual;
    if (early && early.raw !== c.firstRaw) { early = null; makeSet({ draft:"", whole:false }); } // The plan was revised, so that lesson no longer belongs to it.
    delete c.firstRaw;
    if (early) { relinkSkills(c.lessons, c.lessons[0].skills.map(s => s.id), early.u.skills.map(s => s.id)); c.lessons[0] = early.u; } else if (quick) c.lessons[0].basis = "Check skipped · " + (c.basis || "course settings");
    makeSet({ planned:true, names:c.lessons.map(u => u.name), note:"Finding readings…" });
    const plan = JSON.parse(JSON.stringify(c)); delete plan.lessons[0].body; rememberCourse(plan); planBegun(title); const before = JSON.parse(JSON.stringify(plan)); courseScreen = "resume";
    if (!quick) return null;
    const failed = early ? await early.job : await write(c, c.lessons[0]).then(() => null, e => e);
    if (ctrl.signal.aborted) return null;
    if (failed) throw failed;
    c.rev = plan.rev; c.edited = plan.edited; const place = readingPlace(); rememberCourse(c, before); return place;
  } catch (e) { ctrl.abort(); throw e;
  } finally { making = null; clearTimeout(makeLater); }
}
Object.assign(actions, { "make-stop":() => { making?.ctrl.abort(); } });

/* ---------- Preparing ahead ----------
   Practice is written once you're half way through a lesson. The next lesson is written while you do your last practice question,
   because how the earlier ones went decides how it's taught. */
const aheadOn = () => S.ai.ahead !== false && isReady(provCfg(S.ai.active)) && navigator.onLine !== false && !trialBusy && !comparisonBusy;
const aheadTried = new Set();
let aheadWatch = null;
function aheadStart(c, u) {
  aheadWatch?.disconnect(); aheadWatch = null; if (!u?.body || u.body.edition !== 35 || u.body.blocked || u.done || !aheadOn()) return;
  const next = c.lessons[c.at + 1], once = (k, go) => { if (!aheadTried.has(k) && !prepJob) { aheadTried.add(k); go(); } };
  if (u.phase && u.phase === practiceCount(c, u) && next && !next.body && !next.entry && next.skills?.length) return once("next|" + lessonKey(next), () => prepareAhead(["next"], true));
  if (u.phase) { if (next && !next.body) once("read|" + lessonKey(next), () => readingCache(c, next).catch(() => {})); return; }
  if (u.body.tasks.length || u.body.authored) return;
  const parts = $("guidedView").querySelectorAll(".journal > section"), mid = parts[Math.floor(parts.length / 2)], id = c.id, key = lessonKey(u); if (!mid) return;
  let timer = 0; aheadWatch = new IntersectionObserver(list => {
    clearTimeout(timer); if (!list.some(x => x.isIntersecting)) return;
    timer = setTimeout(() => { const [c2, u2] = currentUnit(); if (S.tab === "guided" && c2?.id === id && u2 && lessonKey(u2) === key && !u2.phase && !u2.body?.tasks?.length && !courseWorking && !prepJob) { aheadWatch?.disconnect(); once("tasks|" + u2.body.generation, () => prepareAhead(["tasks"], true)); } }, aheadPause);
  }); aheadWatch.observe(mid);
}
let aheadPause = 4000;
/* A lesson written during your last question can't know that question went badly. If it did, a version with more support is offered. */
function aheadOffer(c, u) {
  if (!/^Prepared ahead/.test(u.basis || "") || u.done || Object.keys(u.responses || {}).length) return "";
  const want = paceFor(c, u).adjusted; if (!["Extra support", "Prerequisite review"].includes(want) || u.body.adjusted === want) return "";
  return `<div class="item stack"><p>This was written before your last question, which took a few tries. PRISM can rewrite it with more support first.</p><div>${courseButton("rewrite", "Rewrite with more support", false, "support")}</div></div>`;
}
/* Shown when you reach a lesson that's still being written. */
const aheadPanel = () => `<div class="stack"><p class="muted" role="status">${prepJob?.whole ? "You can read this now. PRISM is checking it, and any corrections will be made in place." : prepJob?.draft ? "Writing this lesson. You can start reading." : "This lesson is being written…"}</p><div id="aheadDraft" class="journal">${prepJob?.draft ? draftHtml(prepJob.draft) : ""}</div></div>`;
function aheadDraw() {
  const [c, u] = currentUnit(), box = $("aheadDraft"); if (!box || courseWorking || S.tab !== "guided" || !prepActive(c, u)) return;
  box.closest(".stack").outerHTML = aheadPanel();
}
