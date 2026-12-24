/* ---------- Today's five minutes ----------
   One thing to remember, one real situation to use an idea on, and one new idea. Then you stop, or go deeper.
   The situation doesn't say which idea it needs. Where you are is kept on this device. */
const DAILY_KEY = "prism_daily", CASES_KEY = "prism_cases";
const cases = () => load(CASES_KEY, []);
const ideasNow = () => againIdeas(savedCourses().map(mapSkills), questions(), deeps());
const daily = () => { const d = load(DAILY_KEY, null); return d?.day === localDay() ? d : null; };
const dailySave = d => { save(DAILY_KEY, d); };
let caseWork = null, caseTried = "";
function changeCase(id, fn) {
  const all = cases(), x = all.find(y => y.id === id); if (!x) return null;
  fn(x); x.edited = Date.now(); x.rev = (x.rev || 0) + 1;
  if (!save(CASES_KEY, trimCases(all))) toast("Couldn't save your answer. Your storage may be full.", true);
  syncSoon(); return x;
}

/* ---------- What goes in ---------- */
function dailyRecall(done = []) {
  const now = Date.now(), card = queue().filter(c => c.id && !c.flagged && !c.superseded && (c.dueAt || 0) <= now && c.scenario && c.expertKey && !done.includes(c.id)).sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0))[0];
  if (card) return { card:card.id, about:card.topic };
  const row = focusPool(now).find(r => !r.card && !done.includes(r.key) && lessonRead(r.u) && r.score >= 50);
  return row ? { row:row.key, about:row.u.name } : null;
}
const sectionsLeft = u => (u?.body?.sections || []).map((_, i) => i).filter(i => !u.seen?.includes(i));
function dailyNew(done = []) {
  const c = courses()[0], u = c?.lessons[c.at];
  if (u?.body && !u.body.blocked && !u.phase) { const i = sectionsLeft(u).find(n => !done.includes(`${lessonKey(u)}|${n}`)); if (i != null) return { from:"section", cid:c.id, key:lessonKey(u), i, about:u.body.sections[i].title }; }
  if (u && !u.body && isReady(provCfg(S.ai.active)) && !done.includes("write")) return { from:"write", about:u.name };
  if (!isReady(provCfg(S.ai.active))) return null;
  const asked = new Set(questions().flatMap(q => [q.title, ...q.steps.map(s => s.question)]).map(norm));
  const next = questions().flatMap(q => (q.steps.at(-1)?.reply?.next || []).map(n => ({ q:q.id, text:n.question }))).find(n => !asked.has(norm(n.text)) && !done.includes(n.text));
  if (next) return { from:"question", text:next.text, q:next.q, about:next.text };
  const left = STARTERS.filter(x => !asked.has(norm(x[0])) && !done.includes(x[0])); if (!left.length) return null;
  const s = left[Math.floor(Date.now() / DAY + done.length) % left.length][0]; return { from:"question", text:s, about:s };
}
function dailyParts(done = []) {
  const parts = [], r = dailyRecall(done), pick = againPick(ideasNow(), cases()), n = dailyNew(done);
  if (r) parts.push({ kind:"recall", ...r });
  if (pick && (pick.open || isReady(provCfg(S.ai.active)))) parts.push({ kind:"use", id:pick.open?.id || "" });
  if (n) parts.push({ kind:"new", ...n });
  return parts;
}

