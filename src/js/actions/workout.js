/* ---------- Actions. Workout: tap exercises, generating and marking ---------- */
Object.assign(actions, {
  "to-workout": async () => { if (await gateOK()) setView("workout"); },
  // A wrong tap shows a hint and greys out that option. Each wrong tap costs marks, so trying every option doesn't pay.
  "wg-add": el => { const i = +el.dataset.i, st = S.cartridge[i].st; st.seq.push(+el.dataset.j); st.msg = ""; wgRefresh(i); },
  "wg-back": el => { const i = +el.dataset.i, st = S.cartridge[i].st; st.seq = st.seq.filter(j => j !== +el.dataset.j); wgRefresh(i); },
  "wg-check-order": el => {
    const i = +el.dataset.i, st = S.cartridge[i].st, n = st.seq.filter((j, x) => j === x).length;
    if (stepLocked(st)) return;
    if (n === st.seq.length) { st.done = true; st.msg = "That's the correct chain."; } else { st.wrong++; st.msg = `${n} of ${st.seq.length} are in the right place. Tap a block to remove it and try again.`; afterWrong(i, S.cartridge[i]); }
    wgRefresh(i);
  },
  "wg-sw": el => { const i = +el.dataset.i, st = S.cartridge[i].st; st.sel[+el.dataset.r] = +el.dataset.x; st.checked = false; st.msg = ""; wgRefresh(i); },
  "wg-check-sw": el => {
    const i = +el.dataset.i, c = S.cartridge[i], st = c.st, n = c.widget.rows.filter((r, x) => st.sel[x] === r.answer).length;
    if (stepLocked(st)) return;
    st.checked = true;
    if (n === c.widget.rows.length) { st.done = true; st.msg = "All correct."; } else { st.wrong++; st.msg = `${n} of ${c.widget.rows.length} correct. Change the red ones and check again.`; afterWrong(i, c); }
    wgRefresh(i);
  },
  "wg-pick": el => {
    const i = +el.dataset.i, j = +el.dataset.j, c = S.cartridge[i], st = c.st, list = c.type === "choice" ? c.widget.options : c.widget.segments, x = list[j], right = c.type === "choice" ? x.correct === true : x.flaw === true;
    if (stepLocked(st)) return;
    if (right) { st.done = true; st.msg = x.why || "Correct."; } else { st.wrong++; st.bad.push(j); st.msg = x.why || "Not that one. Try again."; afterWrong(i, c); }
    wgRefresh(i);
  },
  "wg-dbg": el => {
    const i = +el.dataset.i, j = +el.dataset.j, c = S.cartridge[i], st = c.st, bad = c.widget.badLine - 1;
    if (stepLocked(st)) return;
    if (j === bad) { st.found = true; st.msg = "That's the line. Now say why it fails."; }
    else { st.wrong++; st.bad.push(j); st.msg = j < bad ? `Line ${j + 1} is valid: it follows from what came before.` : `Line ${j + 1} comes after the first mistake. Look earlier.`; afterWrong(i, c); }
    wgRefresh(i);
  },
  "wg-dbg-why": el => {
    const i = +el.dataset.i, j = +el.dataset.j, c = S.cartridge[i], st = c.st, x = c.widget.reasons[j];
    if (stepLocked(st)) return;
    if (x.correct === true) { st.done = true; st.msg = x.text; } else { st.wrong++; st.badWhy.push(j); st.msg = "Not the reason. Look at exactly what changed between the lines."; afterWrong(i, c); }
    wgRefresh(i);
  },
  "wg-tg": el => { const i = +el.dataset.i, st = S.cartridge[i].st; st.val[el.dataset.k] = el.dataset.b === "1"; st.msg = ""; wgRefresh(i); },
  /* Checked by truth table on the device, so any setting that works is accepted, not just the one the AI had in mind. */
  "wg-check-tg": el => {
    const i = +el.dataset.i, c = S.cartridge[i], st = c.st, w = c.widget;
    if (stepLocked(st)) return;
    const env = st.val, falsePrem = w.premises.map((p, n) => [p, n]).filter(([p]) => !evalBool(parseBool(p), env)), concl = evalBool(parseBool(w.conclusion), env);
    if (!falsePrem.length && !concl) { st.done = true; st.msg = `Every premise is true and the conclusion is false, so the argument is invalid. ${rowText(env)}.`; }
    else { st.wrong++; st.msg = falsePrem.length ? `With these values, premise ${falsePrem[0][1] + 1} (${falsePrem[0][0]}) is false.` : "Every premise is true, but so is the conclusion."; afterWrong(i, c); }
    wgRefresh(i);
  },
  "wg-left": el => { const i = +el.dataset.i, st = S.cartridge[i].st; st.left = +el.dataset.j; st.msg = ""; wgRefresh(i); },
  "wg-right": el => {
    const i = +el.dataset.i, c = S.cartridge[i], st = c.st, j = +el.dataset.j;
    if (st.left == null) return toast("Tap a term on the left first.");
    if (stepLocked(st)) return;
    if (st.left === j) { st.matched.push(j); st.left = null; st.msg = ""; if (st.matched.length === c.widget.pairs.length) { st.done = true; st.msg = "All matched."; } }
    else { st.wrong++; st.left = null; st.msg = "Those don't match. Try again."; afterWrong(i, c); }
    wgRefresh(i);
  },
  "chk-show": el => { $("chk-a-" + el.dataset.i).hidden = false; el.hidden = true; },
  "chk-grade": el => {
    const i = +el.dataset.i, x = S.lecture.sections[i], ok = el.dataset.ok === "1"; x.checkResult = ok ? "got" : "missed";
    if (!ok) { const l = S.lecture; addCards([cardFrom(l, { front:/\b(this|it|these)\b/i.test(x.check.question) ? `${l.topic}: ${x.check.question}` : x.check.question, back:x.check.answer, section:i + 1 }, "check")]); packSave(true).catch(() => {}); }
    $("chk-" + i).innerHTML = `<p class="small"><b>${ok ? "Got it." : "Added to your review."}</b> ${esc(x.check.answer)}</p>`; saveSession();
    if (gateAt(S.lecture) !== Infinity || S.ai.gate) { const y = scrollY; S.lecKey = null; renderLecture(); scrollTo(0, y); }
  },
  generate: el => {
    if (S.mode === "redteam") return busy(el, "Writing…", redTeam);
    const state = lectureState(), sideTopic = $("topic").value.trim();
    if (state === "none" && !sideTopic) { $("topic").focus(); return toast("Enter a topic first."); }
    let topic = state === "none" ? sideTopic : S.lecture.topic, key = studyKey(), d = DISCIPLINES[key];
    let types = S.mode === "reverse" || speech.walk ? ["text", "text", "text"] : WORKOUT_TYPES[key];
    const mode = S.mode === "reverse"
      ? `REVERSE TUTOR MODE: Roleplay a confused undergraduate who read the packet and formed a subtle, realistic misconception on each of the 3 steps. State the confused reasoning in "scenarioOrFlawedText" and, in "question", ask the user to diagnose where the mental model broke and teach the correct idea.`
      : `OXFORD EXAMINER MODE: Create 3 rigorous, progressive application challenges. In Step 2, put a flawed statement, counterfactual perturbation or primary excerpt in "scenarioOrFlawedText" for the user to diagnose.`;
    let used = "", rules = QUESTION_RULES[key];
    const makePrompt = () => workoutPrompt({ d, topic, key, rules, mode, types });
    return busy(el, "Generating…", async () => {
      if (!await gateOK()) return;
      let rebuild = state === "none";
      if (state === "changed") rebuild = await ask("Your sources have changed since this lecture was built. Rebuilding uses 1 to 3 more AI calls. Choose Cancel to keep using the current lecture and its original sources.", "Rebuild lecture");
      if (rebuild) {
        if (packetItems().length && isReady(provCfg(S.ai.active)) && !onTopic(packet(), sideTopic) && !await ask(`None of your selected sources seem to mention "${sideTopic}", so the questions may drift off topic. Continue anyway?`, "Continue anyway")) return;
        el.textContent = "Collating your sources…"; await buildLecture(sideTopic, el); toast("Your lecture is ready in the Lecture tab."); el.textContent = "Generating…";
      }
      // Everything from here comes from this lecture's own saved sources, never the sidebar.
      const l = S.lecture; topic = l.topic; key = l.discipline || S.discipline; d = DISCIPLINES[key]; rules = QUESTION_RULES[key];
      if (S.mode !== "reverse" && !speech.walk) types = workoutTypes(l, key); // Chosen by what the topic is for, once the lecture says so.
      const formal = isFormal(l), wopt = { lecture:lectureText(l), applied:appliedMode(l), inventOk:true };
      used = l.aiOnly ? lectureText(l) : l.source || lectureText(l);
      await reserveCalls(S.ai.verify ? 2 : 1, "This workout");
      const prompt = makePrompt(), began = Date.now();
      const onText = t => { const n = (String(t).match(/"stepTitle"/g) || []).length; if (n) el.textContent = `Writing step ${Math.min(n, 3)} of 3…`; };
      let r = await ai(prompt, { fresh: !!S.cartridge && !S.isSample, job:"workout", formal, onText }), disputes = [...(S.lecture?.conflicts || []), ...(S.lecture?.debates || [])], problems = checkWorkout(r.challenges, used, topic, key, disputes, wopt);
      const weakSteps = new Set(problems.map(x => (x.match(/^Step (\d)/) || [, "all"])[1]));
      note("workout", weakSteps.size < 2 && !weakSteps.has("all"));
      // One corrected attempt: when at least two steps are weak, or any step is recall in disguise.
      if (weakSteps.has("all") || weakSteps.size >= 2 || problems.some(x => /: recall:/.test(x))) {
        el.textContent = "Improving the questions…";
        if (S.served && strongCfg()) modelStat(S.served, m => { m.stepped++; });
        const nums = weakSteps.has("all") ? [] : [...weakSteps].map(Number).sort(), keep = (r.challenges || []).filter((c, i) => !nums.includes(i + 1));
        const ask2 = nums.length ? `Rewrite only step${nums.length > 1 ? "s" : ""} ${nums.join(" and ")}, in that order, so "challenges" holds ${nums.length} item${nums.length > 1 ? "s" : ""}. Don't repeat these finished steps: ${JSON.stringify(keep.map(c => c.question))}` : "Write a new workout that passes all of them.";
        const second = await ai(`${prompt}\n\nYour previous attempt failed these checks. ${ask2}\n- ${problems.join("\n- ")}`, { strong:true, job:"repair", formal });
        const merged = nums.length && second.challenges?.length === nums.length ? r.challenges.map((c, i) => nums.includes(i + 1) ? second.challenges[nums.indexOf(i + 1)] : c) : second.challenges;
        const again = checkWorkout(merged, used, topic, key, disputes, wopt);
        if (again.length <= problems.length) { r = { ...second, challenges:merged }; problems = again; }
      }
      if (!Array.isArray(r.challenges) || !r.challenges.length) throw new Error("The model didn't return a workout. Try again.");
      S.cartridge = r.challenges; S.cartFor = { id:S.lecture.id, topic, discipline:key }; S.answers = []; S.isSample = false;
      S.quality = problems.length ? `Some of these questions may be generic: ${problems.length} check${problems.length > 1 ? "s" : ""} still failed after a retry. Try more detailed sources or a stronger model.` : "";

      renderCartridge(); $("evaluation").hidden = true; setPane("workout"); setView("workout"); saveSession(); packRefresh();
      log(`Workout ready in ${Math.round((Date.now() - began) / 1000)}s`);
      backgroundTrace(l, S.cartridge);
      if (speech.walk) walkStep(0);
    });
  },
  analysis: el => {
    const key = studyKey(), topic = S.lecture?.topic || $("topic").value.trim(), src = S.lecture?.source || lectureText(S.lecture) || packet();
    if (!topic || !src) return toast("Enter a topic, then add sources or build a lecture first.");
    const d = DISCIPLINES[key];
    return busy(el, "Analysing…", async () => {
      const r = await ai(analysisPrompt({ d, topic, key, src }));
      $("analysisBox").hidden = false;
      $("analysisBox").innerHTML = `<div class="spread"><span class="eyebrow">Discipline analysis</span><button class="link" data-act="hide-analysis">Hide</button></div><div class="analysis">${esc(r.analysis)}</div>`;
    });
  },
  "hide-analysis": () => { $("analysisBox").hidden = true; },
  evaluate: () => {
    const el = $("evalBtn"); if (!el || !S.cartridge) return;
    if (!S.cartridge.some((c, i) => typeOf(c) === "text" ? String(S.answers[i] || "").trim() : c.st?.done)) return toast("Answer at least one step first. Grading an empty workout would use an AI call for nothing.");
    const own = S.cartFor ? (S.cartFor.id && S.cartFor.id === S.lecture?.id ? S.lecture : null) : S.lecture;
    const topic = S.cartFor?.topic || own?.topic || $("topic").value.trim() || "Untitled topic", key = S.cartFor?.discipline || own?.discipline || S.discipline, d = DISCIPLINES[key];
    const answers = S.cartridge.map((c, i) => ({ step:c.stepTitle, scenario:c.scenarioOrFlawedText, question:c.question, plantedFlawOrMechanism:c._secretFlawOrMechanism || "", ...(typeOf(c) === "text" ? { userAnswer:(S.answers[i] || "").trim() || "(left blank)" } : { autoMarked:wgResult(c) }) }));
    const conf = +$("conf").value, pins = pinNotes();
    const prompt = evaluatePrompt({ own, d, key, topic, pins, answers });
    return busy(el, "Grading…", async () => {
      const r = await ai(prompt, { strong:true }), written = Math.round(Number(r.numericScore));
      if (!Number.isFinite(written) || written < 0 || written > 100) throw new Error("The model didn't return a usable score, so nothing was logged. Try again.");
      // A blank written step scores 0, never the average of the others.
      const stepScore = c => typeOf(c) === "text" ? (String(S.answers[S.cartridge.indexOf(c)] || "").trim() ? written : 0) : wgScore(c);
      const counted = S.cartridge.filter(c => !c.flagged), score = Math.round(counted.reduce((sum, c) => sum + stepScore(c), 0) / Math.max(1, counted.length));
      const delta = conf - score, log = load("prism_calibration", []);
      logMeta(S.cartridge.filter(c => !c.flagged).map(c => ({ conf:c.conf, score:stepScore(c) })), topic, d.name);
      if (score >= 70) { creditPrereqs(topic); unlockTransfer(topic, "workout"); implyPrereqs(topic); } // 70% shows you own the base rule, so transfer cards start tomorrow.
      if (S.lecture) S.lecture.graded = S.cartridge[0]?.question;
      log.unshift({ at:Date.now(), topics:[topic], topic, discipline:d.name, confidence:conf, score, delta, date:new Date().toLocaleDateString() });
      save("prism_calibration", log);
      const box = $("evaluation"); box.hidden = false;
      box.innerHTML = `<div class="result"><div class="spread"><div class="score">${score}<small> / 100 · felt ${conf}%</small></div>${calChip(delta)}</div>
        <p>${esc(r.masterySummary)}</p>
        ${(r.stepCritiques || []).map(c => `<div class="stack" style="gap:2px"><strong>${esc(c.step)}</strong><p class="small">${esc(c.verdict)}</p></div>`).join("")}
        ${S.cartridge.some(c => c._secretFlawOrMechanism) ? `<details><summary>What each step was testing</summary>${S.cartridge.map((c, i) => `<p class="small"><b>Step ${i + 1}.</b> ${esc(c._secretFlawOrMechanism)}</p>`).join("")}</details>` : ""}
        <div class="row"><button class="btn" data-act="tab" data-tab="graph">Open the graph</button>${S.lecture ? `<button class="btn primary" data-act="deep-go" data-from="${esc(fromLecture(S.lecture))}">Go deeper</button>` : ""}<button class="btn" data-act="novice-open">Teach a confused student</button></div></div>`;
      box.scrollIntoView({ behavior:"smooth", block:"nearest" });
      // Pinned diagrams first. Uploaded images are too large for browser storage, so only their pins are kept.
      const keep = chosenVisuals().sort((a, b) => (b.pins?.length || 0) - (a.pins?.length || 0)).slice(0, 4)
        .map(v => ({ ...v, url: /^data:/.test(v.url) ? "" : v.url }));
      saveToGraph(topic, key, r.masterySummary || "", [...(r.triplets || []), ...(S.lecture?.prerequisites || []).filter(p => p.essential).map(p => ({ source:p.concept, relation:"needed for", target:topic }))], keep);
      await writeObsidian(topic, d.name, r.masterySummary || "", r.triplets, keep);
      if (r.spacedTransferChallenge?.futureScenario) {
        const q = queue();
        if (own) packSave(true).catch(() => {});
        q.unshift({ id:uid(), topic, disciplineName:d.name, lectureTitle:own?.title || topic, packKey:own ? `${key}|${norm(own.topic)}` : "", scenario:r.spacedTransferChallenge.futureScenario, expertKey:r.spacedTransferChallenge.expertKey || "", createdAt:new Date().toLocaleDateString(), dueAt:Date.now() + (score >= 70 || transferOpen(topic) ? 1 : 7) * DAY, kind:"transfer" });
        save("prism_spaced_queue", q); counts();
      }
      recordMistakes(r.misconceptions, topic, key); syncSoon();
      if (Array.isArray(r.fixedMistakes)) { const all = mistakes(); all.forEach(m => { if (r.fixedMistakes.includes(m.id)) m.fixed = true; }); save("prism_misconceptions", all); }
      renderLevel();
      if (speech.walk) speak(`Your score is ${score} out of 100. ${r.masterySummary || ""}`);
    });
  },
  bridge: el => {
    const [a, b] = S.picked; if (!b) return; const box = $("bridgeBox");
    return busy(el, "Bridging…", async () => {
      const r = await ai(bridgePrompt({ a, b }));
      const g = kg(), id = `${a.id}__${b.id}`;
      if (!g.edges.find(e => e.data.id === id)) { g.edges.push({ data:{ id, source:a.id, target:b.id, label:r.edgeRelation } }); save("prism_kg", g); }
      await renderGraph();
      box.hidden = false;
      box.innerHTML = `<h3>${esc(a.label)} → ${esc(r.edgeRelation)} → ${esc(b.label)}</h3><p class="small">${esc(r.structuralParallel)}</p><p class="small"><b>Challenge.</b> ${esc(r.synthesisQuestion)}</p>`;
    });
  },
  capstone: el => {
    const nodes = S.picked.slice(); if (nodes.length < 2) return; const box = $("bridgeBox");
    return busy(el, "Writing…", async () => {
      const r = await ai(capstonePrompt({ nodes }));
      S.capNodes = nodes.map(n => n.label); box.hidden = false;
      box.innerHTML = `<div class="eyebrow">Capstone · ${nodes.length} nodes</div><p><b>${esc(r.capstonePrompt)}</b></p><p class="small muted">${esc(r.gradingRubric)}</p>
        <textarea id="essay" rows="6" aria-label="Your essay" placeholder="Write or dictate your essay"></textarea>
        <button class="btn primary" data-act="grade-essay">Grade my essay</button><div class="small" id="essayOut"></div>`;
    });
  },
  "grade-essay": el => {
    const essay = $("essay").value.trim(); if (!essay) return toast("Write your essay first.");
    return busy(el, "Grading…", async () => {
      const r = await ai(`Evaluate this capstone essay weaving together [${S.capNodes.join(", ")}]:\n"${essay}"\nRespond in JSON: {"score":"string","critique":"string"}`, { strong:true });
      $("essayOut").innerHTML = `<b>${esc(r.score)}</b><p>${esc(r.critique)}</p>`;
    });
  },
});
