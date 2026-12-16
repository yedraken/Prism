/* Only the sources in use, cut to a size a fast model reads quickly. */
function checkSources(l, ids) {
  const parts = String(l.source || "").split("\n\n====\n\n"), used = ids?.length ? parts.filter(p => ids.some(i => p.startsWith(`[${i} `))) : parts, list = used.length ? used : parts;
  const room = Math.min(24000, Math.max(12000, Math.round(+S.ai.budget / 2))); // Half the lecture budget, so a bigger budget is checked more fully too.
  return list.map(p => p.slice(0, Math.floor(room / list.length))).join("\n\n====\n\n");
}
/* Runs behind the lecture, and updates only the sections it has something to say about. */
async function backgroundCheck(l) {
  S.checking = l.id; showVerify(l);
  try { await claimCheck(l); } catch (e) { if (!e.capped) noteError("claim check", e); }
  S.checking = null; if (S.lecture?.id !== l.id) return;
  if (l.claimStat?.found) S.checksReady = l.id; // Shown when you choose, so the page doesn't change under you while you read.
  showVerify(l); saveSession(); packRefresh();
}
function showVerify(l) { const e = $("lecVerify"); if (e && S.lecture?.id === l.id) e.innerHTML = verifyLine(l); }
/* One call that reads the lecture against its sources, and only keeps problems it can point to. */
/* The summary parts state the topic's biggest claims, so they're checked too, as section 0. A 1.9 review of a real lecture found
   an error there ("MDMA converges on vasopressin", which the source calls unknown) that the section-only check never saw. */
const summaryText = l => [l.overview, ...(l.breadth || []).map(b => `${b.angle}: ${b.why}`), ...(l.coreIdeas || []).map(k => k.idea), ...(l.mustRemember || [])].map(x => String(x || "").trim()).filter(Boolean).join(" ");
async function claimCheck(l) {
  const secs = l.sections || [], summary = summaryText(l);
  // Shares only the sources part of the opening: sections written from the AI's knowledge must never be judged against the sources.
  const r = await ai(claimCheckPrompt({ l, summary, secs }), { job:"claims", background:true });
  secs.forEach(x => { x.claimIssues = []; }); l.summaryIssues = [];
  (Array.isArray(r.problems) ? r.problems : []).forEach(p => {
    const x = secs[+p.section - 1], verdict = /unsupported/i.test(p.verdict) ? "unsupported" : "partly";
    const says = String(p.sourceSays || "").trim(), real = says && !/^nothing\b/i.test(says) && quoteFound(says, l.source || "");
    if (verdict === "partly" && says && !/^nothing\b/i.test(says) && !real) return; // "Partly" has to rest on words the source really contains.
    if (+p.section === 0) { if (p.claim && summary.includes(p.claim) && l.summaryIssues.length < 3) l.summaryIssues.push({ claim:String(p.claim), verdict, why:String(p.why || ""), says:real ? says : "" }); return; }
    if (x && p.claim && x.teaching.includes(p.claim) && x.claimIssues.length < 3) x.claimIssues.push({ claim:p.claim, verdict, why:String(p.why || ""), fix:String(p.fix || ""), says:real ? says : "" });
  });
  const found = secs.reduce((a, x) => a + x.claimIssues.length, 0) + l.summaryIssues.length;
  if (l.sections === secs) l.claimStat = { at:Date.now(), total:Math.max(+r.total || 0, found), found };
}
/* Keeps cards the sources can't back out of your reviews. A close quote passes without a call. */
async function traceCards(l, cards) {
  const done = cards.map(c => ({ ...c }));
  if (l.aiOnly) { done.forEach(c => { c.unverified = true; }); return { cards:done, held:0 }; }
  if (!S.ai.verify) return { cards:done, held:0 };
  done.forEach(c => { if (c.fromAI) c.unverified = true; });
  const backed = c => {
    if (c.kind === "dispute" || c.fromAI || c.fromDiagram) return true; // A diagram card's quote is the source sentence that states the link. if (!c.quote || factsMissing(c.expertKey, l.source, l.topic).length) return false;
    const w = topicWords(c.expertKey), q = plain(c.quote); return w.length > 0 && w.filter(x => q.includes(plain(x))).length / w.length >= .5;
  }, need = done.filter(c => !backed(c)); let held = 0;
  if (!need.length) return { cards:done, held };
  try {
    const r = await ai(traceCardsPrompt({ l, need }), { job:"check" });
    (Array.isArray(r.cards) ? r.cards : []).forEach(v => {
      const c = need[+v.n - 1]; if (!c || !/^unsupported/i.test(v.verdict)) return;
      if (v.fix) c.expertKey = String(v.fix); else { c.flagged = true; c.flagNote = "Your sources don't back this answer."; held++; }
    });
  } catch { need.forEach(c => { c.unverified = true; }); toast("The answers couldn't be checked, so those cards are marked as unchecked."); }
  return { cards:done, held };
}
/* One call that traces each workout answer to the sources. */
async function traceWorkout(l, steps) {
  if (l.aiOnly || !S.ai.verify) return;
  // A truth-table step is checked exactly in code when it's built, so only the others go to the AI.
  const list = steps.map((c, i) => ({ c, i })).filter(({ c }) => typeOf(c) !== "toggle"); if (!list.length) return;
  const r = await ai(traceWorkoutPrompt({ l, list }), { job:"check", background:true });
  const bad = (Array.isArray(r.steps) ? r.steps : []).filter(v => v.ok === false && steps[+v.step - 1]);
  if (bad.length === list.length) return "The answers couldn't be matched to your sources, so treat this workout with care.";
  bad.forEach(v => { const c = steps[+v.step - 1]; c.flagged = true; c.flagNote = `This answer doesn't match your sources, so it won't count. ${v.why || ""}`.trim(); });
}
/* The workout opens first. Any step that fails appears flagged a moment later. */
async function backgroundTrace(l, steps) {
  let warn; try { warn = await traceWorkout(l, steps); } catch (e) { if (!e.capped) noteError("workout answer check", e); return; }
  if (S.cartridge !== steps) return;
  if (warn) toast(warn, true);
  steps.forEach((c, i) => {
    if (!c.flagged) return;
    const w = $("wg-" + i), n = $("note-" + i);
    if (w) w.innerHTML = widgetHtml(c, i); else if (n) n.innerHTML = `<p class="small sample-tag">${esc(c.flagNote)}</p>`;
  });
  saveSession(); packRefresh();
}
function verifyLine(l) {
  if (l.aiOnly) return "";
  if (S.checking === l.id) return `<p class="small muted">Checking claims in the background. You can carry on.</p>`;
  if (S.checksReady === l.id) return `<button class="banner" data-act="checks-show"><b>Checks finished: ${l.claimStat.found} sentence${l.claimStat.found === 1 ? "" : "s"} need a look.</b> Show them in the lecture</button>`;
  const flagged = (l.sections || []).filter(x => secIssues(x)).length, c = l.claimStat;
  const where = flagged ? ` ${flagged} section${flagged === 1 ? " is" : "s are"} marked ◐. Tap the mark to see what to check.` : "";
  if (!c) return `<p class="small muted">Claims not checked yet.${where} <button class="link" data-act="claim-check">Check against your sources (1 call)</button></p>`;
  return `<p class="small muted"><b>${c.found || flagged ? "◐" : "●"} Checked against your sources.</b> ${c.found ? `${c.found} of ${c.total} claims need a look.` : `No problems found in ${c.total} claims.`}${where}</p>`;
}
/* 2.0: a calm reading surface. Each section shows one small mark when something needs checking, and the details open beside the
   text only when you ask. "Show them in the lecture" opens every section at once. */
