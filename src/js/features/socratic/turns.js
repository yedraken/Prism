/* ---------- Turns ---------- */
const cartSkill = (s, id) => s.cart?.skills.find(c => c.id === id);
function socNext(s) {
  if (s.pending) { const p = s.pending; s.pending = null; return p; }
  if (s.turns >= SOC_MAX_TURNS && s.level < 5) return null;
  if (s.level === 2 || s.level === 3) {
    const kind = s.level === 2 ? "probe" : "unprompted", doneIds = s.done[kind] || [];
    const pool = s.cart.skills.filter(c => !doneIds.includes(c.id)), list = (pool.length ? pool : s.cart.skills).map(c => [c, s.skills.find(x => x.id === c.id) || { diag:null, asked:0 }]);
    list.sort((a, b) => weakRank(a[1]) - weakRank(b[1]) || a[1].asked - b[1].asked);
    const [c] = list.find(([x]) => x.id !== s.lastSkill) || list[0];
    // At Level 3 the first question on each skill changes one premise and asks what follows, so you run the mechanism instead of recalling it.
    // If that goes wrong, the skill comes back as a new unprompted case rather than the same question again.
    if (kind === "unprompted" && c.breakQ && !(s.broke ||= []).includes(c.id)) { s.broke.push(c.id); return { kind:"break", skill:c.id, q:c.breakQ }; }
    return { kind, skill:c.id, q:kind === "probe" ? c.probe : c.unprompted };
  }
  if (s.level === 4) {
    const i = s.devils.findIndex((d, j) => !s.devilsPassed.includes(j) && d.tries < 2 && j !== s.lastDevil);
    const j = i >= 0 ? i : s.devils.findIndex((d, k) => !s.devilsPassed.includes(k) && d.tries < 2);
    return j >= 0 ? { kind:"devil", devil:j, q:s.devils[j].q } : null;
  }
  return s.level === 5 ? { kind:"teach" } : null;
}
function socLevelUp(s) {
  if (s.checks < socNeed(s)) return "";
  s.level++; s.checks = 0;
  if (s.level === 4) { socReward(s, 4); unlockTransfer(s.topic, "drill"); if (!s.devils.length) { s.level = 5; return ` Level 4 is skipped because this topic has no recorded disagreement or misapplication to work on. Level 5: ${SOC_LEVELS[4]}.`; } }
  return ` Level ${s.level}: ${SOC_LEVELS[s.level - 1]}.`;
}
/* Reaching Level 4 or 5 credits the topic's prerequisites and clears the mistakes the drill shows you've fixed. */
function socReward(s, lvl) {
  if ((s.credited || []).includes(lvl)) return; (s.credited ||= []).push(lvl);
  creditPrereqs(s.topic); implyPrereqs(s.topic);
  const passed = s.skills.filter(sk => sk.pass > 0), name = DISCIPLINES[s.discipline].name, all = mistakes(); let n = 0;
  all.forEach(m => { if (m.fixed || m.discipline !== name) return;
    const mine = norm(m.topic || "") === norm(s.topic) || conceptMatch(m.concept, s.topic);
    // The topic's own words are in everything, so they don't count toward a match.
    const own = new Set(stemsOf([s.topic])), want = stemsOf([m.concept]).filter(v => !own.has(v));
    const shown = want.length >= 1 && passed.some(sk => { const w = new Set(stemsOf([sk.text, ...sk.terms])); return want.filter(v => w.has(v)).length >= Math.min(2, want.length); });
    if ((lvl === 5 && s.seed?.id === m.id) || (mine && shown)) { m.fixed = true; n++; } });
  if (n) save("prism_misconceptions", all);
}
function socAnswer(text, conf, pick = null) {
  const s = S.soc, t = s.turn, l = S.lecture, reply = String(text || "").trim(), c = cartSkill(s, t.skill), sk = s.skills.find(x => x.id === t.skill);
  s.turns++; if (sk) sk.asked++; s.lastSkill = t.skill; const stuck = /^I'm stuck\.?$/.test(reply);
  const extra = c ? `${t.q} ${c.model} ${c.breakModel} ${c.narrow2Answer}` : "", chk = c?.checks?.[t.kind], commit = !chk && c?.commits?.[t.kind];
  // Verdict first, then the mechanism: a wrong call is a clear fail, checked for free; a right call has its reason checked.
  const res = commit && pick !== null && pick !== commit.answer ? { pass:false, score:0, hits:[], notes:[`Your call was “${commit.options[pick] ?? "none"}”. The right call is “${commit.options[commit.answer]}”.`], wordsOnly:false }
    : chk && socWords(reply) >= 1 ? socExact(reply, chk) : t.kind === "devil" ? socCheckDevil(reply, s.devils[t.devil], s, l) : t.kind === "why" ? socCheckWhy(reply, c, l) : t.kind === "narrow2" ? socCheckNarrow2(reply, c, l)
    : t.kind === "break" ? socCheck(reply, c.breakAnchors, l, { strict:true, need:Math.max(1, Math.ceil(c.breakAnchors.length / 2)), syn:c.syn, traps:c.traps, extra })
    : t.kind === "narrow1" ? socCheck(reply, c.anchors, l, { need:1, min:3, syn:c.syn, traps:c.traps, extra }) : socCheck(reply, c.anchors, l, { strict:t.kind === "unprompted", syn:c.syn, traps:c.traps, extra });
  if (stuck) res.notes = []; // Tapping "I'm stuck" isn't a short answer to correct.
  s.history.push({ level:s.level, kind:t.kind, skill:t.skill || "", q:String(t.q).slice(0, 400), a:reply.slice(0, 600), conf, pass:res.pass, notes:res.notes, at:Date.now(), ...(commit && pick !== null ? { call:commit.options[pick] } : {}) });
  logMeta([{ conf, score:res.score }], s.topic, DISCIPLINES[s.discipline].name);
  if (t.kind === "why" || t.kind === "devil") s.audit.push({ id:`A${s.audit.length + 1}`, kind:t.kind, devil:t.devil, q:String(t.q).slice(0, 500), a:reply.slice(0, 1500) });
  let msg = "", reveal = "";
  const counts = ["probe", "unprompted", "break", "why", "devil"].includes(t.kind);
  if (res.pass) {
    if (sk) sk.pass++;
    if (t.kind === "probe" || t.kind === "unprompted" || t.kind === "break") (s.done[t.kind === "break" ? "unprompted" : t.kind] ||= []).push(t.skill);
    if (t.kind === "devil") { s.devilsPassed.push(t.devil); s.lastDevil = t.devil; }
    if (t.kind === "narrow1" || t.kind === "narrow2") { s.pending = { ...t.from, retry:true }; msg = "That's the step. Now try the first question again."; }
    // 2.0: a right answer counts whatever confidence you report. Penalising "Guessing" taught people to always tap "Fairly sure",
    // which made the rating useless. A guess that was right gets the strong answer to read, so the reason sticks, and no extra homework.
    else if (counts) {
      s.checks++;
      if (conf === 50 && c?.model && t.kind !== "devil") reveal = t.kind === "break" ? c.breakModel || c.model : c.model;
      msg = `${conf === 50 ? "Right, and it counts. You said you were guessing, so read why it holds below." : res.hits.length ? `Good. You used ${res.hits.slice(0, 3).map(h => `“${h}”`).join(", ")}.` : "Good."}${socLevelUp(s)}`;
    }
  } else {
    if (sk) sk.fails++;
    if ((t.kind === "probe" || t.kind === "unprompted") && !t.retry && c?.narrow1) { s.pending = { kind:"narrow1", skill:t.skill, q:c.narrow1, from:{ kind:t.kind, skill:t.skill, q:t.q } }; msg = "Not yet. Let's take a smaller step."; }
    else if (t.kind === "narrow1" && c?.narrow2) { s.pending = { kind:"narrow2", skill:t.skill, q:c.narrow2, from:t.from }; msg = "Smaller still."; }
    else if (t.kind === "devil") {
      const dv = s.devils[t.devil]; dv.tries++; s.lastDevil = t.devil;
      const why = res.notes.length ? "" : dv.misuse ? " Say exactly what the person missed, and why it breaks the idea in this case." : " Engage with the challenge itself: its evidence, method, definitions or reading, and say why your explanation survives it.";
      msg = dv.tries < 2 ? `That doesn't answer the challenge yet.${why} You'll get another go at it.` : `That one didn't hold up.${dv.misuse && dv.model ? "" : why}`;
      if (dv.tries >= 2 && dv.misuse && dv.model) reveal = dv.model;
    }
    else if (t.kind === "why") msg = "That isn't a reason yet, so the answer doesn't count. Keep going.";
    else if (t.kind === "break" && c) { reveal = c.breakModel || c.model; msg = "Here's how the mechanism plays out. Compare it with yours."; }
    else if (c) { const pre = S.lecture && sk ? prereqBehind(S.lecture, sk.section + 1) : null; if (pre) s.prereqHint = pre.title; reveal = c.model; msg = `Here's a strong answer. Compare it with yours.${pre ? ` This may trace back to ${pre.title}, which the lecture builds on.` : ""}`; recordMistakes([{ concept:(sk?.text || s.topic).slice(0, 90), mistake:`Couldn't answer: ${String(t.from?.q || t.q).slice(0, 140)}` }], s.topic, s.discipline); }
  }
  // Ambiguity escalation: a real answer you were fairly sure or certain of, with nothing wrong found but the expected words missing,
  // may just be phrased differently. You can ask one small AI check, up to 3 a drill. Exact checks and clear fails never qualify.
  const appeal = !res.pass && res.wordsOnly && conf !== 50 && socWords(reply) >= 12 && ["probe", "unprompted", "break"].includes(t.kind) && (s.appeals || 0) < SOC_APPEALS;
  s.appeal = appeal ? { h:s.history.length - 1, kind:t.kind, skill:t.skill, q:String(t.q), a:reply.slice(0, 1500), conf } : null;
  s.last = { pass:res.pass, msg, notes:res.notes, reveal, q:t.q, a:reply, appeal, prereq:!res.pass && reveal ? s.prereqHint || "" : "" }; s.prereqHint = "";
  tutorTick(s, t, counts, res); // A short Tutor session counts its questions, then asks you to teach it back.
  s.turn = socNext(s);
  if (!s.turn) socFinish(s); else if (s.turn.kind === "teach") socEnterTeach(s);
  socSave(); return s.last;
}
/* One small AI check of an answer the free check was unsure about. If it holds up, the turn counts after all, and the words
   that carried each idea are saved as synonyms on this question, so the same phrasing passes for free next time. */
