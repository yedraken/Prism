Object.assign(actions, {
  "socratic-start": el => busy(el, "Starting…", () => socStart(el.dataset.voice === "1")),
  "soc-conf": el => { if (!S.soc) return; S.soc.conf = +el.dataset.v; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el)); },
  "soc-diag": el => {
    const s = S.soc, it = s.diag[+el.dataset.i], t = $("socIn").value.trim(); if (!t) return toast("Write an answer, or tap I don't know.");
    it.result = socDiagScore(it, t); it.answer = t.slice(0, 600); socSave();
    toast(it.result ? "That covers it." : `Not quite. The lecture's answer: ${it.a}`); return socDiagDone(s);
  },
  "soc-diag-skip": el => { const s = S.soc; s.diag[+el.dataset.i].result = 0; socSave(); return socDiagDone(s); },
  "soc-tap": el => {
    const s = S.soc, it = s.diag[+el.dataset.i], j = +el.dataset.j, w = it.widget;
    if (it.type === "order") { if (!it.sel.includes(j)) it.sel.push(j); if (it.sel.length === w.items.length) it.result = it.sel.every((x, n) => x === n) ? 1 : 0; }
    else if (it.type === "switchboard") { it.sel[+el.dataset.n] = j; if (w.rows.every((_, n) => it.sel[n] !== undefined && it.sel[n] !== null)) it.result = w.rows.every((r, n) => it.sel[n] === r.answer) ? 1 : 0; }
    else it.result = w.segments[j]?.flaw === true ? 1 : 0;
    socSave(); if (it.result !== null) toast(it.result ? "Right." : "Not quite."); return socDiagDone(s);
  },
  "soc-prep": el => busy(el, "Writing questions…", socPrepare),
  "soc-appeal": el => busy(el, "Checking…", async () => { await socAppeal(); renderSocratic(); }),
  "soc-step": el => { const s = S.soc; if (!s?.cart?.flawed) return; const t = socTapStep(s, +el.dataset.j); if (t.found === null) toast("Not that line. It follows from the lines before it."); renderSocratic(); },
  "soc-answer": () => {
    const s = S.soc, t = $("socIn").value.trim(), c = cartSkill(s, s.turn?.skill), cm = !c?.checks?.[s.turn?.kind] && c?.commits?.[s.turn?.kind];
    if (cm && s.pick == null) return toast("Make your call first.");
    if (!t) return toast("Write an answer first, or tap I'm stuck.");
    socAnswer(t, s.conf, cm ? s.pick : null); s.conf = null; s.pick = null; renderSocratic(); $("socraticView").scrollIntoView({ behavior:"smooth", block:"start" });
  },
  "soc-stuck": () => { const s = S.soc; socAnswer("I'm stuck.", 50); s.conf = null; s.pick = null; renderSocratic(); },
  "soc-commit": el => { if (!S.soc) return; S.soc.pick = +el.dataset.v; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el)); },
  "soc-teach": el => {
    const s = S.soc, syn = $("socSyn").value.trim(), teach = ($("socFix") || $("socTeach")).value.trim();
    if (s.cart.flawed && s.fixTap?.found == null) return toast("Tap the line that goes wrong first.");
    if (socWords(syn) < 20) return toast("Write at least a few sentences for the synthesis.");
    if (socWords(teach) < (s.cart.flawed ? 8 : 15)) return toast(s.cart.flawed ? "Write the corrected line and why the original fails." : "Write a few sentences for the confused student.");
    return busy(el, "Auditing…", async () => { await socAudit(syn, teach, s.conf); s.conf = null; renderSocratic(); });
  },
  "soc-voice": () => { if (speech.soc) { stopVoice(); return renderSocratic(); } speech.soc = true; renderSocratic(); socVoice(); },
  "soc-again": () => { const s = S.soc; Object.assign(s, { level:2, checks:0, turns:0, done:{}, pending:null, last:null, stage:"drill", devilsPassed:[], mastered:false, calLogged:false, l5:null, broke:[], fixTap:null, appeal:null }); s.devils.forEach(d => { d.tries = 0; }); s.turn = socNext(s); socSave(); renderSocratic(); },
  "soc-reset": async () => {
    if (!await ask("Start this drill over? Your answers so far are cleared. The questions are reused from the saved copy when your weak spots match, so it may need no AI call.", "Start over")) return;
    const all = load("prism_studied", []), e = all.find(x => x.key === S.soc?.key); if (e) { e.socratic = { cleared:true, rev:(e.socratic?.rev || 0) + 1, edited:Date.now() }; save("prism_studied", all); } // A marker, so sync doesn't bring the old drill back.
    S.soc = null; renderSocratic();
  }
});
