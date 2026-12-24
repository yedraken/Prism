/* ---------- Actions. Review: cards, flags and flashcards ---------- */
Object.assign(actions, {
  flag: el => {
    const k = el.dataset.k;
    if (k === "section") { const i = +el.dataset.i, x = S.lecture.sections[i]; return openFlag("section", i, x.teaching, S.lecture.topic); }
    if (k === "step") { const i = +el.dataset.i, c = S.cartridge[i]; return openFlag("step", i, `${c.question} ${JSON.stringify(c.widget || {})}`, S.cartFor?.topic || ""); }
    const c = queue().find(x => String(x.id) === el.dataset.id); if (c) openFlag("card", c.id, `${c.scenario} Answer: ${c.expertKey}`, c.topic);
  },
  "flag-only": () => { applyFlag(S.flagging, null); $("flagDlg").close(); toast("Flagged"); },
  "flag-check": el => {
    const f = S.flagging, src = S.lecture?.source || "";
    return busy(el, "Checking…", async () => {
      const r = await ai(flagCheckPrompt({ f, src }), { strong:true, fresh:true });
      r.verdict = String(r.verdict || "unclear").toLowerCase().split(/\W/)[0]; applyFlag(f, r);
      $("flagOut").textContent = `${r.verdict === "wrong" ? "This was wrong and has been corrected." : r.verdict === "correct" ? "This looks correct." : "The AI couldn't be sure, so it stays flagged."} ${r.explanation || ""}`;
      $("flagOut").className = "status " + (r.verdict === "wrong" ? "err" : "ok");
    });
  },
  unflag: el => { const q = queue(), c = q.find(i => String(i.id) === el.dataset.id); if (c) { c.flagged = false; c.edited = Date.now(); } save("prism_spaced_queue", q); counts(); renderQueue(); },
  anki: () => {
    const cards = queue().filter(c => isFact(c) && !c.flagged && (!S.revTopic || c.topic === S.revTopic));
    download(`prism-flashcards${S.revTopic ? "-" + S.revTopic.replace(/\W+/g, "-").toLowerCase() : ""}.txt`, ankiText(cards), "text/plain"); toast(`Exported ${cards.length} card${cards.length === 1 ? "" : "s"}. In Anki, use File, then Import.`);
  },
  "sup-keep": el => { const q = queue(), c = q.find(x => String(x.id) === el.dataset.id); if (c) { c.superseded = null; c.supersededKept = true; c.rev = (c.rev || 0) + 1; } save("prism_spaced_queue", q); renderQueue(); },
  "sup-flag": el => { const q = queue(), c = q.find(x => String(x.id) === el.dataset.id); if (c) { c.flagged = true; c.flagNote = `Newer evidence from your lecture on ${c.superseded?.topic}: ${c.superseded?.claim}`; c.rev = (c.rev || 0) + 1; } save("prism_spaced_queue", q); counts(); renderQueue(); },
  "upd-done": el => { const u = load("prism_updates", []); u.forEach(x => { if (x.id === el.dataset.id) x.done = true; }); save("prism_updates", u); renderToday(); },
  "flash-voice": () => { if (speech.cards) return stopVoice(); speech.cards = true; voiceCard(); },
  reveal: el => { $("k-" + el.dataset.id).hidden = false; figureReveal(el.closest(".item")); $("g-" + el.dataset.id).hidden = false; el.hidden = true; S.flipAt = Date.now(); },
  "grade-q": (el, e) => {
    if (e?.detail > 1 && Date.now() - (S.flipAt || 0) < 600) return; // The grade buttons slide into the spot you just double-tapped to reveal the answer.
    const q = queue(), it = q.find(i => String(i.id) === el.dataset.id); if (!it) return;
    const g = +el.dataset.g, conf = S.revConf?.[it.id], belief = $("q-" + it.id)?.value || ""; notePace("long");
    const r = reviewCard(it, g, conf, belief); // A miss comes back in 10 minutes, while it can still be fixed.
    const fresh = queue(), mine = fresh.findIndex(x => String(x.id) === String(it.id)); if (mine >= 0) fresh[mine] = it; save("prism_spaced_queue", fresh); delete S.revConf?.[it.id];
    counts(); renderQueue(); reviewToast(r, g);
    if (r.rewrap && S.ai.variants && navigator.onLine !== false) refreshTransfers([it]); // The new story is written now, in the background.
  },
  "rev-conf": el => { (S.revConf ||= {})[el.dataset.id] = +el.dataset.v; el.parentElement.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === el)); },
  "rev-mode": el => { S.revMode = el.dataset.m; if (S.revMode === "flash") S.deck = null; renderQueue(); },
  "flash-show": () => { S.flip = true; S.picked = -1; S.flipAt = Date.now(); renderQueue(); },
  "flash-grade": (el, e) => {
    if (e?.detail > 1 && Date.now() - (S.flipAt || 0) < 600) return; // The second tap of a double tap on Show answer lands here before you've read the answer.
    const q = queue(), it = q.find(i => String(i.id) === el.dataset.id), g = +el.dataset.g; if (!it) return;
    const first = !it.st, conf = S.revConf?.[it.id]; notePace("fact");
    const r = reviewCard(it, g, conf);
    const fresh = queue(), mine = fresh.findIndex(x => String(x.id) === String(it.id)); if (mine >= 0) fresh[mine] = it; save("prism_spaced_queue", fresh); delete S.revConf?.[it.id]; counts();
    if (r.capped || r.refuted) reviewToast(r, g);
    (S.deckLog ||= []).push({ id:it.id, g }); S.deck.shift(); S.deckDone++; S.flip = false; S.picked = -1;
    if (g === 1 || (g === 2 && first)) S.deck.push(it.id); // Comes back in this session until you get it.
    renderQueue();
  },
  "rev-open": async el => {
    const p = (await packs()).find(x => x.key === el.dataset.k);
    if (!p) return toast("That lecture is no longer saved.");
    packOpen(p); const sec = +el.dataset.s;
    if (sec) setTimeout(() => $("teach-" + (sec - 1))?.scrollIntoView({ behavior:"smooth", block:"center" }), 150);
  },
  archive: el => { remember(el.dataset.id); save("prism_spaced_queue", queue().filter(i => String(i.id) !== el.dataset.id)); counts(); renderQueue(); },
});
