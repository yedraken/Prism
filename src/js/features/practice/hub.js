/* ---------- Practice: four ways to study, each short enough to start now ----------
   ⚡ Quick Fire for facts and one-step applications, 💬 Tutor for working through a lecture's ideas, 🔧 Bug Hunt for spotting
   what's wrong, and 🎓 Exam, which is offered at milestones rather than any time, so a paper means something when it comes. */
function examMilestones() {
  const last = load("prism_exams", [])[0]?.date || 0, out = [];
  if (S.exam && !S.exam.result) out.push({ t:`Finish your exam: ${S.exam.title}`, b:"Continue", a:"go-tab", v:"exam" });
  seriesAll().filter(s => seriesComplete(s) && !s.examAt).forEach(s => out.push({ t:`You finished the ${s.topic} series`, d:`One paper across all ${s.lectures.length} lectures.`, b:"Sit the series exam", a:"series-exam", v:s.id }));
  const ready = load("prism_studied", []).filter(x => x.transferAt && x.transferAt > last);
  if (ready.length) out.push({ t:ready.length === 1 ? `${ready[0].topic} is ready for an exam` : `${ready.length} topics are ready for an exam`, d:`You've applied ${ready.length === 1 ? "it" : "them"} in a workout or the drill${ready.length > 1 ? `: ${ready.slice(0, 3).map(x => x.topic).join(", ")}${ready.length > 3 ? "…" : ""}` : ""}.`, b:"Set a paper", a:"go-tab", v:"exam" });
  return out;
}
function practiceCard(icon, title, sub, body, cls = "") { return `<div class="item stack practice-card ${cls}"><div class="spread"><h3>${icon} ${esc(title)}</h3><span class="small muted">${esc(sub)}</span></div>${body}</div>`; }
function situationsCard() {
  const ideas = ideasNow(); if (!ideas.length) return ""; const due = againNext(ideas, cases()), n = ideas.length;
  return practiceCard("🧭", "Real situations", "about 3 min", `<p class="small">A situation that needs something you've learned, without saying what. ${n} idea${n === 1 ? "" : "s"} can come back${due > Date.now() ? `, the next around ${esc(new Date(due).toLocaleDateString(undefined, { day:"numeric", month:"long" }))}` : ", and at least one is due now"}.</p><div><button class="btn primary" data-act="daily" data-op="one" ${isReady(provCfg(S.ai.active)) ? "" : "disabled"}>Give me one now</button></div>`);
}
function renderPractice() {
  const box = $("practiceBox"); if (!box) return;
  if (S.qf === undefined) { S.qf = qfSaved(); if (S.qf) qfTick(); }
  if (S.qf) { box.innerHTML = quickFireHtml(); return; }
  if (S.bug) { box.innerHTML = bugHtml(); return; }
  const now = Date.now(), round = qfPick(queue(), qfChecksOf(S.lecture), now), streak = qfStreak(qfDays(), localDay()), l = S.lecture, s = l ? socLoad(l) : null, x = s?.session;
  const recent = load("prism_studied", []).filter(t => !l || t.key !== studiedKey(l)).slice(0, 3);
  const qf = practiceCard("⚡", "Quick Fire", "2–3 min · free",
    `<p class="small">Facts and one-step applications from your cards, with an application question every third item. Misses come back in the same round.</p>
     <div class="spread"><span class="small muted">${round.length ? `${round.length} ready now` : "Nothing due. Cards you keep make a round."}${streak ? ` · ${streak} day${streak === 1 ? "" : "s"} in a row` : ""}</span>
     <button class="btn primary" data-act="qf-start">Start</button></div>`, "qf-card");
  const tutor = practiceCard("💬", "Socratic Tutor", "about 5 min",
    l ? `<p class="small">Three questions on <b>${esc(l.topic)}</b>, weakest ideas first, marked as you go. Then you teach it back to a confused student.${s ? ` <span class="muted">Drill level ${s.level} of 5.</span>` : ""}</p>
        <div class="row"><button class="btn primary" data-act="tutor-start">${x && !x.done ? `Resume: question ${Math.min(x.n + 1, x.goal)} of ${x.goal}` : "Start a session"}</button>${s ? "" : `<span class="small muted">The first session writes its questions with 1 AI call.</span>`}</div>`
      : `<p class="small">Open a lecture and the Tutor questions you on it.</p>${recent.length ? `<div class="row">${recent.map(t => `<button class="btn" data-act="tp-open" data-v="${esc(t.topic)}" data-k="${esc(t.key)}">${esc(t.topic)}</button>`).join("")}</div>` : `<button class="btn" data-act="tab" data-tab="workbench">Build a lecture</button>`}`);
  const bug = practiceCard("🔧", "Bug Hunt", "2–4 min",
    `<p class="small">Find what's wrong. A cause-and-effect map from your lectures with one link flipped, free. Or a passage with planted flaws and one true surprise.</p>
     <div class="row"><button class="btn primary" data-act="bug-start">Find the wrong link (free)</button><button class="btn" data-act="bug-passage">Find the flaws in a passage (1 AI call)</button></div>`);
  const ms = examMilestones();
  const exam = practiceCard("🎓", "Exam", "at milestones",
    ms.length ? ms.map(m => `<div class="spread"><div><b>${esc(m.t)}</b>${m.d ? `<p class="small muted">${esc(m.d)}</p>` : ""}</div><button class="btn" data-act="${m.a}" data-v="${esc(m.v)}">${esc(m.b)}</button></div>`).join("")
      : `<p class="small muted">An exam is offered when you've earned one: after you apply a topic in its workout or reach Level 4 of the drill, or when you finish a lecture series.</p>`, ms.length ? "ready" : "locked");
  box.innerHTML = `<div class="item stack"><strong>Spaced revision</strong>${jumpTab("queue","Open review queue")}${recommendedStudy(courses()[0])}</div>` + situationsCard() + qf + (l || recent.length ? tutor + bug : "") + exam;
}
