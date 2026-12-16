/* ---------- Actions. Library: packs, notes, the knowledge graph and teaching ---------- */
Object.assign(actions, {
  "tr-add": () => {
    const text = $("trIn").value.trim(), v = S.playing; if (!text) return toast("Paste the transcript first.");
    S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"VIDEO TRANSCRIPT", title:v?.title || "Video", text:text.slice(0, MAX_NOTE) }); renderCards(); $("trIn").value = ""; toast("Transcript added to your sources");
  },
  "novice-open": () => {
    const l = S.lecture; if (!l) return toast("Build a lecture first.");
    const seed = noviceSeed(l); S.novice = { topic:l.topic, mistake:seed.mistake, id:seed.id };
    $("noviceBody").innerHTML = `<p class="scn-box">“I'm stuck on ${esc(l.topic)}. ${esc(S.novice.mistake)}”</p><p class="small muted">Explain it to them in 3 to 5 sentences. They'll then take a short quiz using only what you told them, so anything vague or missing shows up in their answers.</p><textarea id="noviceIn" rows="6" aria-label="Your explanation"></textarea><button class="btn primary" data-act="novice-go">Let them take the quiz (1 AI call)</button><div class="stack" id="noviceOut"></div>`;
    $("noviceDlg").showModal();
  },
  "novice-go": el => {
    const t = $("noviceIn").value.trim(), l = S.lecture; if (t.split(/\s+/).length < 15) return toast("Write a few sentences first.");
    return busy(el, "They're taking the quiz…", async () => {
      const r = await ai(novicePrompt({ l, t }), { fresh:true });
      const qs = Array.isArray(r.questions) ? r.questions : [];
      // Teaching past a mistake you keep making, with all 3 answers right, marks that mistake fixed.
      if (S.novice.id && qs.length === 3 && qs.every(q => q.right === true)) { const all = mistakes(), m = all.find(x => x.id === S.novice.id); if (m) { m.fixed = true; save("prism_misconceptions", all); } }
      $("noviceOut").innerHTML = `${qs.map(q => `<div class="item"><strong>${esc(q.q)}</strong><p class="small"><b>They said:</b> ${esc(q.studentAnswer)}</p><p class="small"><span class="chip ${q.right ? "good" : "bad"}">${q.right ? "Right" : "Wrong"}</span> ${esc(q.right ? "" : q.why)}</p>${q.right ? "" : `<p class="small muted"><b>Correct:</b> ${esc(q.correct)}</p>`}</div>`).join("")}<p class="small"><b>${qs.filter(q => q.right).length} of ${qs.length} right.</b> ${esc(r.verdict || "")}</p>`;
    });
  },
  "graph-warm": () => {
    const e = S.exam, g = kg(), byId = Object.fromEntries(g.nodes.map(n => [n.data.id, n.data])), labels = [...new Set(g.edges.map(x => x.data.label).filter(Boolean))];
    const touch = d => d && e.topics.some(t => conceptMatch(d.label, t));
    const pick = g.edges.filter(x => x.data.label && (touch(byId[x.data.source]) || touch(byId[x.data.target]))).slice(0, 5);
    if (pick.length < 3 || labels.length < 3) { $("warmBody").innerHTML = `<p class="small muted">Your graph doesn't have enough links for these topics yet. Explore them in the Library's graph first.</p>`; return $("warmDlg").showModal(); }
    S.warm = pick.map(x => { const others = labels.filter(l => l !== x.data.label).sort(() => Math.random() - .5).slice(0, 2); return { from:byId[x.data.source]?.label, to:byId[x.data.target]?.label, right:x.data.label, opts:[x.data.label, ...others].sort(() => Math.random() - .5) }; });
    $("warmBody").innerHTML = `<p class="small muted">Before the exam, recall how these ideas connect. Tap the link that belongs in each gap.</p>${S.warm.map((w, i) => `<div class="item stack" id="warm-${i}"><p><b>${esc(w.from)}</b> → ___ → <b>${esc(w.to)}</b></p><div class="row">${w.opts.map((o, j) => `<button class="chipbtn" data-act="warm-pick" data-i="${i}" data-j="${j}">${esc(o)}</button>`).join("")}</div></div>`).join("")}`;
    $("warmDlg").showModal();
  },
  "warm-pick": el => {
    const w = S.warm[+el.dataset.i], o = w.opts[+el.dataset.j], ok = o === w.right, box = $("warm-" + el.dataset.i);
    box.querySelector("p").innerHTML = `<b>${esc(w.from)}</b> → <span class="chip ${ok ? "good" : "bad"}">${esc(w.right)}</span> → <b>${esc(w.to)}</b>`;
    box.querySelector(".row").innerHTML = `<span class="small">${ok ? "Right." : `Not "${esc(o)}".`}</span>`;
  },
  "pack-save": el => busy(el, "Saving…", async () => { const p = await packSave(el.dataset.lec === "1"); toast(`Saved for offline: ${p.topic}`); }),
  "pack-open": async el => { const p = (await packs()).find(x => x.key === el.dataset.k); if (p) packOpen(p); },
  "pack-del": async el => { if (await ask("Delete this offline pack?", "Delete")) { remember(el.dataset.k); await idb("readwrite", st => st.delete(el.dataset.k)); renderPacks(); } },
  walk: () => {
    speech.walk = !speech.walk; $("walkBtn").classList.toggle("on", speech.walk);
    if (speech.walk) { toast("Walking seminar on. Say next to move on, and submit to finish."); showTab("workbench"); walkStep(0); }
    else { stopSpeech(); setMic(false); }
  },
  deselect: () => { S.picked = []; S.cy?.nodes().removeClass("picked"); pickButtons(); },
  "export-md": () => {
    const g = kg(); let md = "# PRISM knowledge graph\n\n";
    g.nodes.forEach(n => { md += `## ${n.data.label} (${n.data.discipline})\n${n.data.summary}\n`; (n.data.visuals || []).forEach(v => { if (v.url) md += `- ![${v.title}](${v.url})\n`; (v.pins || []).forEach((p, i) => md += `  - Pin ${i + 1}: ${p.label}\n`); }); md += "\n"; });
    md += "## Connections\n"; g.edges.forEach(e => md += `- [[${e.data.source}]] — *${e.data.label}* → [[${e.data.target}]]\n`);
    download("prism-knowledge-graph.md", md, "text/markdown");
  },
  "clear-graph": async () => { if (await ask("Delete every node in your knowledge graph? This can't be undone.", "Delete graph")) { forget([...kg().nodes, ...kg().edges]); drop("prism_kg"); counts(); renderGraph(); } },
  "clear-vault": async () => { if (await ask("Delete every note in your Vault? Files in a connected folder stay as they are.", "Delete notes")) { forget(vault()); drop("prism_vault"); counts(); renderVault(); } },
  "fix-mistake": el => { const all = mistakes(), m = all.find(x => x.id === el.dataset.id); if (m) m.fixed = true; save("prism_misconceptions", all); renderCal(); },
  "del-note": async el => { if (await ask("Delete this note?", "Delete")) remember(el.dataset.id), saveVault(vault().filter(n => String(n.id) !== el.dataset.id)); },
  explore: el => {
    const n = vault().find(x => String(x.id) === el.dataset.id); if (!n) return;
    showTab("workbench"); $("topic").value = n.title;
    S.cards = S.cards.filter(c => c.mine); S.cards.unshift({ id:"vault-" + n.id, mine:true, badge:"YOUR VAULT", title:n.title, text:n.content, checked:true });
    renderCards(); fetchSources();
  },
  mount: async () => {
    if (!window.showDirectoryPicker) return toast("Connecting a folder needs Chrome or Edge. Use Upload files instead.", true);
    try {
      S.dirHandle = await showDirectoryPicker({ mode:"readwrite" });
      const files = []; await walkDir(S.dirHandle, files);
      const notes = vault(); let added = 0;
      for (const e of files) {
        const title = e.name.replace(/\.(md|txt)$/i, "");
        if (!notes.some(n => n.title === title)) { notes.unshift({ id:uid(), title, content:(await (await e.getFile()).text()).slice(0, MAX_NOTE) }); added++; }
      }
      saveVault(notes);
      $("mountLine").hidden = false;
      $("mountLine").textContent = `Connected to "${S.dirHandle.name}". Imported ${added} notes. New summaries are saved to its PRISM folder. Connect again after reloading the page.`;
    } catch (e) { if (e.name !== "AbortError") toast("Couldn't connect that folder: " + e.message, true); }
  },
});
