/* ---------- Go deeper: what you see ---------- */
const deepBtn = (act, label, primary = false, extra = "") => `<button class="btn${primary ? " primary big" : ""}" data-act="${act}" ${extra}>${label}</button>`;
/* Seven steps don't fit across a phone with their names, so the bar shows how far, and only the step you're on is named. */
const deepSteps = at => { const now = DEEP_STEPS.findIndex(s => s[0] === at); return `<div class="deep-steps" role="group" aria-label="Step ${now + 1} of ${DEEP_STEPS.length}: ${deepName(at)}"><p><strong>${deepName(at)}</strong><span class="small muted">${now + 1} of ${DEEP_STEPS.length}</span></p><ol>${DEEP_STEPS.map(([k, name], i) => `<li title="${name}" class="${i < now ? "on" : ""}"${i === now ? ` aria-current="step"` : ""}></li>`).join("")}</ol></div>`; };
const deepName = k => DEEP_STEPS.find(s => s[0] === k)?.[1] || "";
const deepProblem = x => `${thingHtml(x)}<p class="lessonCopy"><b>${typeset(x.task)}</b></p>`;
function deepStream() {
  const box = $("deepLive"); if (!box || !deepWork?.making) return; const get = k => liveFields(deepWork.text, k)[0] || "", where = get("where"), m = get("material"), task = get("task");
  box.innerHTML = `${where ? `<h3>${esc(where)}</h3>` : ""}${m ? `${thingHtml({ material:m })}` : ""}${task ? `<p class="lessonCopy"><b>${typeset(task)}</b></p><p class="small muted">You can start thinking. Checking the solution…</p>` : ""}`;
}
/* What PRISM said about an answer. A first answer with a mistake in it says so, but not where, because the next question lets you find it. */
function deepBack(t, next) {
  const b = t.back; if (t.shown) return `<div class="ask-key"><span class="eyebrow">One way to answer it</span>${lessonText(t.answer)}</div>`; if (!b) return "";
  return `${b.holds ? `<div><span class="eyebrow">What holds up</span>${lessonText(b.holds)}</div>` : ""}${b.aim ? `<div><span class="eyebrow">Your doubt</span>${lessonText(b.aim)}</div>` : ""}${b.explain ? `<div class="ask-key"><span class="eyebrow">${b.settled ? "What that shows" : "The missing piece"}</span>${lessonText(b.explain)}</div>` : !b.settled && next ? `<p>${t.kind === "try" ? "One part of it doesn't hold up yet. This next question goes after it." : "Not quite there yet. Try it from this side."}</p>` : ""}${b.doubt ? `<p class="small sample-tag">The problem itself may be at fault. ${typeset(b.doubt)}</p>` : ""}`;
}
const deepPast = list => list.map(t => `<details class="item deep-turn"><summary>${t.kind === "try" ? "Your first answer" : t.kind === "rework" ? "Your last answer" : deepName(t.kind)}</summary><div class="stack">${["try", "rework"].includes(t.kind) ? "" : `<p><b>${typeset(t.ask)}</b></p>`}${t.said ? `<div><span class="eyebrow">You said</span>${answerHtml(t.said)}</div>` : ""}${t.unsure ? `<p class="small muted">Least sure of: ${esc(t.unsure)}</p>` : ""}${deepBack(t)}</div></details>`).join("");
function deepTurn(x, t) {
  const done = x.turns.filter(y => y.doneAt), last = done.at(-1), first = t.kind === "try", flaw = first && x.second && (x.second.missing || x.second.differs);
  return `${deepSteps(t.kind)}${first ? `${x.rung ? `<p class="muted">${x.rung === 1 ? "Real problems come with things that don't matter. Part of this one is deciding what does." : "There's no single right answer to this one. Make a call, and defend it."}</p>` : ""}${deepProblem(x)}${x.tests ? `<p class="small"><b>Last time you told yourself:</b> “${esc(x.tests)}” See if it holds here.</p>` : ""}` : `<div class="menu"><details class="item"><summary>The problem</summary><div class="stack">${deepProblem(x)}</div></details>${deepPast(done.slice(0, -1))}</div><section class="stack deep-back" role="status">${last.said ? `<details class="small"><summary>What you just said</summary>${answerHtml(last.said)}</details>` : ""}${deepBack(last, true)}</section>${t.kind === "why" ? `<p class="muted">From here it goes past the lesson, to what a master's student would be asked. You can finish whenever you like.</p>` : ""}<h3 class="deep-ask">${typeset(t.ask)}</h3>`}
    ${flaw ? `<div class="sample-tag small stack"><p>${x.second.missing ? `A second check thinks something is missing: ${typeset(x.second.missing)}` : "Two separate solutions to this one disagree, so it may have a mistake in it."} It won't count against you.</p><div><button class="link" data-act="deep-swap">Give me a different one</button></div></div>` : ""}
    ${t.hinted && t.hint ? `<p class="small"><b>Start here.</b> ${typeset(t.hint)}</p>` : ""}
    <label class="field"><span>${t.kind === "rework" ? "Change whatever needs changing" : first ? "What's really going on here, what would you do, and why?" : "Say what you think, and why"}</span><textarea id="deepAnswer" rows="${t.kind === "rework" ? 10 : 5}" maxlength="6000">${esc(answerShown(t.draft ?? t.said ?? ""))}</textarea></label>${answerDraw("deepAnswer")}
    ${first ? `<label class="field"><span>Which part are you least sure of? <span class="muted">Optional</span></span><input id="deepUnsure" type="text" maxlength="300" autocomplete="off" value="${esc(t.unsure || "")}"></label>` : ""}
    <div class="stack">${deepBtn("deep-answer", t.kind === "rework" ? "Finish" : "That's my answer", true)}<div class="row">${t.kind === "rework" ? "" : t.hint && !t.hinted ? `<button class="link" data-act="deep-hint">I'm stuck</button>` : `<button class="link" data-act="deep-tell">Show me</button>`}${deepSaid(x) && t.kind !== "rework" ? `<button class="link" data-act="deep-stop">Finish here</button>` : ""}<button class="link" data-act="deep-home">Leave it for now</button></div></div>
    <p class="small muted">It's saved as you write, so you can come back any time.</p>`;
}
function deepOver(x) {
  const e = x.end, first = x.turns.find(t => t.kind === "try" && t.said), again = x.turns.find(t => t.kind === "rework" && t.said), back = ideasNow().filter(i => e.shaky.some(s => s.ideas.includes(i.id)));
  const due = back.length ? Math.max(Date.now() + DAY, Math.min(...back.map(i => againState(i, cases()).due))) : 0;
  return `${e.grew ? `<p class="lede">${typeset(e.grew)}</p>` : ""}
    ${e.solid.length ? `<section class="stack"><h3>What's solid</h3><ul class="deep-solid">${e.solid.map(s => `<li>${typeset(s.text)}</li>`).join("")}</ul></section>` : ""}
    ${e.shaky.length ? `<section class="stack"><h3>What's shaky</h3>${e.shaky.map(s => `<div class="item stack"><p>${typeset(s.text)}</p>${s.fix ? `<p class="ask-key"><span class="eyebrow">See it this way</span>${typeset(s.fix)}</p>` : ""}</div>`).join("")}${due ? `<p class="small muted">It comes back in a real situation around ${new Date(due).toLocaleDateString(undefined, { day:"numeric", month:"long" })}.</p>` : /^[OS]/.test(x.from) && !e.doubt ? `<p class="small muted">It's in Review now, so you'll meet it again.</p>` : ""}</section>` : ""}
    ${e.doubt ? `<p class="small sample-tag">The problem itself was faulty, so none of this counts towards your progress. ${typeset(e.doubt)}</p>` : ""}
    ${e.eye ? `<section class="stack"><h3>How a master sees it</h3><dl class="deep-eye">${[["first", "Notices first"], ["ignore", "Sets aside"], ["change", "Would change their mind"]].filter(([k]) => e.eye[k]).map(([k, t]) => `<div><dt>${t}</dt><dd>${typeset(e.eye[k])}</dd></div>`).join("")}</dl></section>` : ""}
    <section class="stack"><h3>Your rule of thumb</h3>${x.tests ? `<p class="small muted">Last time: “${esc(x.tests)}”</p>${e.held ? `<p>${typeset(e.held)}</p>` : ""}` : ""}<label class="field"><span>One line to remember next time. Your next problem on this will put it to the test.</span><input id="deepRule" type="text" maxlength="200" autocomplete="off" value="${esc(x.rule ?? x.tests ?? "")}" placeholder="When I see…, I should…"></label></section>
    ${e.further ? `<section class="stack"><h3>What a supervisor would still push on</h3><p>${typeset(e.further)}</p></section>` : ""}
    ${x.field?.length ? `<section class="stack"><h3>Ideas from the field</h3><div class="menu">${x.field.map((f, i) => `<details class="item"><summary>${typeset(f.name)}</summary><div class="stack"><p>${typeset(f.says)}</p><div><button class="link" data-act="deep-idea" data-n="${i}">Look into this</button></div></div></details>`).join("")}</div></section>` : ""}
    ${e.next ? `<section class="stack"><h3>Worth following from here</h3><button class="ask-next" data-act="deep-follow"><span class="small muted">${typeset(e.next.why)}</span>${typeset(e.next.question)}</button></section>` : ""}
    ${x.slim ? "" : `<div class="menu">${first && again ? `<details class="item"><summary>Your first answer and your last</summary><div class="ask-shift"><div><span class="eyebrow">First</span>${answerHtml(first.said)}</div><div><span class="eyebrow">Last</span>${answerHtml(again.said)}</div></div></details>` : ""}${e.strong ? `<details class="item"><summary>A strong answer</summary>${lessonText(e.strong)}</details>` : ""}<details class="item"><summary>The problem</summary><div class="stack">${deepProblem(x)}</div></details>${deepPast(x.turns.filter(t => t.doneAt && !["try", "rework"].includes(t.kind)))}</div>`}
    <div class="row">${deepBtn("deep-go", "Another problem on this", false, `data-from="${esc(x.from)}"`)}${deepBtn("deep-home", "Done")}</div>`;
}

/* ---------- Choosing one ---------- */
/* What you could go deeper on: courses you've read some of, then your latest lessons, questions you've finished and older lectures. */
function deepChoices(most = 5) {
  const list = savedCourses().filter(c => !retiredSample(c)).map(mapSkills), read = c => c.lessons.filter(u => u.body && !u.body.blocked && u.skills?.length && lessonRead(u)), out = [], add = (from, t, d) => { if (!out.some(o => o.from === from)) out.push({ from, t, d }); };
  list.slice(0, 3).forEach(c => { const n = read(c).length; if (n > 1) add(`C|${c.id}`, c.title, n === c.lessons.length ? "The whole course" : `The ${n} lessons you've read`); });
  list.flatMap(c => read(c).map(u => ({ c, u, at:+u.edited || +u.completedAt || 0 }))).sort((a, b) => b.at - a.at).slice(0, 3).forEach(({ c, u }) => add(fromLesson(c, u), u.name, c.title));
  questions().filter(q => q.steps.some(s => s.stage === "done")).slice(0, 2).forEach(q => add(`Q|${q.id}`, q.title, "A question you asked")); if (S.lecture) add(fromLecture(S.lecture), S.lecture.topic, "A lecture");
  const open = new Set(deeps().filter(x => !x.doneAt).map(x => x.from)); return out.filter(o => !open.has(o.from)).slice(0, most);
}
const deepGoing = x => `<div class="item spread"><div class="grow"><strong>${esc(x.where)}</strong><p class="small muted">${esc(x.title)} · ${deepName(deepNow(x)?.kind)}</p></div>${deepBtn("deep-open", "Carry on", false, `data-id="${esc(x.id)}"`)}</div>`;
const deepPick = o => `<button class="ask-next" data-act="deep-go" data-from="${esc(o.from)}"><span class="small muted">${esc(o.d)}</span>${typeset(o.t)}</button>`;
function deepHomeHtml() {
  const all = deeps(), going = all.filter(x => !x.doneAt), done = all.filter(x => x.doneAt), pick = deepChoices(6), rules = done.filter((x, i) => x.rule && !done.slice(0, i).some(y => y.rule && y.ideas.some(id => x.ideas.includes(id)))); // The latest one for each idea.
  return `<div class="learning stack"><h2>Go deeper</h2><p>One real problem, from what the lesson taught to what a master's student would be asked. You answer, PRISM finds the weak spots, then asks why it holds, where it breaks, what the other side would say and what would settle it. Each step takes a few minutes, and nothing is marked.</p>
    ${going.length ? `<div class="stack"><h3>Part way through</h3>${going.map(deepGoing).join("")}</div>` : ""}${pick.length ? `<div class="stack"><h3>Start one on</h3>${pick.map(deepPick).join("")}</div>` : going.length ? "" : `<div class="empty">Read a lesson or finish a question, and you can go deeper on it here.</div>`}</div>
    ${rules.length ? `<div class="stack"><h3>Your rules of thumb</h3><ul class="deep-rules">${rules.slice(0, 20).map(x => `<li>${esc(x.rule)}<span class="small muted">${esc(x.names.join(", "))}</span></li>`).join("")}</ul></div>` : ""}
    ${done.length ? `<div class="stack"><h3>What you've worked through</h3><div class="list">${done.map(x => `<div class="item spread"><div class="grow"><strong>${esc(x.where)}</strong><p class="small muted">${esc(x.title)} · ${new Date(x.doneAt).toLocaleDateString(undefined, { day:"numeric", month:"long" })}</p></div><div class="row">${deepBtn("deep-open", "Look back", false, `data-id="${esc(x.id)}"`)}<button class="link" data-act="deep-delete" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.where)}">Delete</button></div></div>`).join("")}</div></div>` : ""}`;
}
function renderDeep() {
  const box = $("deepView"), x = deepX(), w = deepWork; if (!box) return;
  if (w?.making) { box.innerHTML = `<article class="learning stack"><span class="small muted">${esc(w.title)}</span><p class="muted" role="status">${esc(w.label)}</p><div id="deepLive" class="stack"></div><div>${deepBtn("deep-cancel", "Cancel")}</div></article>`; return deepStream(); }
  if (!x) { box.innerHTML = deepHomeHtml(); return; } const t = deepNow(x);
  box.innerHTML = `<div class="spread"><button class="link" data-act="deep-home">Go deeper</button>${deepWay(x)}</div><article class="learning stack"><span class="small muted">${esc(x.title)}</span><h2>${esc(x.where)}</h2>${w?.id === x.id ? `<div class="stack">${deepSteps(t?.kind || "rework")}<p class="muted" role="status">${esc(w.label)}</p><div>${deepBtn("deep-cancel", "Cancel")}</div></div>` : x.doneAt ? deepOver(x) : deepTurn(x, t)}</article>`;
}
const deepWay = x => x.from[0] === "L" || x.from[0] === "C" ? `<button class="link" data-act="deep-lesson">${x.from[0] === "L" ? "The lesson" : "The course"}</button>` : x.from[0] === "Q" ? `<button class="link" data-act="ask-open" data-id="${esc(x.from.slice(2))}">Your question</button>` : "";
const deepShow = id => { deepOpen = id; showTab("deep"); window.scrollTo(0, 0); };