const secIssues = x => (x.unfound?.length || 0) + (x.flips?.length || 0) + (x.claimIssues?.length || 0);
const secOpen = i => !!S.lecture && (S.checksOpen === S.lecture.id || (S.secOpenFor === S.lecture.id && (S.secOpenSet || []).includes(i)));
const secPill = (x, i) => { const n = secIssues(x); return n && !S.lecture?.aiOnly ? `<button class="chip warn vpill" data-act="sec-checks" data-i="${i}" aria-expanded="${secOpen(i)}" title="What to check in this section">◐ ${n} to check</button>` : ""; };
const summaryIssuesHtml = l => (l.summaryIssues || []).length ? `<div class="stack" style="gap:6px"><p class="small"><b>In the summary</b> (overview, core ideas, what to remember):</p>${l.summaryIssues.map(c => `<div class="scn-box small"><b>${c.verdict === "partly" ? "Only partly supported" : "Not supported by your sources"}:</b> “${esc(c.claim)}” ${esc(c.why)}${c.says ? `<p class="evid">Your sources say: “${esc(c.says)}”</p>` : ""}</div>`).join("")}</div>` : "";
function verifyHtml(x, i, open = secOpen(i)) {
  if (!secIssues(x)) return "";
  const missing = x.unfound?.length ? `<p class="small sample-tag"><b>Not found in your sources:</b> ${esc(x.unfound.join(", "))}.</p>` : "";
  const flips = (x.flips || []).map(f => `<div class="scn-box small"><b>${f.kind === "negation" ? "This may say the opposite of your source" : "The direction may be reversed"}.</b> “${esc(f.claim)}”<p class="evid">Your sources say: “${esc(f.says)}”</p><p class="muted">Judged on wording alone, so check it before you rely on it.</p></div>`).join("");
  const claims = (x.claimIssues || []).map((c, j) => `<div class="scn-box small"><b>${c.verdict === "partly" ? "Only partly supported" : "Not supported by your sources"}.</b> ${esc(c.why)}${c.says ? `<p class="evid">Your sources say: “${esc(c.says)}”</p>` : ""}${c.fix ? `<p class="muted">Sourced wording: ${esc(c.fix)}</p>` : ""}<div class="row">${c.fix ? `<button class="link" data-act="claim-fix" data-i="${i}" data-j="${j}">Use the sourced wording</button>` : ""}<button class="link" data-act="claim-keep" data-i="${i}" data-j="${j}">Dismiss</button></div></div>`).join("");
  return `<div class="vdrawer stack" id="vd-${i}"${open ? "" : " hidden"}>${missing}${flips}${claims}</div>`;
}
