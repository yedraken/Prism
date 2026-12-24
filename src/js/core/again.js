/* ---------- Using it again: ideas come back as new situations ----------
   Days or weeks after you use an idea, a new situation arrives that needs it, without saying which idea that is.
   When each idea is due is worked out from what you've done, so there's no separate schedule to get out of step between devices. */
const AGAIN_DAYS = [3, 10, 30, 90, 180], AGAIN_MISS = 2, AGAIN_ASK = 7, DAY_MS = 864e5;
const againText = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
/* A lesson written ahead of time hasn't been read yet, so it can't come back. */
const lessonRead = u => !!(u.done || u.phase || u.uses?.length || Object.keys(u.responses || {}).length || (u.seen?.length || 0) >= (u.body?.sections?.length || 1));
function lessonIdea(c, u) {
  const b = u.body, used = (u.uses || []).filter(x => x.reply?.sound).map(x => ({ at:+x.edited || +x.at || 0, ok:true }));
  if (u.completedAt) used.push({ at:+u.completedAt, ok:true });
  return { id:`L|${c.id}|${lessonKey(u)}`, kind:"lesson", from:c.id, course:c.title, discipline:c.discipline, name:u.name, goal:u.goal || "", mode:u.mode, skills:u.skills.map(s => ({ id:s.id, name:s.name })), text:[b.overview, ...b.sections.map(s => s.text)].filter(Boolean).join("\n").slice(0, 2600), used, read:+u.edited || +c.edited || 0 };
}
function questionIdea(q) {
  const done = (q.steps || []).filter(s => s.stage === "done"); if (!done.length) return null;
  return { id:`Q|${q.id}`, kind:"question", from:q.id, course:"", discipline:q.discipline || "", name:q.title, goal:done.at(-1).key || "", mode:"application", skills:[], text:done.map(s => `${s.question}\n${s.answer}`).join("\n").slice(0, 2600), used:[], read:Math.max(...done.map(s => +s.doneAt || +s.edited || 0)), wait:AGAIN_ASK };
}
/* Everything that can come back: lessons you've read, used or practised, and questions you kept. deeps is what you've gone deeper on,
   which says better than anything whether an idea is secure. */
