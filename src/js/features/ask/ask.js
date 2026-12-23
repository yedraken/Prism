/* ---------- Questions: guess, learn, try it, think again ----------
   The short way to learn in PRISM. One step takes a few minutes and two AI calls, and you choose whether to go deeper. */
const ASK_KEY = "prism_questions", KEEP_DAYS = 7;
const STARTERS = [["Why did Rome fall?", "history"], ["Why does time only go forwards?", "physsci"], ["Could you be wrong about being conscious?", "philosophy"], ["Why do we need sleep?", "lifesci"], ["Why are some infinities bigger than others?", "maths"], ["Why do prices rise when nobody wants them to?", "socsci"],
  ["Why do we forget our early childhood?", "psychology"], ["Why are most deserts at the same latitudes?", "geography"], ["Why does a sad song feel good?", "artmedia"], ["Is free will compatible with physics?", "philosophy"], ["Why can't you unscramble an egg?", "physsci"], ["Why did agriculture catch on if it made people sicker?", "history"],
  ["How does a cell know what to become?", "lifesci"], ["Why do honest people cheat a little?", "psychology"], ["What makes a proof a proof?", "maths"], ["Why do rich countries stay rich?", "socsci"], ["Why do we trust an unreliable narrator?", "literature"], ["Why do some rivers never reach the sea?", "geography"]];
const questions = () => load(ASK_KEY, []);
let askOpen = "", askStep = "", askWork = null, askShown = 0;
const askSources = new Map();
/* Always changes the latest saved copy, because a sync or another step may have saved since the page was drawn. */
function changeQuestion(id, fn) {
  const all = questions(), q = all.find(x => x.id === id); if (!q) return null;
  fn(q); q.edited = Date.now(); q.rev = (q.rev || 0) + 1;
  if (!save(ASK_KEY, [q, ...all.filter(x => x !== q)])) toast("Couldn't save your question. Your storage may be full.", true);
  syncSoon(); return q;
}
const changeStep = (id, sid, fn) => changeQuestion(id, q => { const s = q.steps.find(x => x.id === sid); if (s) { fn(s, q); s.edited = Date.now(); } });
const askNow = () => { const q = questions().find(x => x.id === askOpen); return { q, s:q?.steps.find(x => x.id === askStep) || currentStep(q) }; };

/* ---------- Sources, looked up while you're still guessing ---------- */
async function wikiForQuestion(text, deep) {
  const j = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(text)}&gsrnamespace=0&gsrlimit=3&prop=extracts&explaintext=1&exlimit=3&${deep ? "exchars=3000" : "exintro=1"}&format=json&origin=*`, 6000)).json();
  return Object.values(j.query?.pages || {}).filter(p => (p.extract || "").length > 200).sort((a, b) => a.index - b.index)
    .map(p => ({ label:`${p.title}, Wikipedia`, url:`https://en.wikipedia.org/?curid=${+p.pageid}`, text:p.extract.slice(0, deep ? 2600 : 1500) }));
}
function findAskSources(q, s) {
  if (askSources.has(s.id)) return askSources.get(s.id);
  const text = s.search || s.question, deep = s.depth >= 3;
  const job = Promise.allSettled([wikiForQuestion(text, deep), ...(deep ? [findEvidence(text, s.search || q.title)] : [])])
    .then(all => all.flatMap(r => r.status === "fulfilled" ? r.value : []).slice(0, deep ? 5 : 3).map((x, i) => ({ id:`S${i + 1}`, label:x.label, url:x.url, text:x.text.slice(0, 2600) })));
  askSources.set(s.id, job); return job;
}