/* ---------- Ways in ---------- */
/* One line under a lesson, a lecture or a course: start, carry on, or do another. */
function deepLine(from, text) {
  const all = deeps().filter(x => x.from === from), open = all.find(x => !x.doneAt), n = all.filter(x => x.doneAt).length;
  return `<div class="deep-line"><div class="grow"><strong>Go deeper</strong><p class="small muted">${open ? `You're part way through: ${esc(open.where)}` : n ? `You've worked through ${n === 1 ? "a problem" : `${n} problems`} on this.` : text}</p></div>${deepBtn("deep-go", open ? "Carry on" : n ? "Another" : "Start", false, `data-from="${esc(from)}"`)}</div>`;
}
/* Where a course ends. */
function courseEnd(c) {
  const from = `C|${c.id}`, open = deeps().find(x => x.from === from && !x.doneAt), done = deeps().filter(x => x.from === from && x.doneAt), one = c.lessons.length === 1;
  return `<span class="eyebrow">${one ? "Lesson finished" : "Every lesson read"}</span><h2>${done.length ? "You've put it to work" : "Now put it all together"}</h2><p>${done.length ? "Take on another problem, or follow something it opened up." : `One real problem that needs ${one ? "what you learned" : "several of these lessons at once"}. You answer it, PRISM asks about the weak spots, and you find out what you really understand. It takes a few minutes a step, and you can stop and come back.`}</p>
    ${deepBtn("deep-go", open ? "Carry on" : done.length ? "Another problem" : "Go deeper", true, `data-from="${esc(from)}"`)}${done.length ? `<div class="stack">${done.slice(0, 3).map(x => `<button class="ask-next" data-act="deep-open" data-id="${esc(x.id)}"><span class="small muted">Look back</span>${esc(x.where)}</button>`).join("")}</div>` : ""}`;
}
Object.assign(actions, {
  "deep-go":el => deepStart(el.dataset.from), "deep-open":el => deepShow(el.dataset.id || el.dataset.v), "deep-home":() => { deepOpen = ""; showTab("deep"); window.scrollTo(0, 0); }, "deep-cancel":() => deepWork?.ctrl.abort(),
  "deep-answer":() => deepAnswer(), "deep-hint":() => { const x = deepX(); if (!x || deepWork) return; deepDraft($("deepAnswer")); changeDeep(x.id, y => { deepNow(y).hinted = true; }); renderDeep(); $("deepAnswer").focus(); },
  "deep-tell":() => { const x = deepX(); if (!x || deepWork) return; deepDraft($("deepAnswer")); changeDeep(x.id, y => { const t = deepNow(y); t.shown = true; deepMove(y, t, null, Date.now(), uid()); }); renderDeep(); $("deepView").querySelector("[role=status]")?.scrollIntoView({ block:"start" }); },
  "deep-stop":() => { const x = deepX(); if (deepWork || !x) return; const said = answerText($("deepAnswer")); if (said) changeDeep(x.id, y => { const n = deepNow(y); n.said = n.draft = said; }); return deepEnd(x.id); },
  "deep-swap":() => { const x = deepX(); if (!x || deepWork) return; forget([x]); save(DEEP_KEY, deeps().filter(y => y.id !== x.id)); syncSoon(); return deepStart(x.from); },
  "deep-follow":() => { const n = deepX()?.end?.next; if (!n) return; const had = questions().find(q => norm(q.title) === norm(n.question)); return had ? openQuestion(had.id) : startQuestion(n.question); },
  "deep-idea":el => { const x = deepX(), f = x?.field?.[+el.dataset.n]; if (!f) return; const title = `What is ${f.name}, and where do people disagree about it?`, had = questions().find(q => norm(q.title) === norm(title)); return had ? openQuestion(had.id) : startQuestion(title); },
  "deep-lesson":() => { const x = deepX(), [k, cid, ...r] = x.from.split("|"); if (k === "L") return openLessonAt(cid, r.join("|")); const c = courses().find(y => y.id === cid); if (!c) return toast("That course has been removed."); rememberCourse(c); courseScreen = "resume"; showTab("guided"); },
  "deep-delete":async el => { const x = deeps().find(y => y.id === el.dataset.id); if (!x || !await ask(`Delete “${x.where}” and everything you wrote in it? This can't be undone.`, "Delete")) return; forget([x]); save(DEEP_KEY, deeps().filter(y => y.id !== x.id)); syncSoon(); renderDeep(); }
});
$("deepView").addEventListener("input", e => { if (e.target.id === "deepAnswer") deepDraft(e.target); if (e.target.id === "deepUnsure") deepDraft($("deepAnswer")); if (e.target.id === "deepRule" && deepOpen) save(DEEP_KEY, deeps().map(x => x.id === deepOpen ? { ...x, rule:e.target.value } : x)); });
$("deepView").addEventListener("change", e => { if (e.target.id === "deepRule" && deepOpen) { const rule = e.target.value.trim(); changeDeep(deepOpen, x => { x.rule = rule; }); } }); // No message: it would land under the finger that is tapping the next button.