/* ---------- Writing a new situation ---------- */
async function makeCase(pick, { background = false, signal } = {}) {
  const ideas = [pick.idea, ...pick.partners], unit = findUnit(pick.idea.from, pick.idea.id.split("|").slice(2).join("|")).u;
  const before = [...(unit?.uses || []).map(x => x.where), ...cases().slice(0, 8).map(x => x.where)].filter(Boolean).slice(-12), opt = { strong:true, job:"workout", formal:pick.idea.mode === "formal", fresh:true, background, signal };
  // If going deeper left something shaky, and nothing since has settled it, the situation turns on that.
  const s = pick.idea.shaky, note = s?.text.length && s.at >= againState(pick.idea, cases()).last ? `When they last worked on IDEA 1, this wasn't secure: ${JSON.stringify(s.text)}. Make the situation turn on it, without saying so.` : "";
  const write = async more => readAgain(await ai(againPrompt(ideas, before, [note, more].filter(Boolean).join(" ")), opt), ideas);
  let x = await write(""); if (!x || x.leak) x = await write(x ? "An earlier version gave the idea away in its wording, so be careful." : "") || x;
  if (!x) throw new AIError("The situation came back incomplete. Try again."); if (signal?.aborted) throw aborted();
  // Written ahead of time, there's time to have it solved by someone who can't see the solution, and to replace a faulty one.
  if (background) try { let second = await secondLook(x, { signal }); if (second && (second.missing || second.differs)) { const y = await write(`An earlier version was faulty: ${second.missing || "two people solving it reached different numbers"}. Give everything it needs, and check the working.`); if (y && !y.leak) { x = y; second = await secondLook(x, { signal }); } } if (second) x.second = second; } catch (e) { if (e.name === "AbortError") throw e; }
  if (signal?.aborted) throw aborted();
  const now = Date.now(), made = { id:uid(), at:now, edited:now, rev:1, discipline:pick.idea.discipline, ...x }; delete made.leak;
  save(CASES_KEY, trimCases([made, ...cases()])); syncSoon(); if (!background) secondLook(made).then(second => { if (second) changeCase(made.id, y => { y.second = second; }); }).catch(() => {}); return made;
}
/* Today's situation is written when you open PRISM, so it's ready when you start. At most one a day. */
async function dailyAhead() {
  const day = localDay(); if (S.ai.ahead === false || caseWork || caseTried === day || navigator.onLine === false || !isReady(provCfg(S.ai.active)) || courseWorking || trialBusy) return;
  const d = daily(); if (d?.finished || d?.parts && !d.parts.some(p => p.kind === "use")) return;
  const pick = againPick(ideasNow(), cases()); if (!pick || pick.open) return;
  caseTried = day; const work = caseWork = { ahead:true, ctrl:new AbortController() };
  try { work.made = await makeCase(pick, { background:true, signal:work.ctrl.signal }); } catch (e) { if (!e.quiet && e.name !== "AbortError") noteError("today's situation", e); }
  finally { caseWork = null; dailyArrive(); }
}
/* A situation that was still being written when you reached it. */
function dailyArrive() { const d = daily(), p = d?.parts?.[d.step]; if (d && !d.finished && p?.kind === "use" && !p.id && S.tab === "today") dailyCase(); }
async function dailyCase() {
  const d = daily(), p = d?.parts?.[d.step]; if (p?.kind !== "use" || p.id) return dailyDraw();
  const pick = againPick(ideasNow(), cases(), p.now ? Date.now() + 400 * DAY : Date.now());
  if (pick?.open) { p.id = pick.open.id; dailySave(d); return dailyDraw(); }
  if (!pick) return dailyNext("skip"); if (caseWork) return dailyDraw();
  const work = caseWork = { ctrl:new AbortController() }; dailyDraw();
  try { const x = await makeCase(pick, { signal:work.ctrl.signal }), now = daily(), q = now?.parts?.[now.step]; if (q?.kind === "use" && !q.id) { q.id = x.id; dailySave(now); } }
  catch (e) { work.failed = true; if (e.name !== "AbortError" && !e.quiet) toast(e.message, true); }
  finally { caseWork = null; if (work.failed) { const now = daily(), q = now?.parts?.[now.step]; if (q) { q.failed = true; dailySave(now); } } dailyDraw(); }
}

