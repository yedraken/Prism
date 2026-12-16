/* Asks once, before a pipeline starts, instead of in the middle of it. */
function logCall(x) { save("prism_calls", [x, ...load("prism_calls", [])].slice(0, 80)); }
const JOB_NAMES = { lecture:"Lectures", workout:"Workouts", check:"Accuracy checks", claims:"Claim check", strong:"Important jobs", repair:"Fixing workout steps", quick:"Quick jobs", main:"Other" };
function callTimesHtml() {
  const rows = load("prism_calls", []); if (!rows.length) return `<p class="small muted">Call times appear here after your first AI call.</p>`;
  const by = {}; rows.forEach(r => (by[r.job] ||= []).push(r));
  const slow = Object.entries(by).filter(([j, v]) => j !== "strong" && median(v.map(r => r.ms), 0) > 15000);
  return `<div class="tbl"><table><thead><tr><th>Job</th><th>Calls</th><th>Usual time</th><th>First words after</th></tr></thead><tbody>${Object.entries(by).map(([j, v]) => `<tr><td>${esc(JOB_NAMES[j] || j)}</td><td>${v.length}</td><td>${(median(v.map(r => r.ms), 0) / 1000).toFixed(1)}s</td><td>${v.some(r => r.first) ? (median(v.filter(r => r.first).map(r => r.first), 0) / 1000).toFixed(1) + "s" : "–"}</td></tr>`).join("")}</tbody></table></div>
    ${slow.length ? `<p class="small sample-tag">${slow.map(([j]) => esc(JOB_NAMES[j] || j)).join(" and ")} usually take more than 15 seconds. Lowering their thinking level in DeepSeek thinking would speed them up.</p>` : ""}`;
}
async function reserveCalls(n, what) {
  const u = usage(), cap = (+S.ai.dailyCap || 0) + (u.cap || 0);
  if (!+S.ai.dailyCap || u.calls + n <= cap) return;
  if (!await ask(`${what} needs about ${n} AI calls, which takes you past your daily limit of ${S.ai.dailyCap}. Allow them?`, `Allow ${n} more`)) throw Object.assign(new Error("Stopped at your daily limit."), { quiet:false });
  u.cap = (u.cap || 0) + n + (u.calls - cap > 0 ? u.calls - cap : 0); save("prism_usage", u);
}
const lectureCalls = () => 1 + (S.ai.splitCards ? 1 : 0) + (S.ai.aiPassages ? 1 : 0) + (S.ai.verify ? 1 : 0) + Math.max(0, Math.min(2, (S.ai.depth ?? 3) - 1));
async function buildLecture(topic, el, fresh = false, fix = null) {
  // A series or a whole field isn't crammed into one lecture without asking. The syllabus card asks.
  if (seriesHold(topic)) { setPane("sources"); renderSeries(); $("seriesPanel")?.scrollIntoView({ behavior:"smooth", block:"start" }); toast("This topic is big enough for a lecture series. Choose how you'd like to study it."); throw Object.assign(new Error("Waiting for your choice of series."), { quiet:true }); }
  const sc = seriesFor(topic); if (!sc && S.seriesCtx) { S.seriesCtx = null; saveSession(); }
  await reserveCalls(lectureCalls(), "This lecture");
  showWarmup(topic);
  buildStart(provCfg(S.ai.active), S.ai.aiPassages ? "Choosing the best passages" : "Reading your sources");
  const picks = await choosePassages(topic);
  const split = S.ai.splitCards, d = DISCIPLINES[S.discipline], items = markCopies(fitItems(packetItems(), +S.ai.budget, picks)), ids = items.map(i => i.id);
  const aiOnly = !items.length, weak = relevantMistakes(), oldClaims = aiOnly ? [] : relevantClaims(topic);
  const planned = !aiOnly && effortFor({ job:"lecture" }) === "off"; // With thinking off, a short written plan does its job.
  const onText = t => { liveLecture(t); S.build.linked = true; const n = (t.match(/"heading"/g) || []).length; buildStage("write", n ? `Writing section ${n}` : "Writing the lecture"); if (n) S.build.pct = Math.max(S.build.pct, Math.min(80, 40 + n * 8)); };
  S.build.cfg = (aiOnly && strongCfg()) || provCfg(S.ai.active); buildStage("read", aiOnly ? "No sources selected, so teaching from the AI's knowledge" : `Reading ${items.length} source${items.length === 1 ? "" : "s"}`);
  // The sources open the prompt, exactly as the lecture keeps them, so every later call about this lecture shares that opening.
  const sourceText = items.map(i => `[${i.id} · ${i.label}]\n${i.text}`).join("\n\n====\n\n");
  const prompt = lecturePrompt({ sourceText, d, topic, aiOnly, weak, oldClaims, items, sc, planned, split });
  S.liveOn = true; let r, fixable = [];
  const ctl = S.buildCtl = new AbortController(), fail = e => { S.liveOn = false; S.lecKey = null; renderLecture(); $("priorBox").hidden = true; if (e.name === "AbortError") S.build.cancelled = true; buildFinish(e.name === "AbortError" ? "Your provider may still count the call." : e.message); };
  const fullPrompt = fix?.length ? `${prompt}\n\nYour previous attempt failed these checks. Write a new lecture that passes them:\n- ${fix.join("\n- ")}` : prompt;
  const call = () => ai(fullPrompt, { fresh:fresh || !!fix, onText, onStage:buildEvent, strong:aiOnly, job:aiOnly ? "strong" : "lecture", signal:ctl.signal }); // With no sources, the model's accuracy is the only safeguard.
  try {
    try { r = await call(); }
    catch (e) { // A dropped connection gets one more try. The sources part of the prompt is cached by then, so it's quicker and cheaper.
      if (e.name === "AbortError" || ctl.signal.aborted || !netDrop(e)) throw e;
      buildStage("connect", "The connection dropped, so trying once more"); r = await call();
    }
  } catch (e) { fail(e); throw e; }
  finally { S.liveOn = false; }
  spellOut(r, topic); let bad = checkLecture(r, ids, topic); // Abbreviations the key terms can explain are spelled out for free first.
  note("lecture", !bad.length);
  /* 2.2: only a lecture too broken to read is rewritten automatically. Anything else is shown at once, with the notes and a
     button to rewrite, since a rewrite is a whole second call of a minute or more. The rewrite can be cancelled, and if it fails
     the first lecture is kept. */
  if (!Array.isArray(r.sections) || r.sections.length < 3) {
    if (S.served && strongCfg()) modelStat(S.served, m => { m.stepped++; });
    buildStage("improve", "The lecture came back too short, so asking for a full one");
    try {
      const second = await ai(`${prompt}\n\nYour previous attempt failed these checks. Write a new lecture that passes them:\n- ${[...bad, ...bad.soft].join("\n- ")}`, { strong:true, signal:ctl.signal, fresh:true });
      if (Array.isArray(second?.sections)) spellOut(second, topic);
      if (checkLecture(second, ids, topic).length <= bad.length) r = second;
    } catch (e) { if (!Array.isArray(r.sections) || !r.sections.length) { fail(e); throw e; } }
  } else if (bad.length) fixable = bad;
  const ledger = r.ledger; delete r.ledger; delete r._plan; r.topicMode = normMode(r.topic_mode, S.discipline); delete r.topic_mode;
  (r.sections || []).forEach(x => { x.teaching = impersonal(x.teaching); if (!x.worked?.input || !x.worked?.output) delete x.worked; if (!String(x.move || "").trim()) delete x.move; if (!String(x.downstream || "").trim()) delete x.downstream; });
  if (!Array.isArray(r.sections) || !r.sections.length) { buildFinish("The model didn't return a lecture. Try again."); throw new Error("The model didn't return a lecture. Try again."); }
  const ranked = items.map(i => ({ ...i, ...scoreSource({ ...i, text:i.full || i.text }, S.discipline), text:i.full || i.text })), madeBy = S.lastModel; // Quotes are checked against the whole source.
  S.lecture = { ...r, id:uid(), aiOnly, topic, prompt, madeBy, fixable, discipline:S.discipline, level:effectiveLevel(), source:sourceText, notes:$("notes").value, cards:S.cards.map(c => ({ ...c })), sig:sourceSig(), at:Date.now(), sourceList:ranked.map(({ id, label, score, reasons, copyOf, url, year }) => ({ id, label, score, reasons, copyOf, url, year })).sort((a, b) => b.score - a.score) };
  afterBuildPrereqs(S.lecture, topic); scrubIds(S.lecture); factCheck(S.lecture); prepDiagrams(S.lecture); placeOwn(S.lecture, items); placeFigures(S.lecture); seriesAfterBuild(S.lecture, sc, ledger); clearWorkout(); saveStudied(S.lecture); saveSession(); // A paid-for lecture survives the app closing during the checks below.
  // The lecture is shown now. Checking where sources disagree fills in while you read.
  S.lecKey = null; S.sideTopic = topic; renderStudyHead(); setView("lecture");
  buildStage("check", aiOnly ? "Finishing up" : "Lecture ready. Checking where your sources disagree");
  const checking = investigate(topic, ranked, el).catch(e => { noteError("Disagreement check", e); }); // Its first, free step runs before the lecture is drawn.
  renderLecture(); await checking;
  markSuperseded(S.lecture);
  applyClaimUpdates(r.claimUpdates, Object.fromEntries(ranked.map(i => [i.id, i])), oldClaims);
  saveClaims(topic); saveStudied(S.lecture); S.lecKey = null; S.sideTopic = topic;
  clearWorkout(); renderStudyHead(); saveSession(); renderBudget(); packRefresh();
  S.lecKey = null; renderLecture(); buildFinish();
  if (split) backgroundCards(S.lecture);
  if (sc) packSave(true).catch(() => {}); // A series lecture is kept, so the series can reopen it.
  const typed = $("priorIn")?.value.trim(); if (typed && !S.priorGuess) S.priorGuess = { topic:S.lecture.topic, text:typed.slice(0, 600) }; // A guess you were still typing isn't lost.
  $("priorBox").hidden = true; comparePrior(S.lecture);
  if (!aiOnly && S.ai.verify && navigator.onLine !== false) backgroundCheck(S.lecture); // Never holds up the lecture.
}
