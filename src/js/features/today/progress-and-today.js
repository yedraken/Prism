/* ---------- Topic progress: worked out here from your own results ---------- */
function topicStats() {
  const now = Date.now(), log = load("prism_calibration", []), cards = queue().filter(c => !c.flagged), map = new Map();
  const get = (topic, discipline) => { const k = norm(topic); if (!map.has(k)) map.set(k, { topic, discipline, key:`${discipline || ""}|${k}`, own:0, credit:0, weakAt:0, score:null, recall:null, stability:null, cards:0 }); return map.get(k); };
  load("prism_studied", []).forEach(x => { const t = get(x.topic, x.discipline); t.key = x.key; t.own = Math.max(t.own, x.date || 0); t.credit = Math.max(t.credit, x.creditAt || 0); if ((x.weakAt || 0) > t.weakAt) { t.weakAt = x.weakAt; t.weakWhy = x.weakWhy; } });
  [...log].reverse().forEach(e => (e.topics || [e.topic]).forEach(name => {
    if (/^Exam: /.test(name)) return; const t = get(name, null); t.score = e.score; t.own = Math.max(t.own, e.at || Date.parse(e.date) || 0);
  }));
  map.forEach(t => {
    const mine = cards.filter(c => norm(c.topic) === norm(t.topic)), seen = mine.filter(c => c.st); t.cards = mine.length;
    if (seen.length) {
      t.recall = seen.reduce((a, c) => a + fsrsR(Math.max(0, (now - (c.last || now)) / DAY), c.st), 0) / seen.length;
      t.stability = seen.reduce((a, c) => a + c.st, 0) / seen.length; t.own = Math.max(t.own, ...seen.map(c => c.last || 0));
    }
    t.last = Math.max(t.own, t.credit); // Passing a later topic counts towards the ones it builds on.
    const days = t.last ? (now - t.last) / DAY : 0, flagged = t.weakAt > t.own;
    t.status = t.score === null && t.recall === null && !flagged ? "Not tested"
      : flagged || (t.score !== null && t.score < tune("weakScore")) || (t.recall !== null && t.recall < tune("weakRecall")) ? "Weak"
      : days > tune("fadingDays") || (t.recall !== null && t.recall < tune("fadingRecall")) ? "Fading"
      : t.score === null || t.score < tune("strongScore") || (t.stability !== null && t.stability < tune("strongStability")) ? "Learning" : "Strong"; // Strong needs 70% and memories lasting a week.
  });
  const rank = { Weak:0, Fading:1, Learning:2, "Not tested":3, Strong:4 };
  return [...map.values()].filter(t => t.discipline || t.score !== null).sort((a, b) => rank[a.status] - rank[b.status] || b.last - a.last);
}
/* A score of 70% or more on a topic halves the time since you last practised the topics it builds on. */
function creditPrereqs(topic) {
  const all = load("prism_studied", []), b = all.find(x => norm(x.topic) === norm(topic)), now = Date.now(); if (!b?.prereqs?.length) return;
  let n = 0; all.forEach(a => {
    if (a === b || !b.prereqs.some(p => conceptMatch(p, a.topic))) return;
    const last = Math.max(a.date || 0, a.creditAt || 0); a.creditAt = now - (now - last) / 2; n++;
  });
  if (n) save("prism_studied", all);
}
const conceptMatch = (p, topic) => { const a = norm(p), b = norm(topic); return a.length > 2 && b.length > 2 && (a === b || a.includes(b) || b.includes(a)); };
const STATUS_CHIP = { Weak:"bad", Fading:"warn", Learning:"cool", "Not tested":"", Strong:"good" };
function topicRow(t) {
  const facts = [t.score !== null ? `Last score ${t.score}%` : "", t.recall !== null ? `Recall about ${Math.round(t.recall * 100)}%` : "", t.cards ? `${t.cards} card${t.cards === 1 ? "" : "s"}` : "", t.stability !== null ? `Memories last about ${Math.round(t.stability)} day${Math.round(t.stability) === 1 ? "" : "s"}` : "", t.weakAt > t.own && t.weakWhy ? t.weakWhy : ""].filter(Boolean).join(", ");
  return `<div class="item"><div class="spread"><strong>${esc(t.topic)}</strong><span class="chip ${STATUS_CHIP[t.status]}">${t.status}</span></div>
    ${t.recall !== null ? `<div class="bar"><i style="width:${Math.round(t.recall * 100)}%"></i></div>` : ""}
    ${facts ? `<p class="small muted">${esc(facts)}</p>` : ""}
    <div class="row"><button class="btn" data-act="tp-open" data-t="${esc(t.topic)}" data-k="${esc(t.key)}">${t.status === "Not tested" ? "Open topic" : "Study again"}</button></div></div>`;
}
function renderTopicProgress() {
  const list = topicStats(), n = s => list.filter(t => t.status === s).length;
  $("topicProgress").innerHTML = list.length ? `<div class="row"><span class="chip good">${n("Strong")} strong</span><span class="chip warn">${n("Fading")} fading</span><span class="chip cool">${n("Learning")} learning</span><span class="chip bad">${n("Weak")} weak</span><span class="chip">${n("Not tested")} not tested</span></div><div class="list">${list.slice(0, 30).map(topicRow).join("")}</div>` : `<div class="empty">Build a lecture and your topics appear here.</div>`;
}
/* ---------- Today: the next useful thing ---------- */
function todayPlan() {
  const now = Date.now(), q = queue().filter(c => !c.flagged && (c.dueAt || 0) <= now), facts = q.filter(isFact).length, long = q.length - facts, plan = [], stats = topicStats();
  if (S.exam && !S.exam.result) plan.push({ t:`Finish your exam: ${S.exam.title}`, d:"Your answers are saved.", b:"Continue", a:"go-tab", v:"exam" });
  waitingPlan().forEach(w => plan.push(w));
  seriesPlan().forEach(w => plan.push(w)); // The next lecture of a series you've started. // A topic you branched away from comes back once its prerequisite is studied.
  const mins = (n, kind) => Math.max(1, Math.round(n * paceOf(kind) / 60));
  if (facts) plan.push({ t:`Quick Fire: ${facts} card${facts === 1 ? "" : "s"} due`, d:`${facts > QF_MAX ? `${QF_MAX} at a time, about ${Math.min(3, mins(QF_MAX, "fact"))} minutes a round` : `About ${Math.min(3, mins(facts, "fact"))} minute${Math.min(3, mins(facts, "fact")) === 1 ? "" : "s"}`}, with a one-step application every third card.`, b:"Start", a:"qf-start" });
  if (long) plan.push({ t:`${long} longer review${long === 1 ? "" : "s"} due`, d:`About ${mins(long, "long")} minute${mins(long, "long") === 1 ? "" : "s"}. Worth doing while it's still fresh.`, b:"Start", a:"go-review", v:"long" });
  if (S.lecture && S.cartridge && !S.isSample && S.lecture.graded !== S.cartridge[0]?.question) plan.push({ t:`Finish your workout on ${S.lecture.topic}`, d:"You haven't been graded yet.", b:"Continue", a:"go-study", v:"workout" });
  else if (S.lecture && !S.cartridge && !S.isSample) plan.push({ t:`Test yourself on ${S.lecture.topic}`, d:"Your lecture is ready for a workout.", b:"Start", a:"go-study", v:"lecture" });
  const np = nextInPlan();
  if (np) plan.push({ t:`Next in your plan: ${np.node.data.label}`, d:`${np.plan}: ${np.left} of ${np.total} topics to go. Its prerequisites are done.`, b:"Start", a:"plan-start", v:np.node.data.label, k:np.node.data.planKey || S.discipline });
  const weak = stats.find(t => t.status === "Weak" || t.status === "Fading");
  if (weak) plan.push({ t:`Go back to ${weak.topic}`, d:weak.status === "Weak" ? "This is one of your weakest topics." : "It's starting to fade.", b:"Study", a:"tp-open", v:weak.topic, k:weak.key });
  const pool = load("prism_studied", []), last = load("prism_exams", [])[0], tested = stats.filter(t => t.status === "Strong");
  if (tested.length >= 2 && (!last || now - last.date > 7 * DAY) && pool.length >= 2) plan.push({ t:"Try an exam", d:`You've got ${tested.length} strong topics to combine.`, b:"Set up", a:"go-tab", v:"exam" });
  return plan.slice(0, 4);
}
/* Once a month, free: checks whether a paper behind a saved lecture was retracted, and whether a well-cited review has appeared on a fast-moving topic. */
async function literatureWatch() {
  const last = +load("prism_watch_at", 0); if (Date.now() - last < 30 * DAY || navigator.onLine === false) return;
  save("prism_watch_at", Date.now());
  const found = load("prism_updates", []), seen = new Set(found.map(f => f.title));
  for (const p of (await packs()).slice(0, 15)) {
    const l = p.lecture; if (!l) continue;
    const dois = (l.sourceList || []).map(x => /doi\.org\/(.+)$/.exec(x.url || "")?.[1]).filter(Boolean).slice(0, 8);
    if (dois.length) try {
      const j = await (await fetchT(`https://api.openalex.org/works?filter=doi:${dois.map(d => encodeURIComponent("https://doi.org/" + d)).join("|")}&select=doi,title,is_retracted`, 8000)).json();
      (j.results || []).filter(w => w.is_retracted && !seen.has(w.title)).forEach(w => found.unshift({ id:uid(), at:Date.now(), kind:"retracted", topic:l.topic, key:p.key, title:w.title }));
    } catch {}
    if (FAST_MOVING.has(l.discipline || p.discipline) && l.at) try {
      const since = new Date(Math.max(l.at, last)).toISOString().slice(0, 10);
      const j = await (await fetchT(`https://api.openalex.org/works?search=${encodeURIComponent(l.topic)}&filter=type:review,from_publication_date:${since},cited_by_count:>9&sort=cited_by_count:desc&per_page=1&select=title,doi`, 8000)).json(), w = j.results?.[0];
      if (w?.title && !seen.has(w.title)) found.unshift({ id:uid(), at:Date.now(), kind:"review", topic:l.topic, key:p.key, title:w.title, url:w.doi || "" });
    } catch {}
  }
  save("prism_updates", found.slice(0, 30)); if (S.tab === "today") renderToday();
}
const updatesHtml = () => { const u = load("prism_updates", []).filter(x => !x.done); return u.length ? `<div class="stack"><h3>Updates to your topics</h3><div class="list">${u.slice(0, 4).map(x => `<div class="item plan"><div class="grow"><strong>${x.kind === "retracted" ? `A source in ${esc(x.topic)} was retracted` : `A new review on ${esc(x.topic)}`}</strong><p class="small muted">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}${x.kind === "retracted" ? ". Rebuild the lecture without it." : ". Worth adding to your sources."}</p></div><span class="row"><button class="btn" data-act="tp-open" data-t="${esc(x.topic)}" data-k="${esc(x.key)}">Open</button><button class="link" data-act="upd-done" data-id="${esc(x.id)}">Dismiss</button></span></div>`).join("")}</div></div>` : ""; };
/* Today is redrawn in the background too, so "More study tools" stays open if you opened it. */
function renderToday(){
  const panel=()=>$("moreToday")?.closest("details"),open=panel()?.open;
  guidedHome();if(dailyRunning())return;renderMoreToday();if(open&&panel())panel().open=true;dailyAhead();
}
function renderMoreToday() {
  const box = $("moreToday"), ready = isReady(provCfg(S.ai.active)), studied = load("prism_studied", []);
  const chips = Object.entries(DISCIPLINES).map(([k, d]) => `<button class="dp" type="button" data-act="disc" data-k="${k}" style="--c:${d.color}" aria-pressed="${k === S.discipline}">${esc(d.name)}</button>`).join("");
  const start = (h, keyBox) => `<form class="stack" id="qsForm"><h2>${h}</h2><input id="qsTopic" type="text" aria-label="Topic" placeholder="A topic, such as the Krebs cycle or Stoicism"><div class="dgrid">${chips}</div>${keyBox}<button class="btn primary big" id="qsGo" type="submit">Teach me this</button></form>`;
  if (!ready && !studied.length) {
    box.innerHTML = `${start("What do you want to learn?", `<label class="field"><span>DeepSeek API key</span><input id="qsKey" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your key"></label><p class="small muted"><a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener">Get a DeepSeek key</a>, or <button class="link" type="button" data-act="settings">use a different AI</button>.</p>`)}
      <p class="small muted">PRISM finds sources, cross-checks them, teaches you a short lesson, then has you use it on something real.</p>`;
    return;
  }
  const plan = todayPlan(), stats = topicStats().filter(t => t.status !== "Strong").slice(0, 3);
  box.innerHTML = `<div class="stack"><h2>Today</h2>${plan.length ? `<div class="list">${plan.map((p, i) => `<div class="item plan ${i === 0 ? "first" : ""}"><div class="grow"><strong>${esc(p.t)}</strong><p class="small muted">${esc(p.d)}</p></div><button class="btn ${i === 0 ? "primary" : ""}" data-act="${p.a}" data-v="${esc(p.v)}" data-t="${esc(p.v)}" data-k="${esc(p.k || "")}">${esc(p.b)}</button></div>`).join("")}</div>` : `<div class="empty">${load("prism_studied", []).length || queue().length ? "You're up to date. Start a new topic below." : "Welcome. Start your first topic below: pick a discipline, type a topic, and PRISM finds sources and builds a lecture from them."}</div>`}</div>
    ${updatesHtml()}
    ${planHtml(ready)}
    ${stats.length ? `<div class="stack"><div class="spread"><h3>Needs attention</h3><button class="link" data-act="tab" data-tab="calibration">See all progress</button></div><div class="list">${stats.map(topicRow).join("")}</div></div>` : ""}`;
}
/* Plan a field: paste a syllabus or contents page, attach one, or describe a goal. */
function planHtml(ready) {
  const plans = [...new Set(kg().nodes.filter(n => n.data.plan).map(n => n.data.plan))], g = kg();
  const rows = plans.map(p => { const all = g.nodes.filter(n => n.data.plan === p), left = all.filter(n => n.data.queued).length; return `<div class="spread small"><span>${esc(p)}: ${all.length - left} of ${all.length} studied</span><button class="link" data-act="plan-clear" data-v="${esc(p)}">Remove</button></div>`; }).join("");
  return `<details class="item stack"${plans.length ? "" : " open"}><summary><strong>Plan a whole field</strong></summary>
    <p class="small muted">Describe a goal, such as undergraduate thermodynamics, or paste a syllabus or a textbook's contents. One AI call turns it into topics in order, added to your graph as queued, and Today offers the next one whose prerequisites you've studied.</p>
    <textarea id="planIn" rows="4" aria-label="Your goal or syllabus" placeholder="Undergraduate thermodynamics, or paste a syllabus"></textarea>
    <div class="row"><button class="btn" data-act="plan-make" ${ready ? "" : "disabled"}>Make a plan (1 AI call)</button><label class="btn">Use a PDF or text file<input id="planFile" type="file" accept=".pdf,.txt,.md" hidden></label></div>${rows}</details>`;
}
/* Every new topic starts here, as a course or one lesson. If you already have a course on it, that opens. */
function learnTopic(topic, key = "") {
  const t = String(topic || "").trim(), had = courses().find(c => norm(c.title) === norm(t)); if (had) return openLessonAt(had.id, lessonKey(had.lessons[Math.min(had.at, had.lessons.length - 1)]));
  topicDraft = t; subjectDraft = DISCIPLINES[key] ? key : detectSubject(t) || S.discipline; courseScreen = "new"; showTab("guided"); window.scrollTo(0, 0);
}

