/* Tap exercises are marked on the device, so they need no AI call. Step 3 is always written. */
/* 1.9: every discipline manipulates a new case first. Matching terms and ordering a lecture's own sequence were recall in disguise. */
const WORKOUT_TYPES = {
  lifesci:["switchboard", "debugger", "text"], physsci:["switchboard", "debugger", "text"], geography:["switchboard", "order", "text"],
  philosophy:["choice", "sniper", "text"], literature:["sniper", "choice", "text"], history:["sniper", "choice", "text"],
  maths:["debugger", "switchboard", "text"], psychology:["sniper", "switchboard", "text"], socsci:["switchboard", "choice", "text"],
  wellbeing:["switchboard", "choice", "text"], artmedia:["switchboard", "choice", "text"], religion:["sniper", "choice", "text"]
};
function validWidget(c) {
  const w = c.widget || {}, one = (a, f) => Array.isArray(a) && a.filter(f).length === 1;
  return { order:() => w.items?.length >= 3 && w.items.every(x => typeof x === "string"), switchboard:() => w.rows?.length >= 2 && w.labels?.length >= 2 && w.rows.every(r => w.labels[r.answer] !== undefined),
    choice:() => w.options?.length >= 2 && one(w.options, o => o.correct === true), sniper:() => w.segments?.length >= 2 && one(w.segments, x => x.flaw === true), match:() => w.pairs?.length >= 2 && w.pairs.every(p => p.left && p.right),
    debugger:() => Array.isArray(w.lines) && w.lines.length >= 3 && w.lines.every(x => typeof x === "string" && x.trim()) && Number.isInteger(+w.badLine) && +w.badLine >= 1 && +w.badLine <= w.lines.length && one(w.reasons, o => o.correct === true),
    // The argument must really have a countermodel, worked out by truth table here, so the step can't be unsolvable.
    toggle:() => { const syms = (w.vars || []).map(v => String(v?.sym || "").toUpperCase()); if (syms.length < 2 || syms.length > 4 || !Array.isArray(w.premises) || !w.premises.length) return false;
      const cms = countermodels(w.premises, w.conclusion); if (!cms?.length) return false;
      const used = new Set([parseBool(w.conclusion), ...w.premises.map(parseBool)].flatMap(a => [...boolVars(a)])); return [...used].every(v => syms.includes(v)); } }[c.type]?.() || false;
}
/* A malformed exercise falls back to a written step, so the workout never breaks. */
const typeOf = c => c.type && c.type !== "text" && validWidget(c) ? c.type : "text";
const wgScore = c => c.st?.done ? Math.max(40, 100 - 30 * (c.st.wrong || 0)) : 0;
const wgResult = c => !c.st?.done ? "not finished" : c.st.wrong ? `solved after ${c.st.wrong} wrong attempt${c.st.wrong > 1 ? "s" : ""}` : "solved first try";
const shuffled = n => { const a = [...Array(n).keys()]; do { for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } } while (n > 1 && a.every((x, i) => x === i)); return a; };
function wgState(c) {
  const st = c.st ||= { wrong:0, done:false, bad:[] }, w = c.widget;
  if (c.type === "order" && !st.pool) { st.pool = shuffled(w.items.length); st.seq = []; }
  if (c.type === "match" && !st.rights) { st.rights = shuffled(w.pairs.length); st.matched = []; }
  if (c.type === "switchboard" && !st.sel) st.sel = w.rows.map(() => null);
  if (c.type === "debugger" && !st.badWhy) { st.badWhy = []; st.found = false; }
  if (c.type === "toggle" && !st.val) st.val = Object.fromEntries(w.vars.map(v => [String(v.sym).toUpperCase(), null]));
  return st;
}
function widgetHtml(c, i) {
  const st = wgState(c), w = c.widget, msg = st.msg ? `<p class="wg-msg ${st.done ? "ok" : "no"}">${esc(st.msg)}</p>` : "", tag = st.done ? `<p class="wg-done">${esc(wgResult(c)[0].toUpperCase() + wgResult(c).slice(1))}</p>` : "";
  if (c.type === "order") return `<div class="wg-seq">${st.seq.map((j, n) => `<button class="wg-tile on" data-act="wg-back" data-i="${i}" data-j="${j}" ${st.done ? "disabled" : ""}><b>${n + 1}</b> ${esc(w.items[j])}</button>`).join("") || `<p class="small muted">Tap the blocks in order.</p>`}</div>
    <div class="wg-pool">${st.pool.filter(j => !st.seq.includes(j)).map(j => `<button class="wg-tile" data-act="wg-add" data-i="${i}" data-j="${j}">${esc(w.items[j])}</button>`).join("")}</div>
    ${st.done ? "" : `<button class="btn" data-act="wg-check-order" data-i="${i}" ${st.seq.length < w.items.length ? "disabled" : ""}>Check the order</button>`}${msg}${tag}${flagBtn(c, i)}`;
  if (c.type === "switchboard") return `${w.event ? `<div class="wg-event">${esc(w.event)}</div>` : ""}${w.rows.map((r, n) => { const shown = st.checked && st.sel[n] !== null, right = st.sel[n] === r.answer; return `<div class="wg-row ${shown ? (right ? "ok" : "no") : ""}"><span>${esc(r.name)}</span><div class="wg-opts">${w.labels.map((l, x) => `<button data-act="wg-sw" data-i="${i}" data-r="${n}" data-x="${x}" aria-pressed="${st.sel[n] === x}" ${st.done ? "disabled" : ""}>${esc(l)}</button>`).join("")}</div>${shown && (right || st.done) && r.why ? `<p class="small muted">${esc(r.why)}</p>` : ""}</div>`; }).join("")}
    ${st.done ? "" : `<button class="btn" data-act="wg-check-sw" data-i="${i}" ${st.sel.includes(null) ? "disabled" : ""}>Check my predictions</button>`}${msg}${tag}${flagBtn(c, i)}`;
  if (c.type === "choice" || c.type === "sniper") { const list = c.type === "choice" ? w.options : w.segments, isRight = x => c.type === "choice" ? x.correct === true : x.flaw === true; return `<div class="wg-list ${c.type}">${(c.type === "choice" ? (st.order ||= shuffled(list.length)) : list.map((_, j) => j)).map(j => [list[j], j]).map(([x, j]) => { /* Models put the right option first, so options are shown shuffled. */ const cls = st.done && isRight(x) ? "ok" : st.bad.includes(j) ? "no" : ""; return `<button class="wg-line ${cls}" data-act="wg-pick" data-i="${i}" data-j="${j}" ${st.done || st.bad.includes(j) ? "disabled" : ""}>${c.type === "sniper" ? `<b>${j + 1}</b> ` : ""}${esc(x.text)}</button>`; }).join("")}</div>${msg}${tag}${flagBtn(c, i)}`; }
  if (c.type === "debugger") return `<div class="wg-list sniper">${w.lines.map((x, j) => { const cls = st.found && j === w.badLine - 1 ? "no" : st.bad.includes(j) ? "ok" : ""; return `<button class="wg-line ${cls}" data-act="wg-dbg" data-i="${i}" data-j="${j}" ${st.found || st.bad.includes(j) ? "disabled" : ""}><b>${j + 1}</b> ${esc(x)}</button>`; }).join("")}</div>
    ${st.found ? `<p class="small"><b>Why does line ${w.badLine} fail?</b></p><div class="wg-list choice">${(st.rorder ||= shuffled(w.reasons.length)).map(j => [w.reasons[j], j]).map(([x, j]) => `<button class="wg-line ${st.done && x.correct === true ? "ok" : st.badWhy.includes(j) ? "no" : ""}" data-act="wg-dbg-why" data-i="${i}" data-j="${j}" ${st.done || st.badWhy.includes(j) ? "disabled" : ""}>${esc(x.text)}</button>`).join("")}</div>` : `<p class="small muted">Tap the first line that doesn't follow.</p>`}${msg}${tag}${flagBtn(c, i)}`;
  if (c.type === "toggle") return `<div class="wg-tg"><p class="small"><b>Premises</b></p><ol class="small">${w.premises.map(p => `<li><code>${esc(p)}</code></li>`).join("")}</ol><p class="small"><b>Conclusion:</b> <code>${esc(w.conclusion)}</code></p>
    ${w.vars.map(v => { const k = String(v.sym).toUpperCase(); return `<div class="wg-row"><span><b>${esc(k)}</b> ${esc(v.means || "")}</span><div class="wg-opts">${[[true, "True"], [false, "False"]].map(([b, t]) => `<button data-act="wg-tg" data-i="${i}" data-k="${esc(k)}" data-b="${b ? 1 : 0}" aria-pressed="${st.val[k] === b}" ${st.done ? "disabled" : ""}>${t}</button>`).join("")}</div></div>`; }).join("")}
    <p class="small muted">Make every premise true and the conclusion false.</p></div>
    ${st.done ? "" : `<button class="btn" data-act="wg-check-tg" data-i="${i}" ${Object.values(st.val).includes(null) ? "disabled" : ""}>Check my values</button>`}${msg}${tag}${flagBtn(c, i)}`;
  if (c.type === "match") return `<div class="wg-match"><div>${w.pairs.map((p, j) => `<button class="wg-line ${st.matched.includes(j) ? "ok" : ""}" data-act="wg-left" data-i="${i}" data-j="${j}" aria-pressed="${st.left === j}" ${st.matched.includes(j) ? "disabled" : ""}>${esc(p.left)}</button>`).join("")}</div><div>${st.rights.map(j => `<button class="wg-line ${st.matched.includes(j) ? "ok" : ""}" data-act="wg-right" data-i="${i}" data-j="${j}" ${st.matched.includes(j) ? "disabled" : ""}>${esc(w.pairs[j].right)}</button>`).join("")}</div></div>${st.left == null && !st.done ? `<p class="small muted">Tap a term on the left, then its match on the right.</p>` : ""}${msg}${tag}${flagBtn(c, i)}`;
  return "";
}
const flagBtn = (c, i) => c.flagged ? `<p class="small sample-tag">${esc(c.flagNote || "Flagged, so this won't count.")}</p>` : c.st?.done ? `<button class="link flag" data-act="flag" data-k="step" data-i="${i}">Looks wrong?</button>` : "";
const stepLocked = st => { const w = Math.ceil(((st.lockUntil || 0) - Date.now()) / 1000); if (w > 0) { toast(`Read the hint first. You can try again in ${w} second${w === 1 ? "" : "s"}.`); return true; } return false; };
/* 2.0: no lockout by default. A wrong tap already costs marks and greys out that option, so a 5-second freeze only added friction.
   The pause can still be set in Settings, Developer, Thresholds, as lockSeconds. */
