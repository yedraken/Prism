/* ---------- Actions. Settings, diagnostics, backups and resets ---------- */
Object.assign(actions, {
  "sync-now": el => busy(el, "Syncing…", async () => { if (!S.ai.p.github?.key) return toast("Add a GitHub token first."); S.ai.syncOff = false; await syncNow(); syncLine(); toast("Synced"); }),
  preset: el => {
    const { note, think, ...flags } = PRESETS[el.dataset.p]; S.ai.think = { ...think }; Object.assign(S.ai, flags); persistAI();
    openSettings(document.querySelector('#setDlg [role=tab][aria-selected="true"]')?.dataset.s); toast(`${el.textContent} settings applied`);
  },
  "log-export": async () => { const logs = (await kv.all("log:")).map(([, v]) => v); if (!logs.length) return toast("Nothing has been recorded yet."); download(`prism-ai-log-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app:"PRISM", version:APP_VERSION, entries:logs }, null, 1), "application/json"); },
  "log-clear": async () => { for (const [k] of await kv.all("log:")) await kv.del(k); renderDiag(); toast("AI log cleared"); },
  "diag-export": async () => download(`prism-diagnostics-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await diagnostics(), null, 1), "application/json"),
  "planted-test": el => busy(el, "Testing…", async () => {
    const { planted, aiRan } = await plantedTest(), caught = planted.filter(p => p.byFacts || p.byClaims).length, nums = planted.filter(p => p.kind === "number"), mean = planted.filter(p => p.kind === "meaning");
    $("plantedOut").innerHTML = `<p><b>Caught ${caught} of ${planted.length} planted errors.</b></p>
      <p class="small">Wrong numbers: ${nums.filter(p => p.byFacts || p.byClaims).length} of ${nums.length} (${nums.filter(p => p.byFacts).length} by the free check). Reversed sentences: ${mean.filter(p => p.byFacts || p.byClaims).length} of ${mean.length} (${mean.filter(p => p.byFacts).length} by the free direction check).</p>
      ${aiRan ? "" : `<p class="small sample-tag">The AI claim check couldn't run, so only the free check was tested.</p>`}
      ${planted.filter(p => !p.byFacts && !p.byClaims).map(p => `<p class="small muted">Missed: ${esc(p.text)}</p>`).join("")}`;
  }),
  "tune-save": () => {
    try { const v = JSON.parse($("tuneBox").value || "{}"); S.ai.tune = Object.fromEntries(Object.entries(v).filter(([k, x]) => k in TUNE_DEFAULT && Number.isFinite(+x) && +x !== TUNE_DEFAULT[k]).map(([k, x]) => [k, +x])); persistAI(); renderDiag(); toast("Thresholds saved"); }
    catch { toast("That isn't valid. Check the commas and quotes.", true); }
  },
  "tune-reset": () => { S.ai.tune = {}; persistAI(); renderDiag(); toast("Using the default thresholds"); },
  settings: () => openSettings(),
  stab: el => { setStab(el.dataset.s); stabShow(el.dataset.s); },
  prov: el => { draftFrom(); S.draftProvider = el.dataset.id; renderProv(); },
  "show-key": el => { const k = $("aiKey"), s = k.type === "password"; k.type = s ? "text" : "password"; el.textContent = s ? "Hide" : "Show"; },
  "load-models": el => busy(el, "Loading…", async () => {
    const c = draftFrom();
    if (!c.def.noKey && !c.def.optionalKey && !c.key) return status("Paste your key first.");
    if (c.def.kind === "openai" && !c.base) return status("Enter the server address first.");
    try {
      const m = await listModels(c);
      $("modelList").innerHTML = m.map(x => `<option value="${esc(x)}">`).join("");
      if (m.length && !m.includes($("aiModel").value)) $("aiModel").value = m[0];
      draftFrom(); status(`Found ${m.length} model${m.length === 1 ? "" : "s"}. Click the Model box to choose.`, true);
    } catch (e) { status(e.message); }
  }),
  test: el => busy(el, "Testing…", async () => {
    const c = draftFrom();
    if (!isReady(c)) return status("Fill in the fields above first.");
    const t = performance.now();
    try { await rawCall(c, 'Reply with this JSON object: {"ok": true}'); status(`Connected to ${c.model} in ${((performance.now() - t) / 1000).toFixed(1)} s.`, true); }
    catch (e) { status(e.message); }
  }),
  "save-ai": () => {
    const c = draftFrom();
    if (!isReady(c)) return status(c.model ? "Fill in the key or server address first." : "Choose a model first. Load my models lists them.");
    S.ai.active = c.id; delete S.ai.pendingRec; persistAI(); renderAIQuick(); $("setDlg").close(); toast(`Using ${c.def.name} · ${c.model}`);
  },
  "rec-setup": () => {
    const p = (S.ai.p.deepseek ||= {}); draftFrom(); p.model = "deepseek-flash";
    S.ai.strong = { provider:"deepseek", model:"deepseek-flash" };
    S.draftProvider = "deepseek"; renderProv(); $("provs").scrollIntoView({ block:"nearest" });
    if (!p.key) { S.ai.pendingRec = true; persistAI(); renderStrong(); return status("Paste your DeepSeek key above, then tap Use this provider."); }
    S.ai.active = "deepseek"; persistAI(); renderAIQuick(); renderStrong(); status("Using DeepSeek Flash for everything, with more thinking on important jobs.", true);
  },
  "reset-study": async () => {
    if (!await ask("Clear your topic, sources, lecture, workout and any unfinished exam?", "Clear current study")) return;
    drop("prism_session"); drop("prism_exam"); await flushStore(); location.reload();
  },
  "reset-progress": async () => {
    if (!await ask("Delete your guided courses, topic list, scores, confidence log and recorded mistakes? Your questions, saved pictures and videos, notes, review cards, past papers and saved packs stay.", "Delete progress")) return;
    load("prism_studied", []).forEach(x => kv.del("material:" + x.key));
    const keys = [courseKey, "prism_cases", "prism_studied", "prism_calibration", "prism_misconceptions", "prism_metacog", "prism_redteam"]; keys.forEach(k => { forget(load(k, [])); drop(k); });
    if ($("setDlg").open) $("setDlg").close();
    S.pool = null; counts(); showTab(S.tab); syncSoon(); toast("Progress deleted");
  },
  "reset-exams": async () => {
    const past = load("prism_exams", []), log = load("prism_calibration", []), gone = log.filter(x => /^Exam: /.test(x.topic));
    if (!await ask(`Delete ${past.length} past paper${past.length === 1 ? "" : "s"}, their scores and any unfinished exam?`, "Delete exams")) return;
    forget(past); forget(gone); save("prism_calibration", log.filter(x => !gone.includes(x)));
    past.forEach(x => kv.del("paper:" + x.id)); ["prism_exams", "prism_exam"].forEach(drop);
    S.exam = null; S.exSel = []; clearInterval(S.exTick); $("setDlg").close(); counts(); showTab(S.tab); syncSoon(); toast("Exams deleted");
  },
  "reset-all": async () => {
    if ($("resetWord").value.trim() !== "RESET") return;
    const wipeKeys = $("resetKeys").checked;
    if (!await ask(`Delete all your PRISM data from this device${wipeKeys ? ", including your API keys and settings" : ""}? This can't be undone.`, "Delete everything")) return;
    const stamp = Date.now(), cleared = await busy($("resetAll"), "Deleting…", () => wipeSynced(stamp));
    if (!wipeKeys) { S.ai.resetSeen = stamp; delete S.ai.lastSync; if (!cleared) S.ai.syncOff = true; persistAI(); } // A pause stops the next sync bringing it all back.
    const keep = wipeKeys ? [] : ["prism_ai", "prism_theme"];
    await wipeStores();
    try { storedKeys().filter(k => !keep.includes(k)).forEach(drop); await flushStore(); } catch {}
    if (wipeKeys) NATIVE?.secureSet?.("{}");
    location.reload();
  },
  "reset-scores": async () => { if (await ask("Reset the model scorecard?", "Reset")) { drop("prism_scores"); renderScores(); } },
  compare: () => {
    if (!S.lecture?.prompt) return toast("Rebuild this lecture first, then compare.");
    const cur = S.lecture.madeBy || provCfg(S.ai.active), opts = [];
    Object.keys(PROVIDERS).forEach(id => { const c = provCfg(id); if (isReady(c)) opts.push([id, c.model]); });
    if (strongCfg()) opts.push([S.ai.strong.provider, S.ai.strong.model]);
    const list = opts.filter((o, i) => o[1] !== cur.model && opts.findIndex(x => x[1] === o[1]) === i);
    if (!list.length) return toast("Add a second model in Settings to compare.");
    $("cmpModel").innerHTML = list.map(([id, m]) => `<option value="${esc(id + "|" + m)}">${esc(PROVIDERS[id].name)} · ${esc(m)}</option>`).join("");
    $("cmpOut").innerHTML = ""; $("cmpDlg").showModal();
  },
  "cmp-run": el => {
    const [id, ...rest] = $("cmpModel").value.split("|"), model = rest.join("|"), cfg = { ...provCfg(id), model }, ids = (S.lecture.sourceList || []).map(x => x.id);
    return busy(el, "Comparing…", async () => {
      const r = await ai(S.lecture.prompt, { cfg }), bad = checkLecture(r, ids); note("lecture", !bad.length);
      const col = (name, l, val, issues) => `<div><div class="spread"><strong>${esc(name)}</strong><span class="chip ${issues.length ? "warn" : "good"}">${issues.length ? "Failed a check" : "Passed checks"}</span></div><h3>${esc(l.title || "")}</h3><p>${esc(l.overview || "")}</p>${(l.sections || []).map(x => `<div><b>${esc(x.heading)}</b><p class="small">${esc(x.teaching)}</p></div>`).join("")}<button class="btn" data-act="cmp-pick" data-v="${esc(val)}">Prefer this one</button></div>`;
      const cur = S.lecture.madeBy || provCfg(S.ai.active);
      $("cmpOut").innerHTML = col(cur.model, S.lecture, `${cur.id}|${cur.model}`, []) + col(model, r, `${id}|${model}`, bad);
    });
  },
  "cmp-pick": el => {
    const [id, ...rest] = el.dataset.v.split("|"), model = rest.join("|"); modelStat(model, m => { m.votes++; });
    if (id !== S.ai.active || model !== provCfg(id).model) { (S.ai.p[id] ||= {}).model = model; S.ai.active = id; persistAI(); renderAIQuick(); toast(`${model} is now your main model`); }
    else toast("Keeping your main model");
    $("cmpDlg").close();
  },
  "save-prompt": () => { const m = getPrompts(), k = $("pDisc").value; m[k] = $("pText").value.trim(); save("prism_custom_prompts", m); toast("Prompt saved"); },
  "reset-prompt": () => { const m = getPrompts(), k = $("pDisc").value; delete m[k]; save("prism_custom_prompts", m); loadPrompt(); toast("Prompt reset"); },
  backup: async () => {
    const data = await backupBundle();
    download(`prism-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 1), "application/json");
    await rememberBackup(data); backupLine();
  },
  "restore-merge": el => busy(el, "Merging…", async () => {
    const d = S.restore?.data; if (!d) return;
    await mergeBackup(d); const n = S.restore.rows.reduce((a, r) => a + r.added.length + r.updated.length + r.removed.length, 0);
    S.restore = null; $("mergeDlg").close(); backupLine(); toast(`Backup merged: ${n} change${n === 1 ? "" : "s"}`);
    if (!["workbench", "today", "exam"].includes(S.tab)) showTab(S.tab);
  }),
  "restore-replace": async el => {
    const d = S.restore?.data; if (!d) return;
    if (!await ask("Replace everything with this backup? Anything you've added or changed since it was made will be overwritten, and things you've deleted since come back. Your API keys aren't affected.", "Replace everything")) return;
    await busy(el, "Restoring…", async () => { await replaceBackup(d); S.restore = null; $("mergeDlg").close(); backupLine(); toast("Backup restored"); if (!["workbench", "today", "exam"].includes(S.tab)) showTab(S.tab); });
  },
  theme: () => {
    const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark"), t = dark ? "light" : "dark";
    document.documentElement.dataset.theme = t; save("prism_theme", t);
    NATIVE?.setBars(!dark);
    if (S.tab === "graph") renderGraph();
  },
});
