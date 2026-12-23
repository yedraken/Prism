/* ---------- Practice: short ways to use what you know ----------
   Real situations and Go deeper use ideas on something real, Quick Fire keeps the facts, and Bug Hunt has you spot what's wrong. */
function practiceCard(icon, title, sub, body, cls = "") { return `<div class="item stack practice-card ${cls}"><div class="spread"><h3>${icon} ${esc(title)}</h3><span class="small muted">${esc(sub)}</span></div>${body}</div>`; }
function situationsCard() {
  const ideas = ideasNow(); if (!ideas.length) return ""; const due = againNext(ideas, cases()), n = ideas.length;
  return practiceCard("🧭", "Real situations", "about 3 min", `<p class="small">A situation that needs something you've learned, without saying what. ${n} idea${n === 1 ? "" : "s"} can come back${due > Date.now() ? `, the next around ${esc(new Date(due).toLocaleDateString(undefined, { day:"numeric", month:"long" }))}` : ", and at least one is due now"}.</p><div><button class="btn primary" data-act="daily" data-op="one" ${isReady(provCfg(S.ai.active)) ? "" : "disabled"}>Give me one now</button></div>`);
}
function deepCard() {
  const going = deeps().filter(x => !x.doneAt), pick = deepChoices(3), n = deeps().length; if (!n && !pick.length) return "";
  return practiceCard("🔎", "Go deeper", "a few minutes a step", `<p class="small">One real problem. You answer, PRISM asks about the weak spots, and you find out what you really understand.</p>${going.slice(0, 2).map(deepGoing).join("")}${pick.length ? `<div class="stack">${pick.map(deepPick).join("")}</div>` : ""}${n ? `<div><button class="link" data-act="deep-home">Everything you've gone deeper on</button></div>` : ""}`);
}
function renderPractice() {
  const box = $("practiceBox"); if (!box) return;
  if (S.qf === undefined) { S.qf = qfSaved(); if (S.qf) qfTick(); }
  if (S.qf) { box.innerHTML = quickFireHtml(); return; }
  if (S.bug) { box.innerHTML = bugHtml(); return; }
  const now = Date.now(), round = qfPick(queue(), qfChecksOf(S.lecture), now), streak = qfStreak(qfDays(), localDay()), l = S.lecture;
  const recent = load("prism_studied", []).filter(t => !l || t.key !== studiedKey(l)).slice(0, 3);
  const qf = practiceCard("⚡", "Quick Fire", "2–3 min · free",
    `<p class="small">Facts and one-step applications from your cards, with an application question every third item. Misses come back in the same round.</p>
     <div class="spread"><span class="small muted">${round.length ? `${round.length} ready now` : "Nothing due. Cards you keep make a round."}${streak ? ` · ${streak} day${streak === 1 ? "" : "s"} in a row` : ""}</span>
     <button class="btn primary" data-act="qf-start">Start</button></div>`, "qf-card");
  const bug = practiceCard("🔧", "Bug Hunt", "2–4 min",
    `<p class="small">Find what's wrong. A cause-and-effect map from your lectures with one link flipped, free. Or a passage with planted flaws and one true surprise.</p>
     <div class="row"><button class="btn primary" data-act="bug-start">Find the wrong link (free)</button><button class="btn" data-act="bug-passage">Find the flaws in a passage (1 AI call)</button></div>`);
  box.innerHTML = `<div class="item stack"><strong>Spaced revision</strong>${jumpTab("queue","Open review queue")}${recommendedStudy(courses()[0])}</div>` + situationsCard() + deepCard() + qf + (l || recent.length ? bug : "");
}
