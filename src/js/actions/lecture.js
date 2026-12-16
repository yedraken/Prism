/* ---------- Actions. Lecture: building, reading, checks and cards ---------- */
Object.assign(actions, {
  "lec-level": el => { if (el.dataset.l !== (S.lecture.level || "intermediate")) return busy(el, "Writing…", () => switchLevel(el.dataset.l)); },
  "study-topic": el => startTopic(el.dataset.t),
  "pack-return": async () => { const p = (await packs()).find(x => x.key === S.returnKey); S.returnKey = null; renderReturn(); if (p) { packOpen(p); const back = p.lecture?.topic || p.topic; if (back && load("prism_studied", []).some(x => load("prism_waiting", []).some(w => !w.done && norm(w.topic) === norm(back) && conceptMatch(w.waitingOn, x.topic)))) clearWaiting(back); } }, // Back once the prerequisite is studied clears it from Today.
  "lecture-open": el => {
    if (lectureState() === "fresh") { setPane("workout"); return setView("lecture"); }
    return actions["lecture-build"](el);
  },
  "lecture-build": el => {
    const topic = $("topic").value.trim();
    if (!topic) { $("topic").focus(); return toast("Enter a topic first."); }
    return busy(el, "Collating your sources…", async () => {
      if (S.cartridge && !S.isSample && (S.answers.some?.(Boolean) || S.cartridge.some(c => c.st?.wrong || c.st?.done)) && !await ask("A new lecture replaces the current workout and your answers.", "Build lecture")) return;
      if (packetItems().length && isReady(provCfg(S.ai.active)) && !seriesFor(topic) && !onTopic(packet(), topic) && !await ask(`None of your selected sources seem to mention "${topic}". Build the lecture anyway?`, "Build anyway")) return; // A series lecture's shared sources are about the series, so they needn't name each lecture.
      setPane("workout"); setView("lecture");
      await buildLecture(topic, el, el.id === "lecRebuild");
    });
  },
  "gap-fill": el => {
    const l = S.lecture, gaps = [...document.querySelectorAll("#gapBlock [data-gap]:checked")].map(b => l.gaps[+b.dataset.gap]), extra = $("gapExtra").value.trim();
    if (extra) gaps.push(extra);
    if (!gaps.length) return toast("Tick a gap, or type what's missing.");
    return busy(el, "Searching for sources…", async () => {
      const { added, sourced } = await fillGaps(l, gaps, el);
      toast(`Added ${added} section${added === 1 ? "" : "s"}: ${sourced} from new sources, ${added - sourced} from AI knowledge.`);
    });
  },
  "gap-undo": el => {
    const l = S.lecture, x = l.sections.find(y => y.added === el.dataset.id); if (!x) return;
    l.sections.splice(l.sections.indexOf(x), 1); l.flashcards = (l.flashcards || []).filter(c => c.addedFrom !== x.added);
    Object.values(l.versions || {}).forEach(v => { v.sections = v.sections.filter(y => y.added !== x.added); });
    if (x.gap) l.gaps = [...(l.gaps || []), x.gap];
    S.lecKey = null; renderLecture(); saveSession(); packRefresh(); toast("Removed from the lecture");
  },
  "ref-go": el => { if (+el.dataset.s >= 0 && openSource(+el.dataset.n, +el.dataset.s)) return; const r = $("ref-" + el.dataset.n); if (r) { r.scrollIntoView({ behavior:"smooth", block:"center" }); r.classList.add("on"); setTimeout(() => r.classList.remove("on"), 1800); } },
  "checks-show": () => { S.checksReady = null; S.checksOpen = S.lecture?.id; S.lecKey = null; renderLecture(); },
  "sec-checks": el => {
    const i = +el.dataset.i, l = S.lecture; if (!l) return;
    if (S.secOpenFor !== l.id) { S.secOpenFor = l.id; S.secOpenSet = []; }
    if (S.checksOpen === l.id) { S.checksOpen = null; S.secOpenSet = (l.sections || []).map((_, k) => k).filter(k => k !== i); }
    else S.secOpenSet = S.secOpenSet.includes(i) ? S.secOpenSet.filter(k => k !== i) : [...S.secOpenSet, i];
    document.querySelectorAll("[data-act=sec-checks]").forEach(b => b.setAttribute("aria-expanded", secOpen(+b.dataset.i)));
    (l.sections || []).forEach((x, k) => { if (secIssues(x) && $("teach-" + k)) $("teach-" + k).innerHTML = teachHtml(x, k); });
  },
  ungate: () => { S.lecture.ungated = true; S.lecKey = null; renderLecture(); saveSession(); },
  "prior-save": () => { const t = $("priorIn").value.trim(); if (!t) return toast("Write a guess first, or skip."); S.priorGuess = { topic:$("topic").value.trim() || S.lecture?.topic, text:t.slice(0, 600) }; $("priorBox").innerHTML = `<p class="small"><b>Saved.</b> When the lecture is ready, you'll see how your guess compares.</p>`; },
  "prior-skip": () => { $("priorBox").hidden = true; },
  "prior-level": el => switchLevel(el.dataset.l),
  "conf-pick": el => {
    const i = +el.dataset.i, v = +el.dataset.v;
    if (el.dataset.k === "wc") { const c = S.cartridge[i]; if (c.st?.done || c.st?.wrong) return toast("Pick how sure you are before you answer."); c.conf = v; saveSession(); }
    else { (S.exam.confs ||= [])[i] = v; saveExam(); }
    el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el));
  },
  "src-ref": el => { $("srcDlg").close(); actions["ref-go"]({ dataset:{ n:el.dataset.n, s:-1 } }); },
  "lec-listen": () => { S.seminar = null; if (speech.viva) return stopVoice(); if (!speech.rec) toast("Your answers can't be heard in this browser, so the check questions will just be read out."); lectureViva(-1); },
  "build-cancel": () => { S.buildCtl?.abort(); keepAwake(false); },
  "lec-fix": el => { const l = S.lecture; if (!l?.fixable?.length) return; return busy(el, "Rewriting…", () => buildLecture(l.topic, el, true, l.fixable)); },
  "lec-fix-ok": () => { const l = S.lecture; if (!l) return; l.fixable = []; S.lecKey = null; renderLecture(); saveSession(); },
  "build-hide": () => { S.build = null; buildDraw(); },
  "to-disputes": () => $("disputes")?.scrollIntoView({ behavior:"smooth", block:"start" }),
  simplify: el => {
    const i = +el.dataset.i, lvl = +el.dataset.l, x = S.lecture.sections[i];
    if (!lvl || x.simple?.[lvl]) { x.simpleView = lvl; return refreshTeach(i); }
    const how = lvl === 1 ? "Rewrite this in plain English for someone new to the subject, and explain any term you keep." : "Explain this as you would to a curious 12-year-old, with short sentences and no jargon.";
    return busy(el, "Simplifying…", async () => {
      const r = await ai(simplifyPrompt({ how, x }));
      x.simple = { ...(x.simple || {}), [lvl]:{ text:r.text || x.teaching, analogy:r.analogy || "" } }; x.simpleView = lvl; refreshTeach(i);
    });
  },
  pitfall: el => {
    const i = +el.dataset.i, x = S.lecture.sections[i];
    return busy(el, "Thinking…", async () => {
      const r = await ai(pitfallPrompt({ x }));
      x.pitfall = r; x.pitOpen = true; refreshTeach(i);
    });
  },
  "cards-open": el => {
    const open = () => { renderCardPicker(); $("cardDlg").showModal(); };
    return S.cardsJob ? busy(el, "Making your cards…", async () => { await S.cardsJob; open(); }) : open();
  },
  "make-facts": el => {
    const l = S.lecture;
    return busy(el, "Writing flashcards…", async () => {
      const r = await ai(factsPrompt({ l }));
      l.flashcards = r.flashcards || []; saveSession(); renderCardPicker();
    });
  },
  "claim-check": () => backgroundCheck(S.lecture),
  "claim-fix": el => {
    const l = S.lecture, x = l.sections[+el.dataset.i], [c] = x.claimIssues.splice(+el.dataset.j, 1);
    x.teaching = x.teaching.replace(c.claim, c.fix); factCheck(l); if (l.claimStat) l.claimStat.found--;
    S.lecKey = null; renderLecture(); saveSession(); packRefresh();
  },
  "claim-keep": el => {
    const l = S.lecture; l.sections[+el.dataset.i].claimIssues.splice(+el.dataset.j, 1); if (l.claimStat) l.claimStat.found--;
    S.lecKey = null; renderLecture(); saveSession(); packRefresh();
  },
  "cards-add": el => {
    const picked = [...document.querySelectorAll("#cardPick [data-pick]:checked")].map(x => S.cardList[+x.dataset.pick]);
    if (!picked.length) return toast("Tick at least one card.");
    return busy(el, "Checking answers…", async () => {
      const { cards, held } = await traceCards(S.lecture, picked), n = addCards(cards.map(c => c.kind === "fact" ? { ...c, dueAt:Date.now() } : c));
      try { await packSave(true); } catch {} // Saves the lecture so each card's link keeps working.
      $("cardDlg").close(); toast(held ? `Added ${n - held} to Review. ${held} held in Flagged because your sources don't back the answer.` : `Added ${n} card${n === 1 ? "" : "s"} to Review`);
    });
  },
  debate: el => {
    const c = S.lecture.conflicts[+el.dataset.i];
    S.debate = { c, side:1, round:0, log:[], result:"" }; renderDebate(); $("debIn").value = ""; $("debDlg").showModal();
  },
  "debate-swap": () => { const D = S.debate; D.side = D.side ? 0 : 1; D.round = 0; D.log = []; D.result = ""; renderDebate(); },
  "lecture-vault": () => {
    const l = S.lecture, { body, refs } = lectureNote(l), n = vault();
    n.unshift({ id:uid(), title:`Lecture: ${l.title || l.topic}`, content:body.slice(0, MAX_NOTE - refs.length) + refs });
    if (saveVault(n)) toast("Lecture saved to your Vault");
  },
});
