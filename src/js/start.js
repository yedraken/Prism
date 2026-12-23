/* ---------- Events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (el) {
    e.preventDefault();
    try { actions[el.dataset.act]?.(el, e); }
    catch (err) { noteError(`button "${el.dataset.act}"`, `${err?.message || err}${stackTop(err) ? " · " + stackTop(err) : ""}`); toast("That didn't work. The details are saved in Settings, Diagnostics.", true); }
    return;
  }
  if (e.target.id === "setDlg" || e.target.id === "pinDlg") e.target.close();
});
document.addEventListener("focusin", e => { if (e.target.tagName === "TEXTAREA" && e.target.id) S.lastBox = e.target.id; });
document.addEventListener("input", e => {
  if (e.target.id === "dailyCap") setDailyCap(e.target.value, false);
  const t = e.target;
  if (t.dataset.ans !== undefined) { S.answers[+t.dataset.ans] = t.value; saveSession(); }
  if (t.id === "exConf") { S.exam.conf = +t.value; $("exConfOut").textContent = t.value + "%"; saveExam(); }
  if (t.id === "conf") { S.answers.conf = +t.value; $("confOut").textContent = t.value + "%"; }
  if (t.id === "notes") { renderBudget(); saveSession(); }
  if (t.id === "topic") { saveSession(); renderBudget(); renderPreMap(); }
  if (t.dataset.ex !== undefined) { const e = S.exam, i = +t.dataset.ex; e.answers[i] = t.value; $("exw-" + i).textContent = wordCount(t.value); saveExam(); }
  if (t.id === "resetWord") $("resetAll").disabled = t.value.trim() !== "RESET";
  if (t.id === "vSearch") renderVault();
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.card !== undefined) { const c = S.cards[+t.dataset.card]; c.checked = t.checked; renderCards(); return; }
  if (t.dataset.actChange === "topic-mode" && S.lecture) { S.lecture.modeSet = t.value; S.soc = null; const all = load("prism_studied", []), e = all.find(x => x.key === studiedKey(S.lecture)); if (e) { e.modeSet = t.value; e.mode = t.value; save("prism_studied", all); } saveSession(); /* Changing the mode isn't studying, so the topic's date stays. */ S.lecKey = null; renderLecture(); toast(`Questions will treat ${S.lecture.topic} as: ${TOPIC_MODES[t.value].name}.`); return; }
  if (t.id === "aiQuick") {
    if (t.value === "__add") { renderAIQuick(); openSettings("ai"); }
    else { S.ai.active = t.value; persistAI(); renderAIQuick(); toast(`Using ${PROVIDERS[t.value].name}`); }
  }
  if (t.id === "aiRemember") { S.ai.remember = t.checked; draftFrom(); persistAI(); }
  if (t.id === "budget") { S.ai.budget = +t.value; persistAI(); renderBudget(); }
  if (t.dataset?.think) { (S.ai.think ||= {})[t.dataset.think] = t.value; persistAI(); }
  if (t.id === "reader") { S.ai.reader = t.checked; persistAI(); }
  if (t.id === "verify") { S.ai.verify = t.checked; persistAI(); }
  if (t.id === "aiPassages") { S.ai.aiPassages = t.checked; persistAI(); }
  if (t.id === "relatedSearch") { S.ai.relatedSearch = t.checked; persistAI(); }
  if (t.closest?.("#setDlg")) setTimeout(showPreset, 0);
  if (t.dataset?.flag) { S.ai[t.dataset.flag] = t.checked; persistAI(); if (t.dataset.flag === "gate" && S.lecture) { S.lecKey = null; renderLecture(); } }
  if (t.id === "splitCards") { S.ai.splitCards = t.checked; persistAI(); }
  if (t.id === "depth") { S.ai.depth = +t.value; persistAI(); }
  if (t.id === "strongProv" || t.id === "strongModel") {
    const provider = $("strongProv").value;
    if (t.id === "strongProv") $("strongModel").value = PROVIDERS[provider]?.models?.at(-1) || "";
    S.ai.strong = provider ? { provider, model:$("strongModel").value.trim() } : null; persistAI(); renderStrong();
  }
  if (t.dataset.vis !== undefined) { const v = S.visuals[+t.dataset.vis]; v.sel = t.checked; if (v.sel && v.type === "youtube") videoContext(v); renderGallery(); packRefresh(); return; }
  if (t.id === "revTopic") { S.revTopic = t.value; S.deck = null; return renderQueue(); }
  if (t.id === "ghToken") { (S.ai.p.github ||= {}).key = t.value.trim(); delete S.ai.gistId; persistAI(); }
  if (t.id === "ytKey") { (S.ai.p.youtube ||= {}).key = t.value.trim(); persistAI(); }
  if (t.id === "interleave") { S.ai.interleave = t.checked; persistAI(); if (S.tab === "exam") renderExam(); }
  if (t.dataset.exTopic !== undefined) {
    const k = t.dataset.exTopic; S.exSel = t.checked ? [...S.exSel, k] : S.exSel.filter(x => x !== k);
    return renderExam();
  }
  if (t.id === "autoPack") { S.ai.autoPack = t.checked; persistAI(); }
  if (t.id === "dailyCap") { setDailyCap(t.value, true); }
  if (t.id === "price") { S.ai.price = Math.max(0, parseFloat(t.value) || 0); persistAI(); renderUsage(); }
  if (t.id === "level") { S.ai.level = t.value; persistAI(); renderLevel(); renderBudget(); }
  if(["studyLevel","studyBreadth","studyChecks","studyDemand","studyDepth","studyVisual","studyAdaptive"].includes(t.id)){S.ai.level=$("level").value=$("studyLevel").value;S.ai.guidedStudy={breadth:+$("studyBreadth").value,questions:+$("studyChecks").value,demand:$("studyDemand").value,depth:$("studyDepth").value,visual:$("studyVisual").value,adaptive:$("studyAdaptive").checked};persistAI();renderLevel();renderBudget();updateTempoNote();}
  if (t.id === "pDisc") loadPrompt();
  const f = t.files?.[0];
  if (!f) return;
  const reset = () => { t.value = ""; };
  if (t.id === "pdfIn") {
    busyLine(`Reading ${f.name} on your device…`);
    try {
      const text = await pdfText(f), title = f.name.replace(/\.pdf$/i, "");
      if (!$("topic").value) $("topic").value = title;
      S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"YOUR PDF", title:f.name, text:text.slice(0, MAX_NOTE) }); renderCards();
    } catch (err) { toast("Couldn't read that PDF: " + err.message, true); }
    busyLine(); reset();
  }
  if (t.id === "ocrIn") {
    busyLine("Reading the screenshot on your device. The first scan downloads a language file…");
    try {
      await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js", "Tesseract");
      const r = await Tesseract.recognize(f, "eng"), box = $("notes");
      box.value = (box.value ? box.value + "\n\n" : "") + r.data.text.replace(/\n{2,}/g, "\n").trim();
      box.dispatchEvent(new Event("input", { bubbles:true }));
    } catch (err) { toast("Couldn't read that image: " + (err.message || err), true); }
    busyLine(); reset();
  }
  if (t.id === "imgIn") {
    const r = new FileReader();
    r.onload = async () => {
      const url = await shrinkImage(r.result), caption = await askText("What does this figure show? The lecture can only use it through your description, so name what's in it.", "Add figure", "e.g. Nephron with the loop of Henle and collecting duct labelled");
      if (caption === null) return reset();
      S.visuals.unshift({ type:"image", url, title:f.name, caption:caption.slice(0, 300), pins:[], mine:true, sel:true }); renderGallery(); reset();
      toast(caption ? "Added. The next lecture will place it in the section it fits." : "Added. A caption helps the lecture place it, so you can add pins with labels too.");
    };
    r.readAsDataURL(f);
  }
  if (t.id === "dataIn") {
    try {
      const tb = parseTable(await f.text()), title = f.name.replace(/\.(csv|tsv|txt)$/i, "");
      S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"YOUR DATA", title, text:tableSummary(tb, title), table:tb }); renderCards();
      toast(`Added ${tb.rows.length} rows and ${tb.cols.length} columns. The lecture will use the numbers and can draw them as a chart.`);
    } catch (err) { toast("Couldn't read that table: " + err.message, true); }
    reset();
  }
  if (t.id === "vaultIn") {
    const notes = vault(); let added = 0;
    for (const file of t.files) {
      try {
        if (/\.pdf$/i.test(file.name)) { notes.unshift({ id:uid(), title:file.name.replace(/\.pdf$/i, ""), content:(await pdfText(file)).slice(0, MAX_NOTE) }); added++; continue; }
        const text = await file.text();
        if (/\.json$/i.test(file.name)) {
          try { const a = JSON.parse(text); if (Array.isArray(a)) { a.forEach(i => { if (i.title && i.content) { notes.unshift({ id:uid(), title:String(i.title), content:String(i.content) }); added++; } }); continue; } } catch {}
        }
        notes.unshift({ id:uid(), title:file.name.replace(/\.(md|txt|json)$/i, ""), content:text.slice(0, MAX_NOTE) }); added++;
      } catch (err) { toast(`Skipped ${file.name}: ${err.message}`, true); }
    }
    if (saveVault(notes)) toast(`Added ${added} note${added === 1 ? "" : "s"}`);
    reset();
  }
  if (t.id === "planFile") {
    try { const text = /\.pdf$/i.test(f.name) ? await pdfText(f) : await f.text(); $("planIn").value = text.slice(0, 8000); toast("Loaded. Check it, then make the plan."); }
    catch (err) { toast("Couldn't read that file: " + err.message, true); }
    reset();
  }
  if (t.id === "restoreIn") {
    try {
      // Nothing changes yet: the file is compared with what's here, and you choose to merge or replace.
      const d = JSON.parse(await f.text());
      if (!d || typeof d !== "object" || (!BACKUP_KEYS.some(k => d[k] != null) && !Array.isArray(d.prism_packs))) throw new Error("no PRISM data in that file");
      const here = asSync(await backupBundle());
      S.restore = { data:d, rows:compareData(here, asSync(d)) };
      showMergePreview(d, f.name);
    } catch (err) { toast("Couldn't read that backup: " + err.message, true); }
    reset();
  }
});
$("topicForm").addEventListener("submit", e => { e.preventDefault(); busy($("fetchBtn"), "Searching…", fetchSources); });
$("todayView").addEventListener("submit", e => {
  if (e.target.id !== "qsForm") return;
  e.preventDefault(); const topic = $("qsTopic").value.trim(), key = $("qsKey")?.value.trim();
  if (!topic) return $("qsTopic").focus();
  if ($("qsKey")) {
    if (!key) return toast("Paste your DeepSeek key, or choose a different AI.");
    S.ai.p.deepseek = { key, model:"deepseek-flash" }; S.ai.active = "deepseek"; S.ai.strong = { provider:"deepseek", model:"deepseek-flash" }; persistAI(); renderAIQuick();
  } else if (!isReady(provCfg(S.ai.active))) return openSettings("ai");
  learnTopic(topic, S.discipline);
});
$("visForm").addEventListener("submit", e => { e.preventDefault(); const q = $("visQ").value.trim() || $("topic").value.trim(); if (!q) return toast("Enter something to search for."); $("visQ").value = q; busy($("visBtn"), "Searching…", () => searchVisuals(q, S.visType || "all")); });
$("urlForm").addEventListener("submit", e => { e.preventDefault(); const u = $("mediaUrl").value.trim(); $("mediaUrl").value = ""; if (u) addMedia(u); });
$("debForm").addEventListener("submit", e => {
  e.preventDefault(); const D = S.debate, arg = $("debIn").value.trim(); if (!arg || D.round >= DEBATE_ROUNDS) return;
  const last = D.round === DEBATE_ROUNDS - 1, mine = D.c.positions[D.side], theirs = D.c.positions[D.side ? 0 : 1];
  busy($("debSend"), "Thinking…", async () => {
    const r = await ai(debatePrompt({ D, mine, theirs, arg, last }), { fresh:true });
    D.log.push({ you:true, text:arg }, { text:r.reply || "" }); D.round++; if (r.feedback) D.result = r.feedback;
    $("debIn").value = ""; renderDebate();
  });
});
$("vaultForm").addEventListener("submit", e => {
  e.preventDefault(); const title = $("vTitle").value.trim(), content = $("vBody").value.trim();
  if (!title || !content) return toast("Add a title and some text.");
  const n = vault(); n.unshift({ id:uid(), title, content }); if (saveVault(n)) { $("vTitle").value = ""; $("vBody").value = ""; toast("Saved to Vault"); }
});
$("pinCanvas").addEventListener("click", e => {
  const r = $("pinImg").getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
  if (x < 0 || x > 100 || y < 0 || y > 100) return;
  S.pinPending = { x:+x.toFixed(1), y:+y.toFixed(1) }; renderPins(); $("pinText").value = ""; $("pinText").focus();
});
$("pinForm").addEventListener("submit", e => {
  e.preventDefault(); const m = S.visuals[S.pinIdx]; if (!S.pinPending) return;
  m.pins.push({ ...S.pinPending, label:$("pinText").value.trim() || `Pin ${m.pins.length + 1}` }); m.sel = true; S.pinPending = null; renderPins();
});

