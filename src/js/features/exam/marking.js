/* Turns the examiner's reply into marks, applying the rules the code enforces itself. */
function scoreParts(e, r) {
  return e.questions.map((q, i) => {
    const answer = String(e.answers[i] || "").trim(), p = { ...r.parts[i], mark:answer ? Math.min(q.marks, Math.max(0, Math.round(+r.parts[i].mark) || 0)) : 0 };
    if (p.quote && !quoteFound(p.quote, answer)) p.quote = ""; // Never show words you didn't write.
    if (modeOf(q) === "reasoned" && answer && r.parts[i]?.rubric) { // Code adds up the rubric, so a long or fluent answer can't talk its way up.
      const rb = r.parts[i].rubric, sc = Object.fromEntries(RUBRIC.map(([k]) => [k, Math.min(3, Math.max(0, Math.round(+rb[k]) || 0))]));
      if (sc.objection === 3 && !quoteFound(r.parts[i].objectionQuote || "", answer)) sc.objection = 2;
      if (sc.thesis >= 2 && !quoteFound(r.parts[i].thesisQuote || "", answer)) sc.thesis = 1;
      let pct = RUBRIC.reduce((a, [k]) => a + sc[k], 0) / 15; if (r.parts[i].invented === true) pct = Math.min(pct, .59);
      p.rubric = sc; p.mark = Math.round(q.marks * pct);
    }
    const key = numberIn(q._markScheme?.finalValue);
    if (answer && q.marking === "answer" && key !== null && !q.keyDoubt && !answerValues(answer).some(n => closeTo(n, key, q._markScheme.tolerance)) && !sameFormula(q._markScheme.finalAnswer, answer.split(/\n/).filter(x => /=/.test(x)).pop() || "")) { // The code checks the number, so the model can't be talked round.
      const room = Math.max(0, q.marks - (Math.round(+q._markScheme.finalMarks) || Math.max(1, Math.round(q.marks * .3))));
      if (p.mark > room) { p.mark = room; p.capNote = `Your final answer doesn't match ${q._markScheme.finalAnswer}, so the answer marks weren't given. If you wrote it in a form PRISM couldn't work out, check the mark scheme.`; }
    }
    return p;
  });
}
const qsCalls = keys => 2 + (keys.some(k => EXAM_STYLE[k].modes.includes("answer")) ? 1 : 0);
async function setPaper(el, sel, mins, lectureId, level) {
  const keys = [...new Set(sel.map(t => t.discipline))], names = keys.map(k => DISCIPLINES[k].name), total = EXAM_LENGTHS[mins].marks, material = sel.map(t => t.material).join("\n"), prompt = examPrompt(sel, keys, mins, level);
  const tidy = r => (Array.isArray(r.questions) ? r.questions : []).filter(q => String(q.text || "").trim()).map(q => ({ ...q, marks:Math.max(1, Math.round(+q.marks) || 5), _markScheme:q._markScheme || {} }));
  const onText = t => { const n = (String(t).match(/"number"/g) || []).length; if (n) el.textContent = `Writing part ${n}…`; };
  return busy(el, "Setting your paper…", async () => {
    await reserveCalls(qsCalls(keys), "This paper");
    let r = await ai(prompt, { strong:true, fresh:true, onText }), qs = tidy(r), bad = checkPaper(qs, keys, total, material);
    if (bad.length) {
      el.textContent = "Improving the questions…";
      const second = await ai(`${prompt}\n\nYour paper failed these checks. Write a new paper that passes all of them:\n- ${bad.join("\n- ")}`, { strong:true, fresh:true }), qs2 = tidy(second), again = checkPaper(qs2, keys, total, material);
      if (qs2.length && again.length <= bad.length) { r = second; qs = qs2; }
    }
    if (!qs.length) throw new Error("The model didn't return a paper. Try again.");
    qs.forEach(q => { q.marking = modeOf(q); });
    await verifyKeys(qs, el);
    S.exam = { id:uid(), title:r.title || `${names.join(" and ")} exam`, instructions:r.instructions || "", questions:qs, answers:[], minutes:mins, topics:sel.map(t => t.topic), disciplines:keys, conf:60, lectureId };
    S.exSel = []; saveExam(); renderExam();
  });
}
/* Right-answer parts are solved a second time without the key, so a wrong key can't mark you down. */
async function verifyKeys(qs, el) {
  const need = qs.filter(q => q.marking === "answer"); if (!need.length) return;
  el.textContent = "Double-checking the answers…";
  try {
    const r = await ai(solveKeysPrompt({ qs, need }), { strong:true, fresh:true }), clash = [];
    need.forEach(q => { const a = (r.answers || []).find(x => String(x.number) === String(q.number)); if (!a) return; if (sameAnswer(q._markScheme, a)) q.keyChecked = true; else clash.push({ q, a }); });
    if (!clash.length) return;
    const f = await ai(keyClashPrompt({ clash }), { strong:true, fresh:true });
    clash.forEach(({ q }) => { const x = (f.fixes || []).find(z => String(z.number) === String(q.number)); if (!x || x.ambiguous) { q.keyDoubt = true; return; } q._workedSolution = x.workedSolution || q._workedSolution; Object.assign(q._markScheme, { finalAnswer:x.finalAnswer, finalValue:x.finalValue }); q.keyChecked = true; });
  } catch { need.forEach(q => { q.keyDoubt = !q.keyChecked; }); }
}