function afterWrong(i, c) {
  const st = c.st, h = st.wrong > 1 ? c.hint2 || c.hint1 : c.hint1, wait = tune("lockSeconds");
  if (h) st.msg += ` Hint: ${h}`;
  if (wait > 0) { st.lockUntil = Date.now() + wait * 1000; setTimeout(() => { if (S.cartridge?.[i] === c) wgRefresh(i); }, wait * 1000 + 100); }
}
const wgRefresh = i => { $("wg-" + i).innerHTML = widgetHtml(S.cartridge[i], i); saveSession(); };
/* Returns problems with a generated workout. Empty means every question is tied to the topic and sources. */
/* opt.lecture turns on the free checks against disguised recall; opt.applied lets a formal or tool topic invent its scenario,
   since the quoted evidence grounds the rule and the case is meant to be new. */
function checkWorkout(list, source, topic, key = "", disputes = [], opt = {}) {
  const out = [], p = norm(source);
  if (!Array.isArray(list) || list.length !== 3) return ["Return exactly 3 challenges."];
  const quoted = list.filter(c => { const q = norm(c.sourceEvidence); return q.length >= 15 && p.includes(q); }).length;
  // Two or more verified quotes already tie the workout to the material.
  if (quoted < 2 && !onTopic(list.map(c => `${c.scenarioOrFlawedText} ${c.question} ${c.sourceEvidence}`).join(" "), topic)) out.push(`The workout must be about "${topic}" and name it or its specific parts.`);
  list.forEach((c, i) => {
    const n = i + 1, quote = norm(c.sourceEvidence), ev = quote.split(" ").filter(w => w.length > 4);
    const exact = quote.length >= 15 && p.includes(quote), found = ev.filter(w => p.includes(w)).length;
    if (!exact && (ev.length < 3 || found / ev.length < .7)) out.push(`Step ${n}: sourceEvidence must be a short exact quote copied from the reference packet.`);
    const words = [...new Set(norm(`${c.scenarioOrFlawedText} ${c.question} ${JSON.stringify(c.widget || "")}`).split(" "))].filter(w => (w.length > 4 || /\d/.test(w)) && !STOP.has(w) && !GENERIC.has(w));
    if (words.filter(w => p.includes(w)).length < (exact ? (opt.inventOk ? 1 : 2) : 3)) out.push(`Step ${n}: the question is too generic. Use named terms, facts or figures from the packet.`);
    if (c.type && c.type !== "text" && !validWidget(c)) out.push(`Step ${n}: the widget for type ${c.type} is incomplete or doesn't match the required shape.`);
    if (!String(c._secretFlawOrMechanism || "").trim()) out.push(`Step ${n}: fill in _secretFlawOrMechanism before the scenario.`);
    if (/^(what is|what are|define|describe|explain|summari[sz]e|discuss)\b/i.test(String(c.question).trim()) && String(c.question).length < 90) out.push(`Step ${n}: this is a recall question. Ask for application, prediction or critique.`);
    const body = `${c.scenarioOrFlawedText || ""} ${c.question || ""} ${JSON.stringify(c.widget || "")}`;
    if (!anchored(body) && !(opt.applied && formulasIn(body).some(f => f.op))) out.push(`Step ${n}: name the specific study, person, place, text, value or passage it is about.`);
    if (opt.lecture) {
      const answer = String(c._worked_solution || (c.widget?.options || []).find(o => o.correct === true)?.text || ""), copied = recallCopy(answer, opt.lecture);
      if (copied) out.push(`Step ${n}: recall: its answer copies the lecture ("${copied.slice(0, 80)}"). Ask for an application whose answer isn't written in the lecture.`);
      else if (DISGUISED.test(String(c.question || ""), body, opt.lecture)) out.push(`Step ${n}: recall: it asks for a definition or description in disguise. Give a case to work on instead.`);
      else if (!freshCase(body, opt.lecture)) out.push(`Step ${n}: recall: give a concrete case or input that isn't one of the lecture's own examples.`);
    }
    const issue = disputedStep(c, disputes);
    if (issue) out.push(`Step ${n}: it has one fixed answer, but the lecture records "${issue}" as disputed. Make it a written step that weighs the evidence, or build it on a settled point.`);
  });
  const crit = CRITERIA[key];
  if (crit && list.filter(c => crit.anchor.test(`${c.scenarioOrFlawedText || ""} ${c.question || ""} ${JSON.stringify(c.widget || "")}`)).length < 2) out.push(`At least 2 steps must ${crit.need}.`);
  return out;
}
/* A step with one fixed answer shouldn't be built on a point the lecture records as disputed. */
function disputedStep(c, disputes) {
  if (typeOf(c) === "text") return "";
  const words = new Set(contentWords(`${c.scenarioOrFlawedText} ${c.question} ${JSON.stringify(c.widget || "")}`));
  const hit = (disputes || []).find(x => { const w = contentWords(x.issue); return w.length >= 2 && w.filter(v => words.has(v)).length / w.length >= .6; });
  return hit ? hit.issue : "";
}
