/* ---------- Drawing ---------- */
function socLevelsHtml(s) {
  return `<div class="soc-levels" role="list">${SOC_LEVELS.map((t, i) => { const n = i + 1, st = s.mastered || n < s.level ? "done" : n === s.level ? "now" : ""; return `<span role="listitem" class="${st}"><b>${n}</b>${esc(t)}</span>`; }).join("")}</div>`;
}
const socConf = v => `<div class="conf-pick" role="group" aria-label="How sure are you?"><span class="small muted">How sure are you? (optional)</span>${CONF.map(([n, t]) => `<button class="chipbtn" data-act="soc-conf" data-v="${n}" aria-pressed="${v === n}">${t}</button>`).join("")}</div>`;
function socDiagHtml(s) {
  const i = s.diag.findIndex(it => it.result === null && !it.skipped), it = s.diag[i]; if (!it) return "";
  const head = `<p class="small muted">Diagnostic, question ${i + 1} of ${s.diag.length}. No AI call: your answer is checked on this device.</p><div class="scn-box">${esc(it.q)}</div>`;
  if (it.kind === "check") return `${head}<textarea id="socIn" rows="4" aria-label="Your answer"></textarea><div class="row"><button class="btn primary" data-act="soc-diag" data-i="${i}">Check</button><button class="btn" data-act="soc-diag-skip" data-i="${i}">I don't know</button></div>`;
  const w = it.widget;
  if (it.type === "order") return `${head}<p class="small">Tap the items in order.</p><div class="row">${it.order.map(j => `<button class="chipbtn" data-act="soc-tap" data-i="${i}" data-j="${j}" aria-pressed="${it.sel.includes(j)}">${it.sel.includes(j) ? `${it.sel.indexOf(j) + 1}. ` : ""}${esc(w.items[j])}</button>`).join("")}</div>`;
  if (it.type === "switchboard") return `${head}${w.event ? `<p class="small"><b>${esc(w.event)}</b></p>` : ""}${w.rows.map((r, n) => `<div class="spread small"><span>${esc(r.name)}</span><span class="row">${w.labels.map((lb, j) => `<button class="chipbtn" data-act="soc-tap" data-i="${i}" data-n="${n}" data-j="${j}" aria-pressed="${it.sel[n] === j}">${esc(lb)}</button>`).join("")}</span></div>`).join("")}`;
  return `${head}<p class="small">Tap the faulty line.</p><div class="stack">${w.segments.map((g, j) => `<button class="btn" style="text-align:left" data-act="soc-tap" data-i="${i}" data-j="${j}">${esc(g.text)}</button>`).join("")}</div>`;
}
function socLastHtml(s) {
  const x = s.last; if (!x) return "";
  const left = SOC_APPEALS - (s.appeals || 0), appeal = x.appeal && s.appeal && left > 0 ? `<div class="row"><button class="btn" data-act="soc-appeal">My phrasing works: check it (1 AI call)</button><span class="small muted">${left} of ${SOC_APPEALS} left in this drill</span></div>` : "";
  return `<div class="item stack" style="gap:6px"><p class="small muted">You answered: “${esc(String(x.a || "").slice(0, 240))}${String(x.a || "").length > 240 ? "…" : ""}”</p><p><span class="chip ${x.pass ? "good" : "warn"}">${x.pass ? "Checks passed" : "Not yet"}</span> ${esc(x.msg)}</p>${(x.notes || []).map(n => `<p class="small">${esc(n)}</p>`).join("")}${x.reveal ? `<p class="evid">${esc(x.reveal)}</p>` : ""}${appeal}${x.prereq && S.lecture ? (it => it ? `<div class="stack" style="gap:6px"><p class="small"><b>Missing background?</b> Your answer may trace back to ${esc(it.title)}.</p>${nodeHtml(it, S.lecture, topicStats(), true)}</div>` : "")(findItem(S.lecture, x.prereq)) : ""}</div>`;
}
function drawSocratic() {
  const box = $("socraticView"); if (!box) return;
  const l = S.lecture;
  if (!l) { box.innerHTML = `<div class="empty">Build a lecture first. The Socratic drill questions you on it, one step at a time.</div>`; return; }
  if (!S.soc || S.soc.lectureId !== l.id) S.soc = socLoad(l);
  const s = S.soc, voice = speech.rec ? `<button class="btn" data-act="soc-voice">${speech.soc ? "Stop voice" : "Answer by voice"}</button>` : "";
  if (!s) {
    box.innerHTML = `<div class="item stack"><strong>Socratic drill on ${esc(l.topic)}</strong>
      <p class="small">The lecture told you. Here you use it. Every question hands you a case to work on, checks your answer on this device and, when you're stuck, narrows the question until you find the step you're missing. You climb 5 levels: one-step applications, guided cases, unprompted cases where you also break the mechanism, defending it or catching where people misapply it, then fixing a confused student's botched attempt.</p>
      <p class="small muted">Usually 2 AI calls: one writes your questions after the free diagnostic, one audits Level 5. A third is used only if the free checks catch a recall question in disguise. Everything in between is free.</p>
      <div class="row"><button class="btn primary" data-act="socratic-start">Start the drill</button>${speech.rec ? `<button class="btn" data-act="socratic-start" data-voice="1">Start hands-free</button>` : ""}</div></div>`;
    return;
  }
  const top = `${socLevelsHtml(s)}${s.error ? `<p class="status err">${esc(s.error)}</p>` : ""}`;
  let body = "";
  if (s.stage === "diag") body = socDiagHtml(s);
  else if (s.stage === "prep") body = `<p class="status">Writing questions for your weakest subskills. The model works out every answer first, so this takes a little longer than a lecture check.</p>`;
  else if (s.stage === "prepfail") body = `<div class="row"><button class="btn primary" data-act="soc-prep">Try writing the questions again (1 AI call)</button></div>`;
  else if (s.stage === "drill" && s.turn) {
    const t = s.turn, label = t.kind === "devil" && s.devils[t.devil]?.misuse ? "Where people misapply this" : { probe:"Work it out", unprompted:"No cue this time", narrow1:"A smaller step", narrow2:"Smaller still", why:"Why?", devil:"A rival source says", break:"Break the mechanism" }[t.kind] || "";
    const chk = cartSkill(s, t.skill)?.checks?.[t.kind], cm = !chk && cartSkill(s, t.skill)?.commits?.[t.kind], call = cm ? `<p class="small"><b>First, your call:</b> ${esc(cm.q)}</p><div class="row" role="group" aria-label="Your call">${cm.options.map((o, j) => `<button class="chipbtn" data-act="soc-commit" data-v="${j}" aria-pressed="${s.pick === j}">${esc(o)}</button>`).join("")}</div><p class="small muted">Then give your reason below.</p>` : "", how = chk?.kind === "formula" ? `<p class="small muted">Write the formula with letters and ¬ ∧ ∨ → ↔, or type not, and, or, -> and <->. It's checked by truth table, so any equivalent form is right.</p>` : chk?.kind === "countermodel" ? `<p class="small muted">Give each letter a value, like “P = T, Q = F”. It's checked by truth table.</p>` : "";
    body = `${socLastHtml(s)}<div class="item stack"><p class="small muted">Level ${s.level} · ${esc(label)} · turn ${s.turns + 1}${s.level < 5 ? ` · ${s.checks} of ${socNeed(s)} checks for the next level` : ""}</p><div class="scn-box${t.kind === "devil" && !s.devils[t.devil]?.misuse ? " soc-rival" : ""}">${esc(t.q)}</div>${how}${call}
      <textarea id="socIn" rows="${t.kind === "narrow2" ? 2 : 5}" aria-label="Your answer"></textarea>${socConf(s.conf)}
      <div class="row"><button class="btn primary" data-act="soc-answer">Answer</button><button class="btn" data-act="soc-stuck">I'm stuck</button>${voice}</div></div>`;
  } else if (s.stage === "teach" && s.cart.flawed) {
    body = `${socLastHtml(s)}${s.l5 ? socL5Html(s.l5) : ""}${socFixHtml(s)}`;
  } else if (s.stage === "teach") {
    const r5 = s.l5;
    body = `${socLastHtml(s)}${r5 ? socL5Html(r5) : ""}<div class="item stack"><p class="small muted">Level 5. One AI call, at your Important jobs setting, audits this and your earlier written defences together.</p>
      <strong>Pull it together</strong><div class="scn-box">${esc(s.cart.synthesis || `Explain how the parts of ${l.topic} fit together.`)}</div><textarea id="socSyn" rows="6" aria-label="Your synthesis"></textarea>
      <strong>Now teach it</strong><div class="scn-box">“I'm stuck on ${esc(l.topic)}. ${esc(s.seed?.mistake || "")}”</div><p class="small muted">${s.seed?.id ? "This is a mistake that keeps coming up in your own answers. " : ""}Explain it to them in 3 to 5 sentences. They take a 3-question quiz using only your words, and Level 5 needs all 3 right.</p><textarea id="socTeach" rows="5" aria-label="Your explanation"></textarea>${socConf(s.conf)}
      <div class="row"><button class="btn primary" data-act="soc-teach">Submit for the audit (1 AI call)</button>${voice}</div></div>`;
  } else {
    const n = s.history.length, ok = s.history.filter(h => h.pass).length;
    body = `${socLastHtml(s)}${s.l5 ? socL5Html(s.l5) : ""}<div class="item stack"><strong>${s.mastered ? `Level 5 reached on ${esc(l.topic)}` : `You reached Level ${s.level}`}</strong>
      <p class="small">${n} answer${n === 1 ? "" : "s"}, ${ok} passed the checks.${s.mastered ? ` Its prerequisites have been credited${s.seed?.id ? `, and the mistake ${s.cart?.flawed ? "you fixed in the student's attempt" : "you taught past"} is marked fixed` : ""}.` : s.turns >= SOC_MAX_TURNS ? " That's the most turns in one drill. Come back to it after the workout." : ""}</p>
      <div class="row"><button class="btn primary" data-act="view" data-v="workout">Go to the workout</button><button class="btn" data-act="soc-again">Drill again (free)</button></div></div>`;
  }
  const hist = s.history.length ? `<details class="small"><summary>Your answers so far (${s.history.length})</summary>${s.history.slice().reverse().map(h => `<p><span class="chip ${h.pass ? "good" : "warn"}">${h.pass ? "Passed" : "Not yet"}</span> <b>L${h.level}</b> ${esc(h.q)}<br><span class="muted">${esc(h.a)}</span></p>`).join("")}</details>` : "";
  box.innerHTML = `<div class="stack">${top}${body}${hist}<div class="row"><button class="link" data-act="soc-reset">Start the drill over</button></div></div>`;
}
function socFixHtml(s) {
  const f = s.cart.flawed, t = s.fixTap || { tries:0, found:null, picks:[] }, l = S.lecture;
  const lines = f.steps.map((x, j) => { const cls = t.found !== null && j === f.wrong ? (t.found ? "ok" : "no") : t.picks.includes(j) ? "no" : ""; return `<button class="btn soc-step ${cls}" data-act="soc-step" data-j="${j}" ${t.found !== null || t.picks.includes(j) ? "disabled" : ""}><b>${j + 1}</b> ${esc(x)}</button>`; }).join("");
  const found = t.found === null ? `<p class="small muted">Tap the line where their working first goes wrong. This is checked on your device, for free. You get 2 tries.</p>`
    : `<p class="small"><span class="chip ${t.found ? "good" : "warn"}">${t.found ? "Found it" : `It was line ${f.wrong + 1}`}</span> ${t.found ? "" : esc(f.why)}</p>
      <strong>Fix it</strong><p class="small muted">Rewrite line ${f.wrong + 1} correctly and tell the student why their version fails.</p><textarea id="socFix" rows="4" aria-label="Your fix"></textarea>
      <strong>Pull it together</strong><div class="scn-box">${esc(s.cart.synthesis || `Explain how the parts of ${l.topic} fit together.`)}</div><textarea id="socSyn" rows="6" aria-label="Your synthesis"></textarea>${socConf(s.conf)}
      <div class="row"><button class="btn primary" data-act="soc-teach">Submit for the audit (1 AI call)</button></div>`;
  return `<div class="item stack"><p class="small muted">Level 5. ${s.seed?.id ? "The student's mistake is one that keeps coming up in your own answers. " : ""}Find the botched line, fix it, then pull the topic together. One AI call audits your fix, your synthesis and your earlier written defences together.</p>
    <strong>A confused student's attempt</strong><div class="scn-box">${esc(f.problem)}</div><div class="stack" style="gap:6px">${lines}</div>${found}</div>`;
}
const socWeakHtml = r => (r.weakNotes || []).length ? `<div class="scn-box small stack" style="gap:4px"><b>${r.weakNotes.length === 1 ? "One of your Level 4 defences" : `${r.weakNotes.length} of your Level 4 defences`} didn't hold up in the audit.</b>${r.weakNotes.map(w => `<span>${esc(w.why)}${w.fix ? ` <span class="muted">${esc(w.fix)}</span>` : ""}</span>`).join("")}<span class="muted">${r.weakNotes.length === 1 ? "It's" : "They're"} in Review now, so you'll come back to ${r.weakNotes.length === 1 ? "it" : "them"} with this feedback. Your level isn't changed.</span></div>` : "";
function socL5Html(r) {
  if (r.flawed) { const f = S.soc?.cart?.flawed; return `<div class="item stack" style="gap:6px"><strong>Level 5 audit</strong>${socWeakHtml(r)}
    <p class="small"><span class="chip ${r.found ? "good" : "warn"}">${r.found ? "Found the faulty line" : "Didn't find the faulty line"}</span> <span class="chip ${r.fix.verdict === "pass" ? "good" : "warn"}">Fix: ${esc(r.fix.verdict || "not graded")}</span> ${esc(r.fix.why)}</p>
    ${r.fix.verdict !== "pass" && f ? `<p class="small muted">A correct fix: ${esc(f.fix)}</p>` : ""}
    <p class="small"><span class="chip ${r.synthesis.verdict === "pass" ? "good" : "warn"}">Synthesis: ${esc(r.synthesis.verdict || "not graded")}</span> ${esc(r.synthesis.why)}</p>
    ${r.synthesis.missing.length ? `<p class="small muted">Links left out: ${r.synthesis.missing.map(esc).join("; ")}</p>` : ""}</div>`; }
  return `<div class="item stack" style="gap:6px"><strong>Level 5 audit</strong>${socWeakHtml(r)}
    <p class="small"><span class="chip ${r.synthesis.verdict === "pass" ? "good" : "warn"}">Synthesis: ${esc(r.synthesis.verdict || "not graded")}</span> ${esc(r.synthesis.why)}</p>
    ${r.synthesis.missing.length ? `<p class="small muted">Links left out: ${r.synthesis.missing.map(esc).join("; ")}</p>` : ""}
    ${r.student.questions.map(q => `<p class="small"><span class="chip ${q.right ? "good" : "bad"}">${q.right ? "Right" : "Wrong"}</span> <b>${esc(q.q)}</b> They said: ${esc(q.studentAnswer)}${q.right ? "" : `<br><span class="muted">${esc(q.why)} Correct: ${esc(q.correct)}</span>`}</p>`).join("")}
    <p class="small"><b>The student got ${r.right} of 3.</b> ${esc(r.student.verdict)}</p></div>`;
}