async function socAppeal() {
  const s = S.soc, ap = s?.appeal, l = S.lecture; if (!ap || (s.appeals || 0) >= SOC_APPEALS) return;
  const c = cartSkill(s, ap.skill); if (!c) return;
  const anchors = ap.kind === "break" ? c.breakAnchors : c.anchors, model = ap.kind === "break" ? c.breakModel || c.model : c.model;
  await reserveCalls(1, "This check");
  s.appeals = (s.appeals || 0) + 1; s.appeal = null; socSave();
  const r = await ai(appealPrompt({ s, l, ap, model, anchors }), { job:"judge", fresh:true });
  const h = s.history[ap.h], sk = s.skills.find(x => x.id === ap.skill);
  if (String(r?.verdict || "").toLowerCase().trim() !== "pass") { if (h) h.appealed = "rejected"; s.last = { ...s.last, appeal:false, msg:`The check agrees it isn't there yet. ${String(r?.why || "")}`.trim() }; socSave(); return s.last; }
  // Saved only when the words really are in the answer, so the model can't add a synonym the student never wrote.
  (Array.isArray(r.phrases) ? r.phrases : []).forEach(p => { const a = anchors.find(x => norm(x) === norm(p?.idea)), w = String(p?.words || "").trim(); if (!a || !w || socWords(w) > 6 || !norm(ap.a).includes(norm(w)) || ap.kind === "break") return; const list = c.syn[a] ||= []; if (!list.some(v => norm(v) === norm(w))) list.push(w); });
  if (h) { h.pass = true; h.appealed = "upheld"; }
  if (sk) { sk.pass++; sk.fails = Math.max(0, sk.fails - 1); }
  (s.done[ap.kind === "break" ? "unprompted" : ap.kind] ||= []).push(ap.skill); s.pending = null;
  let msg = "The check agrees: your phrasing works, so this answer counts. Your wording is saved, so it passes for free next time.";
  s.checks++; msg += socLevelUp(s);
  s.last = { pass:true, msg, notes:[String(r.why || "")].filter(Boolean), reveal:"", q:ap.q, a:ap.a, appeal:false };
  s.turn = socNext(s); if (!s.turn) socFinish(s); else if (s.turn.kind === "teach") socEnterTeach(s);
  socSave(); return s.last;
}
/* Level 5: a confused student applies the topic to a new problem and botches one line. Finding the line is checked here for free;
   your fix goes to the audit. */
function socTapStep(s, j) {
  const f = s.cart.flawed, t = s.fixTap ||= { tries:0, found:null, picks:[] }; if (t.found !== null) return t;
  if (j === f.wrong) t.found = true; else { t.tries++; t.picks.push(j); if (t.tries >= 2) t.found = false; }
  socSave(); return t;
}
function socEnterTeach(s) {
  s.stage = "teach";
  if (!s.seed) { const m = noviceSeed(S.lecture, s.discipline); s.seed = m; }
}
function socFinish(s) {
  s.stage = "done"; s.turn = null;
  if (s.calLogged || !s.history.length) return; s.calLogged = true;
  const conf = Math.round(s.history.reduce((a, h) => a + (h.conf || 75), 0) / s.history.length), score = Math.round(100 * s.history.filter(h => h.pass).length / s.history.length), log = load("prism_calibration", []);
  log.unshift({ at:Date.now(), topics:[s.topic], topic:`Socratic: ${s.topic}`, discipline:DISCIPLINES[s.discipline].name, confidence:conf, score, delta:conf - score, date:new Date().toLocaleDateString() });
  save("prism_calibration", log.slice(0, 200));
}
