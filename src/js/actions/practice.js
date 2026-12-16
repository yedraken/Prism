/* ---------- Actions. Practice: Quick Fire, Tutor and Bug Hunt ---------- */
Object.assign(actions, {
  "qf-start": el => busy(el, "Starting…", qfStart),
  "qf-show": () => { if (!S.qf) return; S.qf.shown = true; qfSave(); renderPractice(); },
  "qf-grade": (el, e) => { if (e?.detail > 1) return; qfGrade(el.dataset.ok === "1", el.dataset.easy === "1"); }, // A double tap on Show answer mustn't grade.
  "qf-stop": () => { const x = S.qf; if (!x) return; if (x.results.length) qfFinish(x); else { S.qf = null; qfSave(); clearInterval(S.qfTimer); } renderPractice(); },
  "qf-close": () => { S.qf = null; qfSave(); renderPractice(); },
  "tutor-start": el => busy(el, "Starting…", tutorStart),
  "tutor-teach": () => tutorTeach($("tutorTeach")?.value.trim() || ""),
  "tutor-again": () => { const s = S.soc; if (!s) return; s.session = tutorNew(); socSave(); renderSocratic(); },
  "tutor-full": () => { const s = S.soc; if (!s) return; s.session = null; socSave(); renderSocratic(); },
  "bug-start": el => busy(el, "Choosing a map…", bugStart),
  "bug-pick": el => bugPick(+el.dataset.j),
  "bug-close": () => { S.bug = null; renderPractice(); },
  "bug-passage": el => bugPassage(el),
});