/* ---------- Start ----------
   Each part of the page is drawn on its own. If one saved record can't be drawn, that part is skipped and noted for diagnostics,
   and the rest of the app still opens. */
const startFaults = [];
function safely(what, fn) {
  try { return fn(); }
  catch (e) { startFaults.push(what); noteError(`start: ${what}`, `${e?.message || e} · ${stackTop(e)}`); console.warn(`PRISM couldn't load ${what}`, e); }
}
function start() {
  const t = load("prism_theme", null); if (t) document.documentElement.dataset.theme = t;
  loadAI();
  $("disciplines").innerHTML = Object.entries(DISCIPLINES).map(([k, d]) => `<button class="dp" data-act="disc" data-k="${k}" style="--c:${d.color}" aria-pressed="false">${esc(d.name)}</button>`).join("");
  $("beam").innerHTML = Object.entries(DISCIPLINES).map(([k, d]) => `<i data-k="${k}" style="background:${d.color}"></i>`).join("");
  $("pDisc").innerHTML = Object.entries(DISCIPLINES).map(([k, d]) => `<option value="${k}">${esc(d.name)}</option>`).join("");
  $("topic").value = session.topic || ""; $("notes").value = session.notes || "";
  if (S.answers && !Array.isArray(S.answers)) S.answers = [];
  safely("the lecture", renderLecture); // First, because the sidebar draws it again and would stop half way if it failed there.
  if (startFaults.includes("the lecture")) $("lectureView").innerHTML = `<div class="empty">This lecture couldn't be shown. It's still saved, and you can build it again or start another.</div>`;
  safely("the study sidebar", () => setDiscipline(S.discipline));
  document.querySelectorAll("#modeSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === S.mode));

  // Bookmarklet: the clipped text travels in the #fragment, so it never reaches a server.
  const base = location.href.split(/[?#]/)[0];
  const bm = `javascript:(function(){var s=String(getSelection()).trim().slice(0,6000);window.open(${JSON.stringify(base)}+'#clip='+encodeURIComponent(s)+'&topic='+encodeURIComponent(document.title)+'&sourceUrl='+encodeURIComponent(location.href),'_blank');})();`;
  $("bookmarklet").setAttribute("href", bm);
  $("bookmarklet").addEventListener("click", e => { e.preventDefault(); toast("Drag this button to your bookmarks bar."); });
  $("clipWarn").hidden = location.protocol !== "file:";
  if (NATIVE) {
    $("clipWeb").hidden = true; $("clipApp").hidden = false; $("clipWarn").hidden = true; $("mountBtn").hidden = true;
    PROVIDERS.ollama.base = ""; PROVIDERS.lmstudio.base = "";
    PROVIDERS.ollama.hint = "No key needed. Enter your computer's network address, such as http://192.168.1.20:11434/v1, and start Ollama with OLLAMA_HOST set to 0.0.0.0.";
    PROVIDERS.lmstudio.hint = "No key needed. Enter your computer's network address, such as http://192.168.1.20:1234/v1, and turn on Serve on Local Network in LM Studio.";
    NATIVE.setBars(getComputedStyle(document.documentElement).colorScheme.includes("dark"));
  }
  safely("the study view", () => { setPane((S.cartridge && !S.isSample) || S.lecture ? "workout" : "sources"); setView(S.view === "workout" && S.cartridge ? "workout" : S.view === "socratic" && S.lecture ? "socratic" : "lecture"); modeLabel(); });
  safely("the red team", renderRedTeam); safely("the prerequisite map", renderPreMap);
  const p = new URLSearchParams(location.hash.slice(1) || location.search.slice(1)), clip = p.get("clip"), top = p.get("topic");
  if (clip || top) {
    if (top) $("topic").value = top.slice(0, 90);
    if (clip) S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"CLIPPED FROM THE WEB", title:p.get("sourceUrl") || top || "Clipped text", text:clip });
    history.replaceState(null, "", location.pathname);
  }

  safely("the level", () => { $("level").value = S.ai.level; renderLevel(); }); safely("AI usage", renderUsage);
  migrate().catch(e => noteError("migrate", e));
  safely("the connection status", renderOnline); safely("the way back", renderReturn); safely("older cards", upgradeOldCards); setTimeout(() => literatureWatch().catch(() => {}), 4000);
  if (S.ai.p.github?.key && !S.ai.syncOff) setTimeout(() => syncNow().catch(() => {}), 1500);
  safely("the AI menu", renderAIQuick); safely("your sources", renderCards); safely("your pictures", renderGallery); safely("the workout", renderCartridge); safely("the lecture", renderLecture); safely("the counts", counts);
  const tab = ["today","ask","guided","workbench","graph","vault","queue","calibration","exam"].includes(session.tab) ? session.tab : "today", before = startFaults.length;
  safely("the last page you had open", () => showTab(tab));
  if (startFaults.length > before) safely("another page", () => showTab(tab === "today" ? "guided" : "today"));
  if (startFaults.length) toast(`PRISM couldn't load ${[...new Set(startFaults)].slice(0, 3).join(", ")}. Everything else is open and your saved data is untouched. Settings > Diagnostics has the details.`, true);
}
/* Starts once stored study data is in memory. Tests and the Android app can wait for window.prismReady. */
storeReady.then(() => { session = load("prism_session", {}); Object.assign(S, sessionState(session)); safely("everything on start-up", start); window.prismReady = true; dispatchEvent(new Event("prismready")); });
