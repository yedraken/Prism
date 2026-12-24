/* ---------- Go deeper: the calls, and what is kept ----------
   Two calls make a problem: one writes it, and one solves it without seeing the solution, while you're already reading. After that, each
   answer takes one. A problem can come from a lesson, a whole course, a question you asked, an older lecture or a lecture series. */
const DEEP_KEY = "prism_deep", deeps = () => load(DEEP_KEY, []);
let deepOpen = "", deepWork = null;
const deepX = () => deeps().find(x => x.id === deepOpen) || null;
/* Always changes the latest saved copy, because a sync may have saved since the page was drawn. */
function changeDeep(id, fn) {
  const all = deeps(), x = all.find(y => y.id === id); if (!x) return null; fn(x); x.edited = Date.now(); x.rev = (x.rev || 0) + 1;
  if (!save(DEEP_KEY, trimDeep(all))) toast("Couldn't save your answer. Your storage may be full.", true); syncSoon(); return x;
}

/* ---------- Where a problem comes from ---------- */
const fromLesson = (c, u) => `L|${c.id}|${lessonKey(u)}`, fromLecture = l => `O|${l.discipline || S.discipline}|${norm(l.topic)}`;
/* Older lectures, with what they taught: ones you've studied, and ones saved for offline. */
async function olderTopics() {
  const out = new Map(), add = (discipline, topic, text) => { const key = `${discipline}|${norm(topic)}`; if (DISCIPLINES[discipline] && text && !out.has(key)) out.set(key, { key, topic, discipline, text }); };
  if (S.lecture) add(S.lecture.discipline || S.discipline, S.lecture.topic, lectureWords(S.lecture));
  await tidyBodies(); const kept = Object.fromEntries(await kv.all("material:"));
  load("prism_studied", []).forEach(x => add(x.discipline, x.topic, kept["material:" + x.key]?.text)); (await packs()).forEach(p => { if (p.lecture) add(p.discipline, p.topic, lectureWords(p.lecture)); });
  return out;
}
const lectureWords = l => [(l.coreIdeas || []).map(k => k.idea).join(" "), lectureText(l)].filter(Boolean).join("\n");
const lectureIdea = t => ({ id:"O|" + t.key, kind:"lecture", name:t.topic, goal:"", mode:["maths", "physsci"].includes(t.discipline) ? "formal" : t.discipline === "philosophy" ? "argument" : ["history", "literature"].includes(t.discipline) ? { history:"history", literature:"interpretation" }[t.discipline] : "mechanism", discipline:t.discipline, skills:[], text:t.text });
/* What to write a problem about, or null when it has gone. */
async function deepSource(from) {
  const [kind, id, ...rest] = from.split("|"), key = rest.join("|"), list = savedCourses().map(mapSkills), c = ["L", "C"].includes(kind) && list.find(x => x.id === id), written = u => u.body && !u.body.blocked && Array.isArray(u.body.sections) && u.skills?.length;
  if (kind === "L") { const u = c?.lessons.find(x => lessonKey(x) === key); return u && written(u) ? { title:u.name, discipline:c.discipline, level:c.level, ideas:[lessonIdea(c, u)] } : null; }
  if (kind === "C") { const read = c ? c.lessons.filter(u => written(u) && lessonRead(u)) : []; return read.length ? { title:c.title, discipline:c.discipline, level:c.level, ideas:read.slice(0, 10).map(u => lessonIdea(c, u)) } : null; }
  if (kind === "Q") { const q = questions().find(x => x.id === id), i = q && questionIdea(q); return i ? { title:q.title, discipline:q.discipline, ideas:[i] } : null; }
  const older = await olderTopics();
  if (kind === "O") { const t = older.get(`${id}|${key}`); return t ? { title:t.topic, discipline:t.discipline, level:courseLevel(t.discipline), ideas:[lectureIdea(t)] } : null; }
  const s = kind === "S" && seriesById(id), all = s ? s.lectures.map(x => older.get(`${s.discipline}|${norm(x.title)}`)).filter(Boolean) : [];
  return all.length ? { title:s.topic, discipline:s.discipline, level:courseLevel(s.discipline), ideas:all.slice(0, 10).map(lectureIdea) } : null;
}
/* The ideas in a problem, in the order it lists them. One whose lesson has gone keeps its name. */
async function deepIdeas(x) { const src = await deepSource(x.from), now = new Map((src?.ideas || []).map(i => [i.id, i])); return x.ideas.map((id, n) => now.get(id) || { id, name:x.names[n] || x.title, goal:"", skills:[], text:"" }); }

