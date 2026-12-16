/* The third stage of a lecture: lecture, workout, exam. */
function renderLectureExam(box) {
  const l = S.lecture;
  if (!l) { box.innerHTML = `<div class="empty">Build a lecture first, and its exam appears here.</div>`; return; }
  const k = l.discipline || S.discipline, st = {modes:examModes({topic:l.topic,discipline:k,mode:l.topicMode==="formal_procedural"?"formal":null})}, len = S.exLecLen || 15, past = load("prism_exams", []).filter(x => x.lectureId === l.id || (x.topics?.length === 1 && norm(x.topics[0]) === norm(l.topic)));
  box.innerHTML = `<div class="stack"><div><h2>Exam on ${esc(l.topic)}</h2><p class="muted">Harder than the workout. New scenarios, no hints, and marked the way ${esc(DISCIPLINES[k].name)} is marked.</p></div>
    <div class="list">${st.modes.map(m => `<div class="item"><strong>${MARK_MODES[m].chip}</strong><p class="small muted">${MARK_MODES[m].note}</p></div>`).join("")}</div>
    <div class="field"><span>Length</span><div class="seg" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[15, 30, 45].map(m => `<button data-act="ex-len" data-m="${m}" aria-pressed="${len === m}">${m} min · ${EXAM_LENGTHS[m].marks} marks</button>`).join("")}</div></div>
    <button class="btn primary big" data-act="ex-lecture">Set my exam</button>
    ${past.length ? `<div class="stack"><h3>Your earlier papers</h3>${past.slice(0, 5).map(x => `<div class="item"><div class="spread"><strong>${esc(x.title)}</strong><span class="row"><span class="chip ${x.percent >= 60 ? "good" : x.percent >= 40 ? "warn" : "bad"}">${x.percent}% · ${esc(x.grade)}</span><button class="link" data-act="ex-past" data-id="${esc(x.id)}">Review</button></span></div></div>`).join("")}</div>` : ""}</div>`;
}
async function renderExam() {
  const box = examBox(), e = S.exam, study = S.tab === "workbench"; S.pool = await examPool(); clearInterval(S.exTick);
  (study ? $("examView") : $("challengeView")).innerHTML = ""; // The two screens share ids, so only one can hold a paper.
  if (study && !e) return renderLectureExam(box);
  if (study && e.lectureId !== S.lecture?.id) { box.innerHTML = `<div class="empty">You've got a paper in progress on ${esc(e.title)}. <button class="link" data-act="go-tab" data-v="exam">Open it</button></div>`; return; }
  if (e?.result) return renderExamResult(e);
  if (e) return renderExamPaper(e);
  const pool = S.pool, sel = pool.filter(t => S.exSel.includes(t.key)), blocked = t => !S.ai.interleave && sel.some(x => !areRelated(x.discipline, t.discipline));
  const groups = [...new Set(pool.map(t => t.discipline))].sort((a, b) => sel.some(t => t.discipline === b) - sel.some(t => t.discipline === a) || blocked({ discipline:a }) - blocked({ discipline:b }));
  const past = load("prism_exams", []);
  box.innerHTML = `<div class="view-head" style="margin:0"><div><h2>Exam</h2><p class="muted">Choose related topics you've studied, and PRISM sets a university-style paper to test how well you understand them together.</p></div></div>
    ${pool.length ? `<div class="stack exam-topics">${groups.map(g => `<div class="stack" style="gap:4px"><h3>${esc(DISCIPLINES[g].name)}</h3>${pool.filter(t => t.discipline === g).map(t => `<label class="ex-topic ${blocked(t) && !S.exSel.includes(t.key) ? "off" : ""}"><input type="checkbox" data-ex-topic="${esc(t.key)}" ${S.exSel.includes(t.key) ? "checked" : ""} ${blocked(t) && !S.exSel.includes(t.key) ? "disabled" : ""}><span>${esc(t.topic)}</span></label>`).join("")}</div>`).join("")}</div>
      <p class="small muted">${S.ai.interleave ? "Interleaving is on, so any disciplines can be combined." : "Greyed-out topics aren't related to your selection. Turn on Interleaving in Settings under Sources to combine them."}</p>
      <div class="field"><span>Length</span><div class="seg" id="exLen" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[30, 45, 90].map(m => `<button data-act="ex-len" data-m="${m}" aria-pressed="${S.exLen === m}">${m} min · ${EXAM_LENGTHS[m].marks} marks</button>`).join("")}</div></div>
      <button class="btn primary big" id="exCreate" data-act="ex-create" ${sel.length ? "" : "disabled"}>${sel.length ? `Create exam on ${sel.length} topic${sel.length > 1 ? "s" : ""}` : "Choose at least one topic"}</button>`
    : `<div class="empty">Build a lecture and its topic appears here, ready to examine.</div>`}
    ${past.length ? `<div class="stack"><h3>Past exams</h3>${past.slice(0, 10).map((x, i) => `<div class="item"><div class="spread"><strong>${esc(x.title)}</strong><span class="row"><span class="chip ${x.percent >= 60 ? "good" : x.percent >= 40 ? "warn" : "bad"}">${x.percent}% · ${esc(x.grade)}</span><button class="link" data-act="ex-past" data-id="${esc(x.id)}">Review</button></span></div><p class="small muted">${esc(new Date(x.date).toLocaleDateString())}, ${esc(x.topics.join(", "))}</p></div>`).join("")}</div>` : ""}`;
}
function examClock() {
  const e = S.exam, el = $("exClock"); if (!e?.startedAt || !el) return;
  const left = Math.round(e.startedAt + e.minutes * 60000 - Date.now()), abs = Math.abs(left), m = Math.floor(abs / 60000), sec = Math.floor(abs / 1000) % 60;
  el.textContent = `${left < 0 ? "+" : ""}${m}:${String(sec).padStart(2, "0")}`; el.classList.toggle("over", left < 0);
  if (left < 0 && !e.timeUp) { e.timeUp = true; saveExam(); toast("Time's up. You can keep writing, but a real exam would end here."); }
}
function renderExamPaper(e) {
  const total = e.questions.reduce((a, q) => a + q.marks, 0);
  examBox().innerHTML = `<div class="ex-bar"><div><strong>${esc(e.title)}</strong><p class="small muted">${e.minutes} minutes, ${total} marks</p></div>${e.startedAt ? `<span class="ex-clock" id="exClock"></span>` : `<button class="btn" data-act="ex-start">Start the timer</button>`}</div>${e.startedAt ? "" : `<button class="link" data-act="graph-warm">Warm up first: rebuild the links between these topics (free)</button>`}
    <div class="panel">
      ${e.instructions ? `<p class="small muted">${esc(e.instructions)}</p>` : ""}
      ${e.questions.map((q, i) => `<div class="stack ex-q"><div class="spread"><h3>${esc(q.number || `Part ${i + 1}`)}</h3><span class="row"><span class="chip cool">${MARK_MODES[modeOf(q)].chip}</span><span class="chip">${q.marks} mark${q.marks === 1 ? "" : "s"}</span></span></div>
        <p class="ex-text">${esc(q.text)}</p><p class="small muted">${MARK_MODES[modeOf(q)].note}</p>${confChips("ex", i, e.confs?.[i])}
        <textarea id="ex-a-${i}" data-ex="${i}" rows="${q.marks >= 15 ? 12 : 6}" aria-label="Your answer to ${esc(q.number || i + 1)}">${esc(e.answers[i] || "")}</textarea>
        <p class="small muted" id="exw-${i}">${wordCount(e.answers[i] || "")}</p></div>`).join("")}
      <div class="conf"><label class="small" for="exConf"><b>What percentage do you expect to get?</b></label><output id="exConfOut">${e.conf ?? 60}%</output><input id="exConf" type="range" min="0" max="100" step="5" value="${e.conf ?? 60}"></div>
      <button class="btn primary big" id="exSubmit" data-act="ex-submit">Submit for marking</button>
      <button class="link" data-act="ex-abandon">Abandon this exam</button>
    </div>`;
  if (e.startedAt) { examClock(); S.exTick = setInterval(examClock, 1000); }
}
function renderExamResult(e) {
  const r = e.result;
  examBox().innerHTML = `<div class="ex-bar static"><div><strong>${esc(e.title)}</strong><p class="small muted">Expected ${e.conf ?? 60}%</p></div><div class="score">${r.percent}<small>% · ${esc(r.grade)}</small></div></div>
    <div class="panel"><p>${esc(r.overall || "")}</p>
    ${r.recovery?.length?`<h3>Recovery plan</h3><p>Revisit these skills, then retest in spaced review.</p><ul>${r.recovery.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>${jumpTab("queue","Open review queue")}`:""}
      ${r.second ? `<p class="scn-box small"><b>Marked a second time: ${r.second.percent}%</b> (first time ${r.percent}%). ${Math.abs(r.second.percent - r.percent) <= 5 ? "The two agree closely, so this mark is dependable." : "The two differ, so treat this mark as approximate."} ${r.second.worst ? `Biggest gap: ${esc(r.second.worst)}.` : ""}</p>` : `<button class="link" data-act="ex-recheck">Mark it again to check the mark is consistent (1 AI call)</button>`}
      ${e.questions.map((q, i) => { const p = r.parts[i]; return `<div class="stack ex-q"><div class="spread"><h3>${esc(q.number || `Part ${i + 1}`)}</h3><span class="chip ${p.mark / q.marks >= .6 ? "good" : p.mark / q.marks >= .4 ? "warn" : "bad"}">${p.mark} / ${q.marks}</span></div>
        ${q.objective?`<strong>${esc(q.objective)}</strong>`:""}<p class="small muted">${esc(q.text)}</p><p>${esc(p.feedback || "")}</p>${p.rubric ? `<div class="row">${RUBRIC.map(([k, t]) => `<span class="chip ${p.rubric[k] >= 2 ? "good" : p.rubric[k] ? "warn" : "bad"}">${t} ${p.rubric[k]}/3</span>`).join("")}</div>` : ""}${p.capNote ? `<p class="small sample-tag">${esc(p.capNote)}</p>` : ""}${p.quote ? `<p class="evid">From your answer: “${esc(p.quote)}”</p>` : ""}${p.improve ? `<p class="scn-box small"><b>Next time.</b> ${esc(p.improve)}</p>` : ""}
        <details><summary>Your answer</summary><p class="small" style="white-space:pre-line">${esc(e.answers[i] || "(left blank)")}</p></details>
        <details><summary>Mark scheme</summary>${q._markScheme?.finalAnswer ? `<p class="small"><b>Answer:</b> ${esc(q._markScheme.finalAnswer)}${q.keyChecked ? " (solved twice, and both agree)" : q.keyDoubt ? " (this answer couldn't be confirmed)" : ""}</p>` : ""}${q._workedSolution ? `<p class="small" style="white-space:pre-line"><b>Worked solution:</b> ${esc(q._workedSolution)}</p>` : ""}${(q._markScheme?.defensiblePositions || []).map(x => `<p class="small"><b>A defensible position:</b> ${esc(x)}</p>`).join("")}${(q._markScheme?.mustInclude || []).map(x => `<p class="small">${esc(x)}</p>`).join("")}${q._markScheme?.firstClassAnswer ? `<p class="small"><b>A first-class answer:</b> ${esc(q._markScheme.firstClassAnswer)}</p>` : ""}${q._markScheme?.commonWeakness ? `<p class="small muted"><b>Common weakness:</b> ${esc(q._markScheme.commonWeakness)}</p>` : ""}</details></div>`; }).join("")}
      <div class="row">${e.cardsAdded ? "" : `<button class="btn" data-act="ex-cards">Add weak parts to Review</button>`}<button class="btn primary" data-act="ex-close">Back to Exam</button></div>
    </div>`;
}