function againIdeas(courses, questions, deeps = []) {
  const out = [];
  (courses || []).forEach(c => (c.lessons || []).forEach(u => { if (u.body && !u.body.blocked && u.skills?.length && Array.isArray(u.body.sections) && lessonRead(u)) out.push(lessonIdea(c, u)); }));
  (questions || []).filter(q => q.keep).forEach(q => { const i = questionIdea(q); if (i) out.push(i); });
  return out.map(i => ({ ...i, used:[...i.used, ...deepUsed(deeps, i.id)], shaky:deepShaky(deeps, i.id) }));
}
/* n is how many times running it has gone well, on different days. Help or a miss brings it back sooner. */
function againState(idea, cases) {
  const past = [...idea.used, ...(cases || []).filter(x => x.doneAt && (x.ideas || []).includes(idea.id)).map(x => ({ at:x.doneAt, ok:againWon(x, idea.id), help:!!x.hint || (x.tries || 0) > 1 }))].sort((a, b) => a.at - b.at);
  let n = 0, last = 0, day = "";
  past.forEach(x => { const d = Math.floor(x.at / DAY_MS); if (!x.ok) n = 0; else if (!x.help && d !== day) n++; else n = Math.max(1, n); day = d; last = x.at; });
  const wait = !past.length ? idea.wait || 1 : past.at(-1).ok ? AGAIN_DAYS[Math.min(n, AGAIN_DAYS.length) - 1] : AGAIN_MISS;
  return { n, last, due:(last || idea.read) + wait * DAY_MS, wait, fresh:!past.length };
}
const againWon = (x, id) => !!x.reply?.sound && (!x.reply.used?.length || x.reply.used.includes(id));
/* A case waiting for you, if there is one, or else the idea most overdue and up to four from elsewhere that might join it. */
function againPick(ideas, cases, now = Date.now()) {
  const known = new Map(ideas.map(i => [i.id, i])), open = (cases || []).filter(x => !x.doneAt && (x.ideas || []).length && x.ideas.every(id => known.has(id)) && now - x.at < 30 * DAY_MS).sort((a, b) => (b.tries || 0) - (a.tries || 0) || a.at - b.at)[0];
  if (open) return { open };
  const lastFrom = known.get([...(cases || [])].sort((a, b) => b.at - a.at)[0]?.ideas?.[0])?.from, all = ideas.map(i => ({ ...i, st:againState(i, cases) }));
  const due = all.filter(i => i.st.due <= now).map(i => ({ i, w:(i.st.fresh ? Math.min(.2, (now - i.st.due) / DAY_MS / i.st.wait) : 1 + (now - i.st.due) / DAY_MS / i.st.wait) - (i.from === lastFrom ? .75 : 0) })).sort((a, b) => b.w - a.w);
  if (!due.length) return null; const idea = due[0].i, recent = [...(cases || [])].sort((a, b) => b.at - a.at).slice(0, 2);
  // Two ideas together, once this one has gone well twice, or if the last two situations each needed only one.
  const ready = idea.st.n >= 2 || idea.st.n >= 1 && recent.length === 2 && recent.every(x => x.ideas.length < 2);
  const partners = ready ? all.filter(i => i.from !== idea.from && i.st.n >= 1).sort((a, b) => a.st.due - b.st.due).slice(0, 4) : [];
  return { idea, partners };
}
const againNext = (ideas, cases) => Math.min(Infinity, ...ideas.map(i => againState(i, cases).due));
/* True if the wording gives away which idea it wants. */
function givesAway(text, name) { const want = seeTerms(name), have = new Set(seeWords(text).map(stem2)); return want.length > 0 && want.every(w => have.has(w)); }
function readAgain(raw, ideas) {
  const x = { where:againText(raw?.where, 90), material:againText(raw?.material, 2400), task:againText(raw?.task, 600), worked:againText(raw?.worked, 1800), final:againText(raw?.final, 160) };
  if (!x.where || !x.material || !x.task || !x.worked) return null;
  const needs = [...new Set((Array.isArray(raw.needs) ? raw.needs : []).filter(n => Number.isInteger(n) && ideas[n - 1]))]; if (!needs.includes(1)) needs.unshift(1);
  const list = needs.slice(0, 2).map(n => ideas[n - 1]);
  const skills = [...new Set((Array.isArray(raw.skills) ? raw.skills : []).map(s => { const m = /^(\d+)\.(\d+)$/.exec(String(s)); return m && needs.includes(+m[1]) ? ideas[m[1] - 1]?.skills[m[2] - 1]?.id : ""; }).filter(Boolean))];
  return { ...x, ideas:list.map(i => i.id), names:list.map(i => i.name), skills, leak:list.some(i => givesAway(x.where + " " + x.task, i.name)) };
}
function readAgainReply(raw, x) {
  const feedback = againText(raw?.feedback, 1600); if (!feedback || typeof raw.sound !== "boolean") return null;
  const used = (Array.isArray(raw.used) ? raw.used : []).filter(n => Number.isInteger(n) && x.ideas[n - 1]).map(n => x.ideas[n - 1]);
  return { sound:raw.sound, used, feedback, redo:raw.sound ? "" : againText(raw.redo, 500), shows:againText(raw.shows, 700), doubt:againText(raw.doubt, 500) };
}
const againRank = x => x?.doneAt ? 3 : x?.reply ? 2 : x?.answer ? 1 : 0;
function mergeCase(a, b) { return againRank(a) > againRank(b) || (againRank(a) === againRank(b) && (+a.edited || 0) > (+b.edited || 0)) ? a : b; }
/* Older finished cases keep what they show about your progress, and lose the long text. */
function trimCases(list, keep = 40) {
  const all = [...list].sort((a, b) => b.at - a.at).slice(0, 400); let n = 0;
  return all.map(x => !x.doneAt || ++n <= keep ? x : { id:x.id, at:x.at, edited:x.edited, rev:x.rev, doneAt:x.doneAt, where:x.where, ideas:x.ideas, names:x.names, tries:x.tries, hint:x.hint, reply:x.reply && { sound:x.reply.sound, used:x.reply.used } });
}
