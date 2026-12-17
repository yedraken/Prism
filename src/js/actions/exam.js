/* ---------- Actions. Exams ---------- */
Object.assign(actions, {
  "ex-len": el => { if (S.tab === "workbench") S.exLecLen = +el.dataset.m; else S.exLen = +el.dataset.m; renderExam(); },
  "ex-create": el => {
    const sel = S.pool.filter(t => S.exSel.includes(t.key)); if (!sel.length) return;
    return setPaper(el, sel, S.exLen, null, courseLevel(sel[0].discipline));
  },
  "ex-lecture": el => {
    const l = S.lecture, material = [(l.coreIdeas || []).map(k => k.idea).join(" "), lectureText(l)].filter(Boolean).join("\n\n");
    return setPaper(el, [{ key:`${l.discipline}|${norm(l.topic)}`, topic:l.topic, discipline:l.discipline || S.discipline, material, mode:l.topicMode==="formal_procedural"?"formal":null }], S.exLecLen || 15, l.id, l.level || courseLevel(l.discipline||S.discipline));
  },
  "ex-start": () => { S.exam.startedAt = Date.now(); saveExam(); renderExam(); },
  "ex-abandon": async () => { if (await ask("Abandon this exam? Your answers will be deleted.", "Abandon exam")) { S.exam = null; saveExam(); renderExam(); } },
  "ex-submit": el => {
    const e = S.exam; if (!e.answers.some(a => String(a || "").trim())) return toast("Write at least one answer first.");
    const prompt = examMarkPrompt(e);
    return busy(el, "Marking…", async () => {
      const r = await ai(prompt, { strong:true });
      if (!Array.isArray(r.parts) || r.parts.length < e.questions.length) throw new Error("The model didn't mark every part, so nothing was recorded. Try again.");
      const parts = scoreParts(e, r);
      const got = parts.reduce((a, p) => a + p.mark, 0), total = e.questions.reduce((a, q) => a + q.marks, 0), percent = Math.round(got / total * 100), grade = ukClass(percent);
      e.result = { parts, recovery:examRecovery(e,parts), overall:r.overall || "", percent, grade, got, total }; saveExam();
      logMeta(e.questions.map((q, i) => ({ conf:e.confs?.[i], score:parts[i].mark / q.marks * 100 })), e.topics.join(" + "), e.disciplines.map(k => DISCIPLINES[k].name).join(" + "));
      const name = e.disciplines.map(k => DISCIPLINES[k].name).join(" + "), conf = e.conf ?? 60, log = load("prism_calibration", []);
      if (percent >= 70) e.topics.forEach(creditPrereqs);
      log.unshift({ at:Date.now(), topics:e.topics, topic:`Exam: ${e.title}`, discipline:name, confidence:conf, score:percent, delta:conf - percent, date:new Date().toLocaleDateString() }); save("prism_calibration", log);
      recordMistakes(r.misconceptions, e.title, e.disciplines[0]);
      const paper = { ...e, date:Date.now(), percent, grade }, past = load("prism_exams", []); kv.set("paper:" + e.id, paper);
      past.unshift(paperIndex(paper)); past.slice(20).forEach(x => kv.del("paper:" + x.id)); save("prism_exams", past.slice(0, 20));
      if(S.lecture?.series&&e.lectureId===S.lecture.id)S.lecKey=null;
      renderExam(); window.scrollTo(0, 0);
    });
  },
  "ex-past": async el => {
    await tidyBodies(); const x = await kv.get("paper:" + el.dataset.id);
    if (!x) return toast("That paper isn't stored on this device.", true);
    S.exam = x; S.exReview = true; renderExam();
  },
  "ex-recheck": el => {
    const e = S.exam;
    return busy(el, "Marking again…", async () => {
      const r = await ai(examMarkPrompt(e), { strong:true, fresh:true, temp:0 }); // Temperature 0 where the model allows it, for steadier marks.
      if (!Array.isArray(r.parts) || r.parts.length < e.questions.length) throw new Error("The second marking didn't cover every part. Try again.");
      const parts = scoreParts(e, r), total = e.questions.reduce((a, q) => a + q.marks, 0), gaps = parts.map((p, i) => [Math.abs(p.mark - e.result.parts[i].mark), i]).sort((a, b) => b[0] - a[0]);
      e.result.second = { percent:Math.round(parts.reduce((a, p) => a + p.mark, 0) / total * 100), marks:parts.map(p => p.mark), worst:gaps[0][0] ? `${e.questions[gaps[0][1]].number || "Part " + (gaps[0][1] + 1)}, ${gaps[0][0]} mark${gaps[0][0] === 1 ? "" : "s"} apart` : "" };
      const log = load("prism_marking", []); log.unshift({ at:Date.now(), first:e.result.percent, second:e.result.second.percent }); save("prism_marking", log.slice(0, 40));
      if (S.exReview || load("prism_exams", []).some(x => x.id === e.id)) kv.set("paper:" + e.id, { ...(await kv.get("paper:" + e.id)), ...e }); else saveExam();
      renderExam();
    });
  },
  "ex-close": () => { S.exam = null; saveExam(); renderExam(); },
  "ex-cards": el => {
    const e = S.exam, name = DISCIPLINES[e.disciplines[0]].name;
    const n = addCards(e.questions.filter((q, i) => e.result.parts[i].mark / q.marks < .6).map(q => ({ kind:"card", topic:e.title, lectureTitle:`Exam: ${e.title}`, disciplineName:name, scenario:`${e.topics.join(" and ")}: ${q.text}`, expertKey:q._markScheme?.firstClassAnswer || (q._markScheme?.mustInclude || []).join(" ") })));
    e.cardsAdded = true; saveExam(); el.remove(); toast(n ? `Added ${n} card${n === 1 ? "" : "s"} to Review` : "No weak parts to add");
  },
});