/* ---------- Starting and moving on ---------- */
function startQuestion(text) {
  const title = String(text || "").trim().replace(/\s+/g, " ").slice(0, 300); if (!title) return $("askInput")?.focus();
  const s = newStep(title), q = { id:uid(), title, discipline:detectSubject(title) || STARTERS.find(x => x[0] === title)?.[1] || "", at:Date.now(), edited:Date.now(), rev:1, steps:[s] };
  save(ASK_KEY, [q, ...questions()]); syncSoon(); openQuestion(q.id, s.id);
}
function openQuestion(id, sid = "") {
  askOpen = id; askStep = sid; const { q, s } = askNow();
  if (s?.stage === "guess") findAskSources(q, s);
  showTab("ask"); window.scrollTo(0, 0);
}
function addStep(question, kind, search = "") {
  const text = String(question || "").trim(); if (!text) return $("askOwn")?.focus();
  const { q, s } = askNow(), step = newStep(text, { kind, search, depth:nextDepth(s, kind) });
  changeQuestion(q.id, x => { x.steps.push(step); }); openQuestion(q.id, step.id);
}
/* Runs one AI call for a step. It can be cancelled, and nothing you wrote is lost if it fails. */
async function askCall(kind, label, prompt, opt, done) {
  if (askWork) return;
  const { q, s } = askNow(), work = askWork = { q:q.id, s:s.id, kind, label, text:"", ctrl:new AbortController() };
  renderAsk();
  try {
    const raw = await ai(await prompt(q, s), { ...opt, signal:work.ctrl.signal, onText:kind === "teach" ? t => { work.text = t; askStream(); } : undefined });
    if (!work.ctrl.signal.aborted) await done(raw, q, s);
  } catch (e) { if (e.name !== "AbortError" && !e.quiet) toast(e.message, true); }
  finally { askWork = null; if (S.tab === "ask") { renderAsk(); if (askOpen === q.id) $("askView").querySelector("[data-focus]")?.focus({ preventScroll:true }); } }
}
let askRefs = [];
function askTeach() {
  return askCall("teach", "Finding sources and writing your answer…", async (q, s) => {
    askRefs = await withinTime(findAskSources(q, s), 3500, []); return askTeachPrompt(q, s, askRefs);
  }, { job:"lecture" }, (raw, q, s) => {
    const t = readTeaching(raw, askRefs); if (!t) throw new AIError("The answer came back incomplete. Try again.");
    if (t.case) { // Models tend to put the right answer first, so the order is changed here.
      const o = shuffleOptions(t.case.question, t.case.options.map((text, i) => ({ text, trap:t.case.traps[i] })), t.case.answer);
      t.case = { ...t.case, options:o.options.map(x => x.text), traps:o.options.map(x => x.trap), answer:o.answer };
    }
    changeStep(q.id, s.id, (x, all) => { Object.assign(x, t, { stage:"learn" }); if (!all.discipline && DISCIPLINES[raw.discipline]) all.discipline = raw.discipline; });
    askSources.delete(s.id);
  });
}
function askReply() {
  return askCall("reply", "Reading what you wrote…", askReplyPrompt, { job:"judge", fresh:true }, (raw, q, s) => {
    const r = readReply(raw, s); if (!r) throw new AIError("The reply came back incomplete. Try again.");
    changeStep(q.id, s.id, x => { x.reply = r; x.stage = "done"; x.doneAt ||= Date.now(); }); keepCard(q.id);
  });
}
/* "Keep this" adds one review card, first due in a week: can you still explain it? Nothing else makes reviews. */
function keepCard(id) {
  const q = questions().find(x => x.id === id), all = queue(), card = all.find(c => c.questionId === id); if (!q) return;
  if (!q.keep) { if (card) { remember(idOf(card)); save("prism_spaced_queue", all.filter(c => c !== card)); counts(); } return; }
  const last = [...q.steps].reverse().find(s => s.now), expertKey = [...q.steps.filter(s => s.stage === "done" && s.key).map(s => s.key), last ? `What you wrote last time: ${last.now}` : ""].filter(Boolean).join("\n\n");
  if (card) { if (card.expertKey !== expertKey) { card.expertKey = expertKey; card.rev = (card.rev || 0) + 1; save("prism_spaced_queue", all); } return; }
  addCards([{ questionId:id, kind:"card", topic:q.title, discipline:q.discipline, scenario:`Can you still explain this in your own words? ${q.title}`, expertKey, dueAt:Date.now() + KEEP_DAYS * DAY }]);
}