/* ---------- Moving through it ---------- */
function dailyStart(parts, extra = {}) { if (!parts.length) return toast("Nothing is waiting for you today."); dailySave({ day:localDay(), at:Date.now(), step:0, parts, ...extra }); dailyEnter(); }
function dailyEnter() { showTab("today"); window.scrollTo(0, 0); const d = daily(), p = d?.parts[d.step]; if (p?.kind === "use" && !p.id) dailyCase(); else if (p?.from === "section") { const { c, u } = findUnit(p.cid, p.key); if (c && u) seeStart(lessonSee(c, u)); } }
function dailyNext(how = "done") {
  const d = daily(); if (!d || d.finished) return; const p = d.parts[d.step]; if (p) p.end = how;
  d.step++; if (d.step >= d.parts.length) { d.finished = Date.now(); d.done = [...(d.done || []), ...d.parts.flatMap(x => [x.card, x.row, x.text, x.from === "section" ? `${x.key}|${x.i}` : "", x.from === "write" ? "write" : ""].filter(Boolean))]; }
  dailySave(d); if (d.finished) { dailyTell(); if (!d.quick && !d.paid) { d.paid = true; dailySave(d); reward(POINTS.session, { session:1 }); } } dailyEnter();
}
function markSeen(cid, key, list) { const { u } = findUnit(cid, key); if (!u || list.every(i => u.seen?.includes(i))) return; changeLesson(cid, key, x => { x.seen = [...new Set([...(x.seen || []), ...list])].sort((a, b) => a - b); }); }
/* The first unaided go is what shows you can do it. A hint or a second try counts as helped, and a doubtful situation counts for nothing. */
function caseEvidence(x) {
  if (!x.reply?.sound || x.reply.doubt || !x.skills?.length) return;
  const list = savedCourses().map(mapSkills); let hit = false;
  list.forEach(c => { const skills = c.lessons.flatMap(u => u.skills || []).filter(s => x.skills.includes(s.id)); if (!skills.length) return; traceSkill(skills, x.tries === 1 && !x.hint ? "transfer" : "supported", true, `${x.where}: ${x.reply.feedback}`, 4, "unclassified"); c.edited = Date.now(); c.rev = (c.rev || 0) + 1; hit = true; });
  if (hit) saveCourses(list);
}