/* ---------- The calls ---------- */
/* Runs one call and shows that it's working. What you wrote is saved first, so nothing is lost if it fails or you cancel. */
async function deepCall(work, job) {
  if (deepWork) return; deepWork = { ctrl:new AbortController(), text:"", ...work }; renderDeep(); const me = deepWork;
  try { await job(me); } catch (e) { if (e.name !== "AbortError" && !e.quiet) toast(e.message, true); }
  finally { deepWork = null; if (S.tab === "deep") { renderDeep(); if (me.id && me.id === deepOpen) $("deepView").querySelector("[role=status]")?.scrollIntoView({ block:"start" }); } }
}
async function deepStart(from) {
  const open = deeps().find(x => x.from === from && !x.doneAt); if (open) return deepShow(open.id);
  if (deepWork) return showTab("deep"); const src = await deepSource(from); if (!src) return toast("There's nothing to go deeper on here yet. Read a lesson first.", true);
  if (from[0] === "L") { const [, cid, ...k] = from.split("|"), { u } = findUnit(cid, k.join("|")); if (u) markSeen(cid, k.join("|"), u.body.sections.map((_, i) => i)); }
  await reserveCalls(2, "This problem"); deepOpen = ""; showTab("deep"); window.scrollTo(0, 0);
  return deepCall({ making:true, title:src.title, label:"Writing a problem that needs this…" }, async work => {
    const mine = src.ideas.map(i => i.id), done = deepHistory(deeps(), mine), past = { rung:deepRung(done), shaky:(done[0]?.end.shaky || []).map(s => s.text), rule:done.find(x => x.rule)?.rule || "" }, before = [...deeps().filter(x => x.ideas.some(i => mine.includes(i))), ...cases().filter(x => x.ideas.some(i => mine.includes(i)))].map(x => x.where).filter(Boolean).slice(0, 12), opt = { strong:true, job:"workout", formal:src.ideas.some(i => i.mode === "formal"), fresh:true, signal:work.ctrl.signal, onText:t => { work.text = t; deepStream(); } };
    let p = readDeep(await ai(deepPrompt(src, before, "", past), opt), src.ideas); if (!p && !work.ctrl.signal.aborted) p = readDeep(await ai(deepPrompt(src, before, "The last attempt left something out, so fill in every part.", past), opt), src.ideas);
    if (work.ctrl.signal.aborted) throw aborted(); if (!p) throw new AIError("The problem came back incomplete. Try again.");
    const now = Date.now(), x = { id:uid(), at:now, edited:now, rev:1, from, title:src.title, discipline:src.discipline, ...p, rung:past.rung, tests:past.rule, turns:[{ id:uid(), kind:"try", at:now, ask:p.task, hint:p.hint, answer:p.worked }] };
    if (!save(DEEP_KEY, trimDeep([x, ...deeps()]))) throw new Error("Couldn't save the problem. Your storage may be full."); syncSoon(); deepOpen = x.id; deepSecond(x);
  });
}
/* Solves a problem without seeing its solution. It runs while you're reading, so it never keeps you waiting. */
async function secondLook(x, opt = {}) { return readSecond(await ai(secondPrompt(x), { strong:true, job:"check", fresh:true, background:true, ...opt }), x.final); }
async function deepSecond(x) {
  try { const second = await secondLook(x); if (!second) return; changeDeep(x.id, y => { y.second = second; }); if (S.tab === "deep" && deepOpen === x.id && !deepWork && (second.missing || second.differs)) { const t = $("deepAnswer"); if (t) deepDraft(t); renderDeep(); } } catch (e) { if (!e.quiet) noteError("the second look at a problem", e); }
}
function deepAnswer() {
  const x = deepX(), t = deepNow(x), said = answerText($("deepAnswer")); if (!t || deepWork) return; if (!said) return $("deepAnswer").focus();
  changeDeep(x.id, y => { const n = deepNow(y); n.said = n.draft = said; if (n.kind === "try") n.unsure = ($("deepUnsure")?.value || "").trim().slice(0, 300); }); if (t.kind === "rework") return deepEnd(x.id);
  return deepCall({ id:x.id, label:"Thinking about what you wrote…" }, async work => {
    const now = deepX(), r = readDeepReply(await ai(deepReplyPrompt(now, deepNow(now), await deepIdeas(now)), { strong:true, job:"check", fresh:true, signal:work.ctrl.signal })); if (work.ctrl.signal.aborted) throw aborted();
    if (!r) throw new AIError("The reply came back incomplete. What you wrote is saved, so try again."); changeDeep(x.id, y => { const n = deepNow(y); if (n?.id === t.id) deepMove(y, n, r, Date.now(), uid()); });
  });
}
/* The last call, on everything you wrote. Stopping early gives a shorter picture of the same kind. */
function deepEnd(id) {
  return deepCall({ id, label:"Putting together what you understand now…" }, async work => {
    const x = deeps().find(y => y.id === id), ideas = await deepIdeas(x), r = readDeepEnd(await ai(deepEndPrompt(x, ideas), { strong:true, job:"check", fresh:true, signal:work.ctrl.signal }), ideas, x); if (work.ctrl.signal.aborted) throw aborted();
    if (!r) throw new AIError("The summary came back incomplete. What you wrote is saved, so try again.");
    const y = changeDeep(id, z => { const t = deepNow(z); if (t?.said) t.doneAt = Date.now(); else z.turns = z.turns.filter(q => q !== t); z.end = r; z.doneAt = Date.now(); }); deepEvidence(y); reward(POINTS.deep, { deep:1 });
  });
}
/* Solid and shaky skills count towards the course, like any other use of them. An older lecture has no skills, so what's shaky goes to Review. */
function deepEvidence(x) {
  if (x.end.doubt || x.second?.missing) return; const helped = x.turns.some(t => t.shown), list = savedCourses().map(mapSkills); let hit = false;
  list.forEach(c => { const all = c.lessons.flatMap(u => u.skills || []), pick = v => all.filter(s => v.some(y => y.skills.includes(s.id))), good = pick(x.end.solid), bad = pick(x.end.shaky.filter(y => y.open)), won = good.filter(s => !bad.includes(s)); if (!won.length && !bad.length) return;
    if (won.length) traceSkill(won, helped ? "supported" : "transfer", true, `${x.where}: ${x.end.solid[0]?.text || ""}`, 5, "unclassified"); if (bad.length) traceSkill(bad, "transfer", false, `${x.where}: ${x.end.shaky[0]?.text || ""}`, 5, "unclassified"); c.edited = Date.now(); c.rev = (c.rev || 0) + 1; hit = true; });
  if (hit) saveCourses(list); if (!/^[OS]/.test(x.from)) return; const names = x.end.solid.flatMap(s => s.ideas).filter(i => !x.end.shaky.some(y => y.ideas.includes(i))).map(i => x.names[x.ideas.indexOf(i)]).filter(Boolean);
  [...new Set(names)].forEach(n => { unlockTransfer(n, "deeper"); creditPrereqs(n); implyPrereqs(n); });
  addCards(x.end.shaky.filter(s => s.fix).map(s => ({ kind:"card", topic:x.title, discipline:x.discipline, disciplineName:DISCIPLINES[x.discipline]?.name || "", scenario:`${x.title}: put this right, and say why. ${s.text}`, expertKey:s.fix })));
}
const deepDraft = el => { const x = deepX(); if (x) save(DEEP_KEY, deeps().map(y => y.id === x.id ? { ...y, turns:y.turns.map(t => t.doneAt ? t : { ...t, draft:answerText(el) || el.value, ...($("deepUnsure") ? { unsure:$("deepUnsure").value } : {}) }) } : y)); };
