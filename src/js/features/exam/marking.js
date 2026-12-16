/* Turns the examiner's reply into marks, applying the rules the code enforces itself. */
function scoreParts(e, r) {
  if(!Array.isArray(r.parts)||r.parts.length!==e.questions.length||e.questions.some((q,i)=>String(r.parts[i]?.number)!==String(q.number)||!Number.isFinite(r.parts[i]?.mark))) throw Error("The marks do not match the questions. Please retry.");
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
