/* ---------- What you see ---------- */
const dailyBtn = (op, label, primary = false, extra = "") => `<button class="btn${primary ? " primary big" : ""}" data-act="daily" data-op="${op}" ${extra}>${label}</button>`;
/* The part to do when there's only a minute: something to remember, or else the next short idea. Situations and whole lessons take longer. */
const quickPart = parts => parts.length > 1 ? parts.find(p => p.kind === "recall") || parts.find(p => p.from === "section") : null;
const DAILY_NAMES = { recall:"Remember", use:"Use", new:"New" };
function dailyLine(p) {
  if (p.kind === "recall") return esc(p.about || "Something you learned");
  if (p.kind === "use") return "A real situation. It won't say which idea it needs";
  return p.from === "write" ? `Your next lesson: ${esc(p.about)}` : esc(p.about);
}
function dailyRecallHtml(p) {
  const card = p.card && queue().find(c => c.id === p.card), row = !p.card && focusPool().find(r => r.key === p.row);
  if (!card && !row) return `<p>This one has changed or isn't due any more.</p><div>${dailyBtn("next", "Carry on", true)}</div>`;
  const q = card ? recallPair(card) : { front:row.q.question, back:row.q.answer }, detail = q.detail || (row ? row.q.reason : "");
  return `<span class="small muted">${esc(card ? card.topic : `${row.c.title} · ${row.u.name}`)}</span>${card && !card.figure ? cardShows(card, !p.shown) : ""}${q.kind ? flashKind(q) : ""}<h3 data-focus tabindex="-1">${q.kind === "gap" ? flashQuestion(q, p.shown) : typeset(q.front)}</h3>${card?.figure ? cardShows(card, !p.shown) : ""}
    ${p.shown ? `${p.reply ? `<div><span class="eyebrow">You said</span>${answerHtml(p.reply)}</div>` : ""}<div class="ask-key"><span class="eyebrow">Compare</span>${lessonText(q.back)}${q.why?`<p class="flash-why">${typeset(q.why)}</p>`:""}</div>${row?.section ? seeSlot(lessonSee(row.c, row.u), row.u.body.see, row.i + 1) : ""}${detail ? `<details class="small"><summary>More on this</summary>${lessonText(detail)}</details>` : ""}
      <div class="row">${dailyBtn("missed", "Not yet")}${dailyBtn("had", "I had it", true)}</div>`
    : `<textarea id="dailyReply"${card?.figure ? " hidden" : ""} rows="3" maxlength="2000" aria-label="Your answer" placeholder="Say it in your own words, or just think it">${esc(p.reply || "")}</textarea><div class="stack">${dailyBtn("show", "Compare", true)}</div>`}`;
}
/* Your own ideas, with the right ones among them. */
function hintNames(x) {
  const all = [...new Set(ideasNow().filter(i => !x.ideas.includes(i.id)).map(i => i.name))], seed = parseInt(hashText(x.id).slice(0, 6), 36) || 1, other = all.map((n, i) => [((i + 1) * 7919 * seed) % 997, n]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1]);
  return other.length < 2 ? x.names : [...x.names, ...other].sort((a, b) => a.localeCompare(b));
}
/* A picture from the lesson behind an idea, so what you just did and what you saw join up. */
function ideaPicture(id) {
  if (!id.startsWith("L|")) return ""; const [, cid, ...k] = id.split("|"), { c, u } = findUnit(cid, k.join("|")), p = u?.body?.see?.pics?.[0]; if (!p) { const v = u?.body && lessonVisuals(u.body)[0]; return v ? lessonText(v.raw) : ""; } // Its diagram does as well when there is no picture.
  return `<div class="see-slot" data-see="${esc(lessonSee(c, u))}" data-n="${p.section}">${seePicHtml(p)}</div>`;
}
function caseHtml(x) {
  const r = x.reply, over = !!x.doneAt, busyHere = caseWork?.id === x.id, hint = x.hint && !over ? hintNames(x) : null;
  const names = x.names.map((n, i) => x.ideas[i].startsWith("L|") ? `<button class="link" data-act="daily" data-op="lesson" data-id="${esc(x.ideas[i])}">${esc(n)}</button>` : `<button class="link" data-act="ask-open" data-id="${esc(x.ideas[i].slice(2))}">${esc(n)}</button>`).join(" and ");
  return `<h3 data-focus tabindex="-1">${esc(x.where)}</h3>${thingHtml(x)}<p class="lessonCopy"><b>${typeset(x.task)}</b></p>
    ${r ? `<div class="stack" role="status"><strong class="${r.sound ? "use-good" : "use-again"}">${r.sound ? "That works." : over ? "This one got away." : "Not yet."}</strong><p>${typeset(r.feedback)}</p>${r.redo && !over ? `<p><b>Look again:</b> ${typeset(r.redo)}</p>` : ""}${r.doubt ? `<p class="small sample-tag">The solution written with this may be wrong, so it isn't counted. ${typeset(r.doubt)}</p>` : ""}</div>` : ""}
    ${over ? `<p>${x.names.length > 1 ? "The ideas it needed" : "The idea it needed"}: ${names}</p>${r?.shows ? `<p class="ask-key"><span class="eyebrow">What using it shows</span>${typeset(r.shows)}</p>` : ""}${x.ideas.map(ideaPicture).join("")}${x.worked ? `<details class="small"${r?.sound ? "" : " open"}><summary>One way to do it</summary>${askParas(x.worked)}</details>` : ""}<p class="small muted">${againDueLine(x)}</p>${dailyBtn("next", "Carry on", true)}`
    : busyHere ? `<p class="muted" role="status">Working through it…</p><div>${dailyBtn("stop-case", "Cancel")}</div>`
    : `${hint ? `<p class="small"><b>Hint.</b> ${hint.length > x.names.length ? `${x.names.length > 1 ? "Two" : "One"} of these help${x.names.length > 1 ? "" : "s"} here: ${hint.map(esc).join(" · ")}` : `Think back to: ${hint.map(esc).join(" and ")}`}</p>` : ""}<label class="field"><span>${r ? "Change your answer" : "What would you do, and why?"}</span><textarea id="caseAnswer" rows="5" maxlength="6000">${esc(answerShown(x.draft ?? x.answer ?? ""))}</textarea></label>${answerDraw("caseAnswer")}
      <div class="stack">${dailyBtn("check", r ? "Check again" : "Check it", true)}<div class="row">${x.hint ? "" : `<button class="link" data-act="daily" data-op="hint">Give me a hint</button>`}${r ? `<button class="link" data-act="daily" data-op="reveal">Show me how</button>` : ""}<button class="link" data-act="daily" data-op="later">Not today</button></div></div>`}`;
}
function againDueLine(x) {
  const ideas = ideasNow().filter(i => x.ideas.includes(i.id)); if (!ideas.length) return "";
  const at = Math.max(Date.now() + DAY, Math.min(...ideas.map(i => againState(i, cases()).due)));
  return `It comes back in something different around ${new Date(at).toLocaleDateString(undefined, { day:"numeric", month:"long" })}.`;
}
function dailyUseHtml(p) {
  const x = p.id && cases().find(y => y.id === p.id); if (x) return caseHtml(x);
  if (p.failed) return `<p>The situation didn't arrive.</p><div class="row">${dailyBtn("retry", "Try again", true)}${dailyBtn("skip", "Skip it")}</div>`;
  return `<p class="muted" role="status">Finding a situation that needs something you've learned…</p><div>${dailyBtn("skip", "Skip it")}</div>`;
}
function dailyNewHtml(p) {
  if (p.from === "section") {
    const { c, u } = findUnit(p.cid, p.key), s = u?.body?.sections?.[p.i]; if (!s) return `<p>That lesson has changed.</p><div>${dailyBtn("next", "Finish", true)}</div>`;
    const left = sectionsLeft(u).filter(i => i !== p.i).length;
    return `<span class="small muted">${esc(c.title)} · ${esc(u.name)}</span><h3 data-focus tabindex="-1">${typeset(s.title)}</h3>${p.i === 0 ? `<div class="lede">${lessonText(u.body.overview)}</div>` : ""}${lessonText(s.text)}${seeSlot(lessonSee(c, u), u.body.see, p.i + 1)}
      ${dailyBtn("next", "Got it", true)}<div class="row"><button class="link" data-act="daily" data-op="whole">Read the whole lesson${left ? ` (${left} more part${left === 1 ? "" : "s"})` : ""}</button></div>`;
  }
  if (p.from === "write") return `<h3 data-focus tabindex="-1">${esc(p.about)}</h3><p>${esc(courses()[0]?.lessons[courses()[0].at]?.use || courses()[0]?.lessons[courses()[0].at]?.goal || "")}</p>${dailyBtn("write", "Write this lesson", true)}<div class="row">${dailyBtn("other", "Something else instead")}${dailyBtn("next", "Not today")}</div>`;
  return `<h3 data-focus tabindex="-1">${esc(p.text)}</h3><p class="muted">Guess first, then find out. It takes a few minutes, and you can go as deep as you like.</p>${dailyBtn("ask", "Start with a guess", true)}<div class="row">${dailyBtn("other", "A different one")}${dailyBtn("next", "Not today")}</div>`;
}
function dailySummary(d) {
  const line = p => { const x = p.kind === "use" && p.id && cases().find(y => y.id === p.id);
    return p.end === "skip" ? "" : p.kind === "recall" ? `<li>${p.end === "missed" ? "Met again" : "Remembered"}: ${esc(p.about)}</li>` : x?.doneAt ? `<li>${x.reply?.sound ? "Used" : "Tried"}: ${x.names.map(esc).join(" and ")}, on ${esc(x.where[0].toLowerCase() + x.where.slice(1))}</li>` : p.kind === "new" && p.end !== "none" ? `<li>New: ${esc(p.about)}</li>` : ""; };
  const lines = d.parts.map(line).join(""), sec = d.parts.find(p => p.from === "section"), x = d.parts.map(p => p.kind === "use" && cases().find(y => y.id === p.id)).find(y => y?.doneAt), more = dailyParts(d.done).length;
  return `<section class="learning stack" id="dailyPanel"><span class="eyebrow">Today</span><h2>${d.quick ? "That's one done." : "That's your five minutes."}</h2>${lines ? `<ul>${lines}</ul>` : ""}<p>You can stop here. If something caught you, follow it.</p>
    <div class="row">${sec && findUnit(sec.cid, sec.key).u ? dailyBtn("whole", "Go deeper into the lesson", false, `data-cid="${esc(sec.cid)}" data-key="${esc(sec.key)}"`) : ""}${x?.ideas[0].startsWith("L|") ? dailyBtn("lesson", "The lesson behind that situation", false, `data-id="${esc(x.ideas[0])}"`) : ""}${more ? dailyBtn("again", d.quick ? "Do the rest" : "Another five minutes") : ""}</div></section>`;
}
function dailyPanel() {
  const d = daily(); if (d?.finished) return dailySummary(d);
  if (!d) {
    const parts = dailyParts(); if (!parts.length || parts.every(p => p.from === "question" || p.from === "write")) return "";
    return `<section class="learning stack" id="dailyPanel"><span class="eyebrow">About five minutes</span><h2>Today's session</h2><ul class="daily-list">${parts.map(p => `<li><b>${DAILY_NAMES[p.kind]}</b><span>${dailyLine(p)}</span></li>`).join("")}</ul>${dailyBtn("start", "Start", true)}${quickPart(parts) ? `<div class="row">${dailyBtn("quick", "Just one · about a minute")}</div>` : ""}</section>`;
  }
  const p = d.parts[d.step];
  return `<section class="learning stack" id="dailyPanel"><div class="spread"><ol class="ask-steps" aria-label="Where you are">${d.parts.map((x, i) => `<li class="${i < d.step ? "on" : ""}"${i === d.step ? ` aria-current="step"` : ""}>${DAILY_NAMES[x.kind]}</li>`).join("")}</ol></div>
    ${p.kind === "recall" ? dailyRecallHtml(p) : p.kind === "use" ? dailyUseHtml(p) : dailyNewHtml(p)}<div><button class="link muted" data-act="daily" data-op="close">Stop for now</button></div></section>`;
}
const dailyRunning = () => { const d = daily(); return !!d && !d.finished && !d.closed; };
function dailyDraw(focus = false) { const box = $("dailyPanel"); if (!box || S.tab !== "today") return; box.outerHTML = dailyPanel(); if (focus) $("dailyPanel")?.querySelector("[role=status],[data-focus]")?.scrollIntoView({ block:"nearest" }); }
function openLessonAt(cid, key, i = -1) {
  const list = courses(), c = list.find(x => x.id === cid), at = c?.lessons.findIndex(u => lessonKey(u) === key); if (!c || at < 0) return toast("That lesson has been removed.");
  c.at = at; if (c.lessons[at].done) c.lessons[at].phase = 0; rememberCourse(c); courseScreen = "resume"; showTab("guided");
  const h = i >= 0 && $("guidedView").querySelectorAll(".journal > section > h3")[i]; h ? h.scrollIntoView({ block:"start" }) : window.scrollTo(0, 0);
}
async function checkCase(x) {
  const work = caseWork = { id:x.id, ctrl:new AbortController() }; dailyDraw();
  try {
    const r = readAgainReply(await ai(againReplyPrompt(x, x.ideas.map(id => ideasNow().find(i => i.id === id))), { strong:true, job:"check", fresh:true, signal:work.ctrl.signal }), x);
    if (!r) throw new AIError("The reply came back incomplete. Try again."); if (work.ctrl.signal.aborted) return;
    const y = changeCase(x.id, z => { z.reply = r; z.tries = (z.tries || 0) + 1; if (r.sound) { z.doneAt = Date.now(); delete z.draft; } }); if (y?.doneAt) { caseEvidence(y); reward(POINTS.case, { case:1 }); }
  } catch (e) { if (e.name !== "AbortError" && !e.quiet) toast(e.message, true); }
  finally { caseWork = null; dailyDraw(true); }
}
actions["learn-instead"] = () => learnTopic($("topic").value);
actions.daily = (el, e) => {
  const op = el.dataset.op, d = daily(), p = d?.parts?.[d.step], x = p?.kind === "use" && p.id && cases().find(y => y.id === p.id);
  if (op === "start") return dailyStart(dailyParts());
  if (op === "quick") { const one = quickPart(dailyParts()); return dailyStart(one ? [one] : dailyParts(), { quick:!!one }); }
  if (op === "again") return dailyStart(dailyParts(d?.done), { done:d?.done });
  if (op === "resume") { delete d.closed; dailySave(d); return dailyEnter(); }
  if (op === "one") return dailyStart([{ kind:"use", id:"", now:true }]);
  if (op === "lesson") { const [, cid, ...k] = el.dataset.id.split("|"); return openLessonAt(cid, k.join("|")); }
  if (op === "whole") { const cid = el.dataset.cid || p?.cid, key = el.dataset.key || p?.key; if (p?.from === "section") { markSeen(cid, key, [p.i]); dailyNext(); } return openLessonAt(cid, key, p?.i ?? -1); }
  if (!d || !p) return;
  if (op === "close") { d.closed = true; dailySave(d); caseWork?.ctrl.abort(); return renderToday(); }
  if (op === "next") { if (p.from === "section") markSeen(p.cid, p.key, [p.i]); return dailyNext(p.kind === "new" && p.from !== "section" ? "none" : p.end || "done"); }
  if (op === "skip" || op === "later") { caseWork?.ctrl.abort(); return dailyNext("skip"); }
  if (op === "retry") { delete p.failed; dailySave(d); return dailyCase(); }
  if (op === "show") { p.reply = $("dailyReply").value.trim(); p.shown = true; dailySave(d); return dailyDraw(true); }
  if (op === "had" || op === "missed") {
    if (e?.detail > 1) return; const pass = op === "had", all = queue(), it = p.card && all.find(c => c.id === p.card), row = !p.card && focusPool().find(r => r.key === p.row);
    if (it) { reviewCard(it, pass ? 3 : 1, 0, p.reply || ""); save("prism_spaced_queue", all); counts(); syncSoon(); } else if (row) focusRate(row, pass, p.reply || "");
    return dailyNext(pass ? "done" : "missed");
  }
  if (op === "other") { d.done = [...(d.done || []), p.text || "write"]; const n = dailyNew(d.done); if (n) d.parts[d.step] = { kind:"new", ...n }; dailySave(d); return dailyDraw(); }
  if (op === "ask") { dailyNext(); const q = p.q && questions().find(y => y.id === p.q), n = q?.steps.at(-1)?.reply?.next?.find(y => y.question === p.text); if (!n) return startQuestion(p.text); openQuestion(q.id, q.steps.at(-1).id); return addStep(n.question, n.kind, n.search); }
  if (op === "write") { dailyNext(); courseScreen = "resume"; showTab("guided"); return $("guidedView").querySelector('[data-step="write"]')?.click(); }
  if (op === "stop-case") return caseWork?.ctrl.abort();
  if (!x || caseWork) return;
  if (op === "hint") { const t = answerText($("caseAnswer")); changeCase(x.id, y => { y.hint = true; if (t) y.draft = t; }); return dailyDraw(); }
  if (op === "reveal") { changeCase(x.id, y => { y.doneAt = Date.now(); }); return dailyDraw(true); }
  if (op === "check") { const t = answerText($("caseAnswer")); if (!t) return $("caseAnswer").focus(); return checkCase(changeCase(x.id, y => { y.answer = y.draft = t; })); }
};
$("todayView").addEventListener("input", e => {
  if (e.target.id === "caseAnswer") { const d = daily(), id = d?.parts?.[d.step]?.id; if (id) save(CASES_KEY, cases().map(x => x.id === id ? { ...x, draft:answerText(e.target) || e.target.value } : x)); }
  if (e.target.id === "dailyReply") { const d = daily(); if (d) { d.parts[d.step].reply = e.target.value; dailySave(d); } }
});