/* ---------- What you see ---------- */
const askBtn = (act, label, primary = false, extra = "") => `<button class="btn${primary ? " primary big" : ""}" data-act="${act}" ${extra}>${label}</button>`;
const askForm = (big, main = true) => `<form id="askForm" class="stack"><label class="${big ? "ask-big" : "field"}"><span class="${big ? "sr" : ""}">Your question</span><input id="askInput" type="text" maxlength="300" autocomplete="off" placeholder="Why does…? How do…? Could…?"></label><button class="btn${main ? " primary" : ""} big" type="submit">Start with a guess</button></form>`;
function starterChips() {
  const asked = new Set(questions().map(q => norm(q.title))), left = STARTERS.filter(x => !asked.has(norm(x[0]))), n = left.length;
  if (!n) return "";
  const from = (Math.floor(Date.now() / DAY) * 3 + askShown * 3) % n, some = [0, 1, 2].map(i => left[(from + i) % n]).filter((x, i, a) => a.indexOf(x) === i);
  return `<div class="stack ask-starters">${some.map(([t]) => `<button class="link" data-act="ask-start" data-v="${esc(t)}">${esc(t)}</button>`).join("")}${n > 3 ? `<button class="link muted" data-act="ask-more">Show others</button>` : ""}</div>`;
}
/* The card at the top of Today. */
function askCard(main = true) {
  const list = questions(), open = list.find(q => q.steps.some(s => s.stage !== "done"));
  return `<div class="learning stack ask-card"><span class="eyebrow">A few minutes</span><h2>What are you curious about?</h2>
    ${open ? `<div class="item spread"><div class="grow"><strong>${esc(currentStep(open).question)}</strong><p class="small muted">You're part way through this one.</p></div>${askBtn("ask-open", "Carry on", false, `data-id="${esc(open.id)}"`)}</div>` : ""}
    ${askForm(true, main)}${starterChips()}${list.length ? `<button class="link" data-act="tab" data-tab="ask">Your questions (${list.length})</button>` : ""}</div>`;
}
const askSteps = s => { const at = stepStage(s); return `<ol class="ask-steps" aria-label="Where you are">${["Guess", "Learn", "Try it", "Think again"].map((n, i) => `<li class="${i < at ? "on" : ""}"${i === at ? ` aria-current="step"` : ""}>${n}</li>`).join("")}</ol>`; };
const askDepth = n => `<span class="ask-depth" title="Depth ${n} of ${DEPTHS.length}"><span aria-hidden="true">${DEPTHS.map((_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>${esc(DEPTHS[n - 1].name)}</span>`;
const askSure = v => `<div class="conf-pick" role="group" aria-label="How sure are you?"><span class="small muted">How sure?</span>${CONF.map(([n, t]) => `<button class="chipbtn" type="button" data-act="ask-sure" data-v="${n}" aria-pressed="${v === n}">${t}</button>`).join("")}</div>`;
const askParas = t => lessonText(t); // Paragraphs, and any table, formula or diagram in them.
/* The thing to work on. It says when it was made up, so an invented letter isn't remembered as a real one. */
const thingHtml = x => `<blockquote class="use-material">${askParas(x.material)}${x.own || x.quoted ? "" : `<footer class="small muted">Made up for practice</footer>`}</blockquote>`;
const askSupport = s => s.support?.length ? `<details class="small"><summary>Backed by ${s.support.length === 1 ? "a source passage" : `${s.support.length} source passages`}</summary>${s.support.map(e => `<p>“${esc(e.quote)}” ${readingUrl(e.url) ? `<a href="${esc(readingUrl(e.url))}" target="_blank" rel="noopener">${esc(e.label)}</a>` : esc(e.label)}</p>`).join("")}</details>` : `<p class="small sample-tag">From the AI's general knowledge. No source passage was matched to this.</p>`;
const askWaiting = () => `<div class="stack" role="status"><p class="muted">${esc(askWork.label)}</p><div id="askLive"></div><div>${askBtn("ask-cancel", "Cancel")}</div></div>`;
function askStream() {
  const box = $("askLive"); if (!box || !askWork || askWork.q !== askOpen) return;
  const get = k => liveFields(askWork.text, k)[0] || "", r = get("reaction"), a = get("answer");
  box.innerHTML = `${r ? `<p class="ask-react">${esc(r)}</p>` : ""}${a ? `<p class="lessonCopy">${esc(a)}</p>` : ""}`;
}
function askCaseResult(s) {
  const c = s.case, right = s.pick === c.answer;
  return `<div class="ask-result ${right ? "good" : "bad"}"><strong>${right ? "That's the one that holds up." : "That one doesn't hold up."}</strong>${right ? "" : `<p><span class="muted">You chose:</span> ${typeset(c.options[s.pick])}${c.traps[s.pick] ? `<br><span class="muted">The catch:</span> ${typeset(c.traps[s.pick])}` : ""}</p><p><span class="muted">Better:</span> ${typeset(c.options[c.answer])}</p>`}<p>${typeset(c.why)}</p></div>`;
}
function askBody(q, s) {
  if (askWork?.q === q.id && askWork.s === s.id) return askWaiting();
  if (s.stage === "guess") return `<p class="muted">Before you read anything, what's your best guess? A wrong one helps: the answer starts from it.</p>
    <textarea id="askGuess" rows="3" maxlength="1500" aria-label="Your guess" data-draft="guess" data-focus placeholder="I think it's because…">${esc(s.draft || s.guess)}</textarea>${askSure(s.sure)}
    <div class="stack">${askBtn("ask-guess", "See the answer", true)}<button class="link" data-act="ask-noidea">I have no idea</button></div>`;
  if (s.stage === "learn") return `${s.reaction ? `<p class="ask-react">${typeset(s.reaction)}</p>` : ""}${askParas(s.answer)}${seeSlot(askSee(q, s), s.see, 1)}<p class="ask-key"><span class="eyebrow">The idea</span>${typeset(s.key)}</p>${askSupport(s)}${seePanel(askSee(q, s), s.see, true)}${askBtn("ask-try", s.case ? "Try it on a new case" : "Say what you think now", true, "data-focus")}`;
  if (s.stage === "case") return `<p class="lessonCopy">${typeset(s.case.question)}</p>
    <div class="ask-opts" role="group" aria-label="Your answer">${s.case.options.map((o, i) => `<button class="ask-opt" data-act="ask-pick" data-i="${i}" aria-pressed="${s.pick === i}">${typeset(o)}</button>`).join("")}</div>
    <label class="field"><span>Why? One line is enough</span><textarea id="askReason" rows="2" maxlength="1000" data-draft="reason">${esc(s.draft || "")}</textarea></label>
    <div class="stack">${askBtn("ask-commit", "Commit to this", true, s.pick == null ? "disabled" : "")}<details class="small"><summary>Read the answer again</summary>${askParas(s.answer)}</details></div>`;
  if (s.stage === "now") return `${s.case ? askCaseResult(s) : ""}<h3>So: ${esc(s.question)}</h3><p class="muted">Say it in your own words, in a sentence or two. This is the part that makes it stick.</p>
    <textarea id="askThink" rows="3" maxlength="2000" aria-label="What you think now" data-draft="now" data-focus placeholder="Now I think…">${esc(s.draft || s.now || "")}</textarea>
    <div class="stack">${askBtn("ask-think", "Done", true)}<button class="link" data-act="ask-skip">Finish without writing</button></div>`;
  const r = s.reply, kinds = { fix:"Clear this up first", deeper:`Go deeper · ${DEPTHS[nextDepth(s, "deeper") - 1].name}`, challenge:"A harder case against it", across:"The same idea somewhere else" };
  const others = q.steps.filter(x => x.id !== s.id && x.stage !== "done");
  return `${s.now ? `<div class="ask-shift"><div><span class="eyebrow">You thought</span><p>${s.guess ? esc(s.guess) : "No idea."}</p></div><div><span class="eyebrow">Now you think</span><p>${esc(s.now)}</p></div></div>` : ""}
    ${r ? `<div class="stack" data-focus tabindex="-1"><p>${typeset(r.feedback)}</p>${r.changed ? `<p class="muted">${typeset(r.changed)}</p>` : ""}${r.doubt ? `<p class="small sample-tag">Don't count the case against yourself. ${typeset(r.doubt)}</p>` : ""}</div>` : ""}
    <p class="ask-key"><span class="eyebrow">The idea</span>${typeset(s.key)}</p>
    <div class="stack"><h3>Stop here, or follow it</h3>
    ${others.length ? `<button class="ask-next" data-act="ask-step" data-id="${esc(others[0].id)}"><span class="small muted">Carry on</span>${esc(others[0].question)}</button>` : ""}
    ${(r?.next || []).map((n, i) => `<button class="ask-next" data-act="ask-next" data-i="${i}"><span class="small muted">${kinds[n.kind]}</span>${esc(n.question)}</button>`).join("")}
    <form id="askOwnForm" class="ask-own"><input id="askOwn" type="text" maxlength="300" autocomplete="off" aria-label="Your own next question" placeholder="Or ask your own"><button class="btn" type="submit">Ask</button></form></div>
    <div class="row">${askBtn("ask-keep", q.keep ? "Kept. Stop reminding me" : "Keep this one", false, `aria-pressed="${!!q.keep}"`)}${askBtn("tab", "Done for now", false, 'data-tab="today"')}</div>
    <p class="small muted">${q.keep ? `PRISM will ask if you can still explain it${askDue(q)}.` : `Keep it, and in ${KEEP_DAYS} days PRISM asks whether you can still explain it. Otherwise it never adds to your reviews.`}</p>`;
}
const askDue = q => { const c = queue().find(x => x.questionId === q.id); return c?.dueAt ? ` on ${new Date(c.dueAt).toLocaleDateString(undefined, { day:"numeric", month:"long" })}` : ""; };
function askTrail(q, s) {
  const list = q.steps.filter(x => x.id !== s.id); if (!list.length) return "";
  return `<details class="item stack ask-trail"><summary><strong>How your thinking has moved</strong> · ${q.steps.length} steps</summary>${q.steps.map(x => `<div class="stack${x.id === s.id ? " here" : ""}"><button class="link" data-act="ask-step" data-id="${esc(x.id)}">${esc(x.question)}</button>${askDepth(x.depth)}${x.now ? `<p class="small"><span class="muted">${x.guess ? esc(x.guess) : "No idea."} →</span> ${esc(x.now)}</p>` : x.stage === "done" ? "" : `<p class="small muted">Not finished</p>`}</div>`).join("")}</details>`;
}
function askTrialLine(list) {
  const t = questionTrial(list); if (!t) return ""; const days = `${t.days} day${t.days === 1 ? "" : "s"}`, steps = `${t.steps} step${t.steps === 1 ? "" : "s"}`;
  return `<p class="small muted">${t.over ? `In your first two weeks you finished ${steps}, on ${days}.` : `Day ${t.day} of a two-week try. So far you've finished ${steps}, on ${days}.`}</p>`;
}
function askHome() {
  const list = questions();
  return `<div class="learning stack ask-card"><span class="eyebrow">A few minutes</span><h2>What are you curious about?</h2>${askForm(true)}${starterChips()}</div>
    ${list.length ? `<div class="stack"><h3>Your questions</h3><div class="list">${list.map(q => { const going = q.steps.some(s => s.stage !== "done"), n = q.steps.length; return `<div class="item spread"><div class="grow"><strong>${esc(q.title)}</strong><p class="small muted">${n} step${n === 1 ? "" : "s"} · ${going && n === 1 ? "just started" : esc(DEPTHS[deepest(q) - 1].name)}${q.keep ? " · kept" : ""}</p></div><div class="row">${askBtn("ask-open", going ? "Carry on" : "Open", false, `data-id="${esc(q.id)}"`)}<button class="link" data-act="ask-delete" data-id="${esc(q.id)}" aria-label="Delete ${esc(q.title)}">Delete</button></div></div>`; }).join("")}</div>${askTrialLine(list)}</div>` : ""}`;
}
function renderAsk() {
  const box = $("askView"), { q, s } = askNow();
  if (!q || !s) { askOpen = ""; box.innerHTML = askHome(); return; }
  const studied = q.steps.some(x => x.stage === "done");
  box.innerHTML = `<div class="spread"><button class="link" data-act="ask-home">All questions</button>${askDepth(s.depth)}</div>
    <article class="learning stack">${s.question === q.title ? "" : `<span class="small muted">${esc(q.title)}</span>`}<h2>${esc(s.question)}</h2>${s.stage === "done" ? "" : askSteps(s)}${askBody(q, s)}</article>${askTrail(q, s)}
    ${studied ? `<div class="item spread"><div class="grow"><strong>Want the whole subject?</strong><p class="small muted">Turn this into a course that starts from what you've already worked out.</p></div>${askBtn("ask-course", "Plan a course")}</div>` : ""}`;
  askStream(); if (s.stage === "learn" && !askWork) seeStart(askSee(q, s));
}

/* ---------- Buttons ---------- */
const askSet = fn => { const { q, s } = askNow(); if (q && s) changeStep(q.id, s.id, fn); };
Object.assign(actions, {
  "ask-start": el => startQuestion(el.dataset.v),
  "ask-more": () => { askShown++; const typed = $("askInput")?.value; S.tab === "today" ? renderToday() : renderAsk(); if (typed && $("askInput")) $("askInput").value = typed; },
  "ask-open": el => openQuestion(el.dataset.id), "ask-step": el => openQuestion(askOpen, el.dataset.id),
  "ask-home": () => { askOpen = askStep = ""; showTab("ask"); window.scrollTo(0, 0); },
  "ask-cancel": () => { askWork?.ctrl.abort(); },
  "ask-sure": el => { const v = +el.dataset.v; askSet(s => { s.sure = s.sure === v ? 0 : v; }); el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === askNow().s.sure))); },
  "ask-guess": () => { const t = $("askGuess").value.trim(); if (!t) return $("askGuess").focus(); askSet(s => { s.guess = s.draft = t; }); return askTeach(); },
  "ask-noidea": () => { askSet(s => { s.guess = s.draft = ""; s.sure = 0; }); return askTeach(); },
  "ask-try": () => { askSet(s => { s.stage = s.case ? "case" : "now"; s.draft = ""; }); renderAsk(); window.scrollTo(0, 0); },
  "ask-pick": el => { askSet(s => { s.pick = +el.dataset.i; }); $("askView").querySelectorAll(".ask-opt").forEach(b => b.setAttribute("aria-pressed", String(b === el))); $("askView").querySelector('[data-act="ask-commit"]').disabled = false; },
  "ask-commit": () => { const t = $("askReason").value.trim(); askSet(s => { if (s.pick == null) return; s.reason = t; s.draft = ""; s.stage = "now"; }); renderAsk(); window.scrollTo(0, 0); },
  "ask-think": () => { const t = $("askThink").value.trim(); if (!t) return $("askThink").focus(); askSet(s => { s.now = s.draft = t; }); return askReply(); },
  "ask-skip": () => { askSet(s => { s.stage = "done"; s.doneAt ||= Date.now(); }); keepCard(askOpen); renderAsk(); },
  "ask-next": el => { const n = askNow().s.reply?.next?.[+el.dataset.i]; if (n) addStep(n.question, n.kind, n.search); },
  "ask-keep": () => { const { q } = askNow(); changeQuestion(q.id, x => { x.keep = !x.keep; }); keepCard(q.id); toast(q.keep ? "It won't come up in review" : "Kept"); renderAsk(); },
  "ask-delete": async el => {
    const q = questions().find(x => x.id === el.dataset.id); if (!q || !await ask(`Delete “${q.title}” and everything you wrote in it? This can't be undone.`, "Delete")) return;
    if (q.keep) { changeQuestion(q.id, x => { x.keep = false; }); keepCard(q.id); }
    forget([q]); save(ASK_KEY, questions().filter(x => x.id !== q.id)); syncSoon(); renderAsk();
  },
  "ask-course": () => {
    const { q } = askNow(), done = q.steps.filter(s => s.stage === "done");
    topicDraft = q.title; subjectDraft = q.discipline || detectSubject(q.title) || S.discipline; courseScreen = "new"; showTab("guided"); window.scrollTo(0, 0);
    if ($("outlineText")) $("outlineText").value = `Start from what I already understand, and go further:\n${done.map(s => `- ${s.question} ${s.key}`).join("\n")}`.slice(0, 6000);
  }
});
document.addEventListener("submit", e => {
  if (e.target.id === "askForm") { e.preventDefault(); startQuestion($("askInput").value); }
  if (e.target.id === "askOwnForm") { e.preventDefault(); addStep($("askOwn").value, "own"); }
});
/* Half-written answers are kept on this device, without counting as an edit. */
$("askView").addEventListener("input", e => {
  if (!e.target.dataset.draft) return; const { q, s } = askNow(); if (!q || !s) return;
  save(ASK_KEY, questions().map(x => x.id === q.id ? { ...x, steps:x.steps.map(y => y.id === s.id ? { ...y, draft:e.target.value } : y) } : x));
});
