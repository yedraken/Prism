/* ---------- Socratic Tutor: a short session of the drill ----------
   The full drill climbs five levels and can take half an hour. A Tutor session is three of its questions, weakest skills first,
   graded live on the device, and then you teach the idea back to a confused student. The teach-back is marked for free against
   the key points of the skills you were asked about, and anything you leave out goes to Review. Your level and progress belong to
   the drill, so the next session carries on where this one stopped, and you can always switch to the full drill. */
const TUTOR_GOAL = 3;
const tutorNew = () => ({ goal:TUTOR_GOAL, n:0, right:0, asked:[], at:Date.now(), teach:false, done:false });
async function tutorStart() {
  if (!S.lecture) { showTab("practice"); return toast("Open a lecture first. The Tutor asks about it.", true); }
  showTab("workbench"); setPane("workout");
  await socStart(false);
  const s = S.soc; if (!s) return;
  if (!s.session || s.session.done) s.session = tutorNew();
  socSave(); setView("socratic"); renderSocratic();
}
function tutorTick(s, t, counted, res) {
  const x = s.session; if (!x || x.teach || x.done || !counted) return;
  x.n++; if (res.pass) x.right++; if (t.skill && !x.asked.includes(t.skill)) x.asked.push(t.skill);
  if (x.n >= x.goal) x.teach = true;
}
/* Free marking: each skill you were asked about counts as covered when your explanation carries its key points. */
function tutorMark(s, l, reply) {
  const ids = s.session.asked.length ? s.session.asked : s.cart.skills.slice(0, 2).map(c => c.id);
  const per = ids.map(id => { const c = cartSkill(s, id), sk = s.skills.find(x => x.id === id); if (!c) return null;
    const r = socCheck(reply, c.anchors || [], l, { syn:c.syn, traps:c.traps, extra:`${c.model || ""}` });
    return { id, text:sk?.text || c.probe || "", pass:r.pass, hits:r.hits, notes:r.notes, model:c.model || "" }; }).filter(Boolean);
  return { per, pass:per.filter(p => p.pass).length >= Math.ceil(per.length / 2) };
}
function tutorTeach(reply) {
  const s = S.soc, l = S.lecture, x = s?.session; if (!x || !x.teach || x.done) return;
  if (socWords(reply) < 25) return toast("Explain it in at least 3 or 4 sentences, as you would to a friend.", true);
  const m = tutorMark(s, l, reply);
  x.result = { ...m, reply:reply.slice(0, 1500) }; x.done = true;
  const missed = m.per.filter(p => !p.pass && p.model);
  if (missed.length) addCards(missed.map(p => ({ kind:"card", topic:s.topic, disciplineName:DISCIPLINES[s.discipline].name, lectureTitle:l.title || l.topic, packKey:studiedKey(l), scenario:`${l.topic}: explain to a confused student why ${p.text.replace(/\.$/, "").replace(/^./, c => c.toLowerCase())}.`, expertKey:p.model })));
  logMeta([{ conf:s.conf || 75, score:m.pass ? 100 : 50 }], s.topic, DISCIPLINES[s.discipline].name);
  socSave(); renderSocratic();
}
function tutorHtml(s, l) {
  const x = s.session;
  if (x.done) {
    const r = x.result || { per:[] }, missed = r.per.filter(p => !p.pass);
    return `<div class="item stack"><div class="spread"><h3>Tutor session done</h3><span class="chip ${r.pass ? "good" : "warn"}">${r.pass ? "Taught it" : "Nearly there"}</span></div>
      <p>${x.right} of ${x.n} questions right. ${r.per.length ? `Your explanation covered ${r.per.filter(p => p.pass).length} of the ${r.per.length} ideas you were asked about.` : ""}</p>
      ${r.per.map(p => `<div class="scn-box small"><b>${p.pass ? "✓" : "○"} ${esc(p.text)}</b>${p.pass ? (p.hits.length ? ` <span class="muted">You used ${p.hits.slice(0, 3).map(h => `“${esc(h)}”`).join(", ")}.</span>` : "") : `<p class="small">A strong explanation: ${esc(p.model)}</p>`}</div>`).join("")}
      ${missed.length ? `<p class="small muted">${missed.length === 1 ? "The idea you left out is" : "The ideas you left out are"} in Review now.</p>` : ""}
      <p class="small muted">You're at Level ${s.level} of the drill: ${esc(SOC_LEVELS[s.level - 1] || "")}. The next session carries on from here.</p>
      <div class="row"><button class="btn primary" data-act="tutor-again">Another short session</button><button class="btn" data-act="tutor-full">Carry on with the full drill</button><button class="btn" data-act="tab" data-tab="practice">Back to Practice</button></div></div>`;
  }
  return `<div class="item stack"><strong>Now teach it back</strong>
    <div class="scn-box">“I missed the lecture on ${esc(l.topic)}. ${s.seed?.mistake ? esc(s.seed.mistake) + " " : ""}Can you explain how it works?”</div>
    <p class="small muted">Explain the ideas you just worked on, in your own words, as if to a friend. It's marked on your device against their key points, with no AI call.</p>
    <textarea id="tutorTeach" rows="6" aria-label="Your explanation"></textarea>
    <div class="row"><button class="btn primary" data-act="tutor-teach">Check my explanation</button></div></div>`;
}
const tutorBar = x => `<div class="tutor-bar small"><b>💬 Tutor session</b> · ${x.teach ? "last step: teach it back" : `question ${Math.min(x.n + 1, x.goal)} of ${x.goal}, then teach it back`}<button class="link" data-act="tutor-full">Full drill instead</button></div>`;
/* The drill draws itself; a session adds its bar on top, and its teach-back and summary in place of the next question. */
function renderSocratic() {
  const box = $("socraticView"), s = S.soc, l = S.lecture, x = s?.session;
  if (box && x && l && s.lectureId === l.id && s.stage === "drill" && (x.teach || x.done)) { box.innerHTML = (x.done ? "" : tutorBar(x)) + tutorHtml(s, l); return; }
  drawSocratic();
  if (box && S.soc?.session && !S.soc.session.done && S.soc.lectureId === l?.id && S.soc.stage !== "done") box.insertAdjacentHTML("afterbegin", tutorBar(S.soc.session));
}
