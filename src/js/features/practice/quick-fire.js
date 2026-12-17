/* ---------- Quick Fire: two or three minutes of due cards and one-step applications, free ----------
   Rote facts and micro-applications come from your flashcards, with an application every third item. A miss comes back
   later in the same round, so you finish on a correct answer. Grades go to the same FSRS schedule as Review. The round is
   saved after every answer, so leaving the app and coming back picks it up where you were. */
const qfSaved = () => { const x = load("prism_qf", null); return x && !x.done && Date.now() - x.at < 12 * 3600000 ? x : null; };
const qfSave = () => save("prism_qf", S.qf || null);
const qfDays = () => load("prism_qf_days", []);
const qfLeft = x => Math.max(0, QF_SECONDS - Math.round((x.used || 0) / 1000));
/* Check questions from your five most recent lectures. They are one-step applications by design. */
const qfChecksOf = l => (l?.sections || []).map((x, i) => x.check?.question && x.check?.answer ? { q:/\b(this|it|these)\b/i.test(x.check.question) ? `${l.topic}: ${x.check.question}` : x.check.question, a:x.check.answer, topic:l.topic, disc:l.discipline || S.discipline, title:l.title || l.topic, sec:i + 1 } : null).filter(Boolean);
async function qfChecks() {
  const lecs = [S.lecture, ...(await packs()).map(p => p.lecture)].filter(Boolean), seen = new Set(), out = [];
  lecs.forEach(l => { if (seen.has(l.id) || seen.size >= 5) return; seen.add(l.id); out.push(...qfChecksOf(l)); });
  return out.sort(() => Math.random() - .5);
}
async function qfStart() {
  const items = qfPick(queue(), await qfChecks());
  if (!items.length) { S.qf = null; qfSave(); renderPractice(); return toast("Nothing is due. Build a lecture or come back later.", true); }
  S.qf = { at:Date.now(), used:0, items, i:0, shown:false, results:[], done:false }; qfSave();
  showTab("practice"); qfTick();
}
/* The clock runs only while you're looking at it. */
function qfTick() {
  clearInterval(S.qfTimer);
  S.qfTimer = setInterval(() => {
    const x = S.qf; if (!x || x.done || S.tab !== "practice" || document.hidden) return;
    x.used = (x.used || 0) + 1000; const el = $("qfClock"), left = qfLeft(x);
    if (el) { el.textContent = qfClock(left); el.classList.toggle("warn", left <= 20); }
    if (left % 10 === 0) qfSave();
  }, 1000);
}
const qfClock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function qfItem(it) {
  if (it.t === "check") return { q:it.q, a:it.a, topic:it.topic, kind:"Apply it" };
  const c = queue().find(x => String(x.id) === String(it.id)); if (!c) return null;
  return { q:recallPair(c).front, a:recallPair(c).back, topic:c.topic, kind:it.app ? "Apply it" : "Recall", card:c };
}
function qfGrade(ok, easy = false) {
  const x = S.qf; if (!x || x.done) return; const it = x.items[x.i], v = qfItem(it);
  if (v?.card) {
    const q = queue(), c = q.find(y => String(y.id) === String(it.id));
    if (c && !it.again) { reviewCard(c, ok ? (easy ? 4 : 3) : 1, null); save("prism_spaced_queue", q); counts(); }
  } else if (v && !ok) {
    addCards([{ kind:"check", topic:it.topic, disciplineName:DISCIPLINES[it.disc]?.name || "", scenario:it.q, expertKey:it.a, lectureTitle:it.title, packKey:`${it.disc}|${norm(it.topic)}`, section:it.sec }]);
  }
  x.results.push({ ok, app:!!it.app, again:!!it.again });
  // A miss comes back three items later, once, so the round ends on getting it right. Only the first try is graded.
  if (!ok && !it.again) x.items.splice(Math.min(x.items.length, x.i + 4), 0, { ...it, again:true });
  x.i++; x.shown = false;
  if (x.i >= x.items.length || qfLeft(x) === 0) qfFinish(x); else qfSave();
  renderPractice();
}
function qfFinish(x) {
  x.done = true; clearInterval(S.qfTimer);
  const days = qfDays(), today = localDay(); if (!days.includes(today)) save("prism_qf_days", [...days, today].slice(-400));
  const first = x.results.filter(r => !r.again), right = first.filter(r => r.ok).length;
  const log = load("prism_qf_log", []); log.unshift({ at:Date.now(), n:first.length, right, secs:Math.round((x.used || 0) / 1000) }); save("prism_qf_log", log.slice(0, 200));
  qfSave();
}
function quickFireHtml() {
  const x = S.qf;
  if (x?.done) {
    const first = x.results.filter(r => !r.again), right = first.filter(r => r.ok).length, more = qfPick(queue(), []).length, streak = qfStreak(qfDays(), localDay());
    return `<div class="item stack qf"><div class="spread"><h3>Quick Fire done</h3><span class="chip good">${streak} day${streak === 1 ? "" : "s"} in a row</span></div>
      <p class="qf-score"><b>${right}</b> of ${first.length} right first time, in ${qfClock(Math.round((x.used || 0) / 1000))}.</p>
      <p class="small muted">${first.length - right ? `The ${first.length - right === 1 ? "one" : first.length - right} you missed ${first.length - right === 1 ? "is" : "are"} scheduled to come back soon. ` : ""}${more ? `${more} more ${more === 1 ? "is" : "are"} due.` : "Nothing else is due right now."}</p>
      <div class="row">${more ? `<button class="btn primary" data-act="qf-start">Another round</button>` : ""}<button class="btn" data-act="qf-close">Done</button></div></div>`;
  }
  const it = x.items[x.i], v = qfItem(it);
  if (!v) { x.i++; return x.i < x.items.length ? quickFireHtml() : (qfFinish(x), quickFireHtml()); }
  const left = qfLeft(x);
  return `<div class="item stack qf">
    <div class="spread"><span class="small muted">⚡ Quick Fire · ${x.i + 1} of ${x.items.length}</span><span class="qf-clock${left <= 20 ? " warn" : ""}" id="qfClock" aria-label="Time left">${qfClock(left)}</span></div>
    <div class="bar"><i style="width:${Math.round(100 * x.i / x.items.length)}%"></i></div>
    <p class="eyebrow">${esc(v.topic)} · ${v.kind}${it.again ? " · again" : ""}</p>
    <p class="flash-q">${typeset(v.q)}</p>
    ${x.shown ? `<p class="flash-a">${typeset(v.a)}</p>
      <div class="row qf-g"><button class="btn" data-act="qf-grade" data-ok="0">Missed it</button><button class="btn primary" data-act="qf-grade" data-ok="1">Got it</button>${v.card && !it.app && !it.again ? `<button class="btn" data-act="qf-grade" data-ok="1" data-easy="1">Easy</button>` : ""}</div>`
      : `<p class="small muted">${it.app ? "Work out the answer before you look." : "Say the answer to yourself, then check."}</p><button class="btn primary big" data-act="qf-show">Show answer</button>`}
    <div class="row"><button class="link" data-act="qf-stop">Stop here</button></div></div>`;
}
