/* ---------- Settings UI ---------- */
function renderAIQuick() {
  const sel = $("aiQuick"), ready = Object.keys(PROVIDERS).filter(id => isReady(provCfg(id)));
  sel.innerHTML = ready.map(id => `<option value="${id}">${esc(PROVIDERS[id].name)} · ${esc(provCfg(id).model)}</option>`).join("")
    + `<option value="__add">${ready.length ? "Add or change…" : "Connect AI…"}</option>`;
  sel.value = ready.includes(S.ai.active) ? S.ai.active : "__add";
  $("aiDot").classList.toggle("on", ready.includes(S.ai.active));
}
function draftFrom() {
  const id = S.draftProvider, p = (S.ai.p[id] ||= {});
  p.key = $("aiKey").value.trim(); p.model = $("aiModel").value.trim(); if (PROVIDERS[id].editBase) p.base = $("aiBase").value.trim();
  return provCfg(id);
}
function renderProv() {
  const id = S.draftProvider, c = provCfg(id), d = c.def;
  $("provs").innerHTML = Object.entries(PROVIDERS).map(([k, v]) => `<button class="prov" data-act="prov" data-id="${k}" aria-pressed="${k === id}"><b>${isReady(provCfg(k)) ? '<span class="dot on"></span>' : ""}${esc(v.name)}</b><span>${esc(v.tag)}</span></button>`).join("");
  $("provHint").innerHTML = (d.hint ? esc(d.hint) + " " : "") + (d.keyUrl ? `<a href="${d.keyUrl}" target="_blank" rel="noopener">Get a ${esc(d.name)} key</a>` : "");
  $("provHint").hidden = !d.hint && !d.keyUrl;
  $("keyField").hidden = !!d.noKey; $("baseField").hidden = !d.editBase;
  $("aiKey").value = c.key; $("aiKey").type = "password"; $("aiModel").value = c.model; $("aiBase").value = c.base;
  $("modelList").innerHTML = d.models.map(m => `<option value="${esc(m)}">`).join("");
  $("aiStatus").textContent = ""; $("aiStatus").className = "status";
}
const PRESETS = {
  fast:{ note:"About 1 to 2 calls a lecture. No accuracy checks, so read with more care.", think:{ lecture:"off", workout:"low", check:"off", strong:"low" }, verify:false, splitCards:true, relatedSearch:false, screen:false, visuals:false, aiPassages:false, warmup:false, variants:false, depth:1, budget:12000 },
  balanced:{ note:"About 3 to 5 calls a lecture. The recommended set-up.", think:{ lecture:"low", workout:"low", check:"low", strong:"high" }, verify:true, splitCards:true, relatedSearch:true, screen:true, visuals:true, aiPassages:false, warmup:true, variants:true, depth:3, budget:24000 },
  thorough:{ note:"About 5 to 7 calls a lecture, with more thinking and twice the source text. Slowest.", think:{ lecture:"high", workout:"low", check:"high", strong:"max" }, verify:true, splitCards:true, relatedSearch:true, screen:true, visuals:true, aiPassages:true, warmup:true, variants:true, depth:3, budget:48000 }
};
const presetNow = () => Object.keys(PRESETS).find(k => Object.entries(PRESETS[k]).every(([f, v]) => f === "note" || (f === "think" ? Object.entries(v).every(([j, e]) => ({ ...THINK_DEFAULT, ...S.ai.think })[j] === e) : f === "depth" || f === "budget" ? +S.ai[f] === v : !!S.ai[f] === v)));
function showPreset() { const p = presetNow(); document.querySelectorAll("#presetSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p)); $("presetLine").textContent = p ? PRESETS[p].note : "Custom: you've changed individual options."; }
function openSettings(tab) {
  S.draftProvider = S.ai.active; renderProv(); renderStrong();
  $("aiRemember").checked = S.ai.remember; $("budget").value = S.ai.budget; document.querySelectorAll("[data-think]").forEach(x => { x.innerHTML = [["off", "Off (fastest)"], ["low", "Low"], ["high", "High"], ["max", "Max (slowest)"]].filter(([v]) => !(v === "off" && x.dataset.think === "workout")).map(([v, n]) => `<option value="${v}">${n}</option>`).join(""); x.value = (v => v === "off" && x.dataset.think === "workout" ? "low" : v)({ ...THINK_DEFAULT, ...S.ai.think }[x.dataset.think]); }); /* Workouts never run with thinking off, so an old "Off" shows as Low, which is what runs. */
  $("reader").checked = S.ai.reader; $("verify").checked = S.ai.verify; $("aiPassages").checked = S.ai.aiPassages; $("relatedSearch").checked = S.ai.relatedSearch; $("splitCards").checked = S.ai.splitCards; document.querySelectorAll("[data-flag]").forEach(x => { x.checked = !!S.ai[x.dataset.flag]; }); $("depth").value = S.ai.depth ?? 3; $("ytKey").value = S.ai.p.youtube?.key || ""; $("callTimes").innerHTML = callTimesHtml(); $("ghToken").value = S.ai.p.github?.key || ""; syncLine(); backupLine(); $("storeLine").textContent = storeOk ? `Your study data takes about ${(storageUsed() / 1048576).toFixed(1)} MB in this device's database, which has room for far more. Offline packs are stored alongside it.` : `This browser won't allow database storage, so study data uses its small store: about ${(storageUsed() / 1048576).toFixed(1)} MB of roughly 5 MB used.`; $("autoPack").checked = !!S.ai.autoPack; $("interleave").checked = !!S.ai.interleave; $("dailyCap").value = S.ai.dailyCap; capLine(); $("price").value = S.ai.price || ""; renderUsage();
  $("pDisc").value = S.discipline; loadPrompt();
  showPreset();
  setStab(tab || "ai"); if (!$("setDlg").open) $("setDlg").showModal();
}
function stabShow(k) { document.querySelector(`.dtabs [data-s="${k}"]`)?.scrollIntoView({ block:"nearest", inline:"center" }); }
async function renderDiag() {
  const logs = (await kv.all("log:")).map(([, v]) => v).reverse(), errs = load("prism_errors", []), mk = load("prism_marking", []);
  const when = t => new Date(t).toLocaleString([], { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" });
  const rs = revlogStats(); $("revlogLine").textContent = rs ? `${rs.all} reviews logged. On the ${rs.n} reviews where FSRS made a prediction, it expected ${Math.round(rs.pred * 100)}% recall and you recalled ${Math.round(rs.got * 100)}%. ${Math.abs(rs.pred - rs.got) < .05 ? "That's a close fit." : rs.got < rs.pred ? "You forget faster than the default weights assume." : "You remember better than the default weights assume."}` : `${load("prism_revlog", []).length} reviews logged. After 10 more, this shows how well the schedule fits your memory.`;
  $("logList").innerHTML = logs.length ? `<p class="small muted">${logs.length} recorded. ${logs.filter(x => !x.ok).length} had a problem.</p>` + logs.slice(0, 25).map(x => `<details class="item"><summary><span class="chip ${x.ok ? "good" : "bad"}">${x.ok ? "OK" : "Problem"}</span> <b>${esc(x.shape || JOB_NAMES[x.job] || x.job)}</b> <span class="small muted">${esc(x.model)}${x.effort ? ", " + esc(x.effort) + " thinking" : ""}, ${(x.ms / 1000).toFixed(1)}s, ${when(x.at)}${x.retry ? ", retry" : ""}</span></summary>
      ${x.error ? `<p class="small sample-tag">${esc(x.error)}</p>` : ""}${(x.problems || []).map(p => `<p class="small sample-tag">${esc(p)}</p>`).join("")}
      <p class="small"><b>Reply</b></p><pre class="logpre">${esc(x.reply || "(empty)")}</pre>
      ${x.thinking ? `<p class="small"><b>Thinking</b></p><pre class="logpre">${esc(x.thinking)}</pre>` : ""}
      <p class="small"><b>Prompt</b></p><pre class="logpre">${esc(x.prompt)}</pre></details>`).join("") : `<p class="small muted">${S.ai.logAI ? "Recording is on. Calls appear here as you study." : "Nothing recorded. Turn recording on, then study as usual."}</p>`;
  $("errList").innerHTML = `${mk.length ? `<p class="small">Marking consistency: papers marked twice differed by ${Math.round(mk.reduce((a, x) => a + Math.abs(x.first - x.second), 0) / mk.length)} points on average, over ${mk.length} check${mk.length === 1 ? "" : "s"}.</p>` : ""}${errs.length ? `<details><summary class="small">${errs.length} recent problem${errs.length === 1 ? "" : "s"}</summary>${errs.slice(0, 20).map(x => `<p class="small"><span class="muted">${when(x.at)}, ${esc(x.where)}:</span> ${esc(x.msg)}</p>`).join("")}</details>` : `<p class="small muted">No problems recorded.</p>`}`;
  $("tuneBox").value = JSON.stringify({ ...TUNE_DEFAULT, ...S.ai.tune }, null, 1);
}
async function diagnostics() {
  const { p, gistId, ...settings } = S.ai, logs = (await kv.all("log:")).map(([, v]) => v);
  return { app:"PRISM", version:APP_VERSION, schema:load("prism_schema", 1), exportedAt:new Date().toISOString(), where:NATIVE ? "Android app" : "browser", userAgent:navigator.userAgent,
    settings:{ ...settings, providers:Object.fromEntries(Object.entries(p || {}).map(([k, v]) => [k, { model:v.model, hasKey:!!v.key }])) }, preset:presetNow() || "custom",
    usage:load("prism_usage", {}), calls:load("prism_calls", []), errors:load("prism_errors", []), scorecard:load("prism_scores", {}), marking:load("prism_marking", []),
    storage:{ smallStoreBytes:storageUsed(), packs:(await packs()).length, papers:(await kv.all("paper:")).length, cacheEntries:Object.keys(CACHE).length },
    counts:{ studied:load("prism_studied", []).length, cards:queue().length, notes:vault().length, exams:load("prism_exams", []).length }, aiLog:logs };
}
/* Plants known errors in a copy of the lecture and counts how many the checks catch. */
async function plantedTest() {
  const l = S.lecture; if (!l || l.aiOnly || !l.source) throw new Error("Open a lecture built from sources first.");
  const copy = JSON.parse(JSON.stringify({ ...l, versions:undefined })), planted = [];
  copy.sections.forEach((x, i) => {
    if (x.fromAI) return; const sents = x.teaching.match(/[^.!?]+[.!?]+\s*/g) || [];
    const ni = sents.findIndex(t => /\b\d{2,4}\b/.test(t));
    if (ni >= 0 && planted.filter(p => p.kind === "number").length < 3) { const made = String(+/\b(\d{2,4})\b/.exec(sents[ni])[1] + 7); sents[ni] = sents[ni].replace(/\b\d{2,4}\b/, made); planted.push({ kind:"number", sec:i, mark:made, text:sents[ni].trim() }); }
    const mi = sents.findIndex((t, j) => j !== ni && / (is|are|was|were|can|will) /.test(t));
    if (mi >= 0 && planted.filter(p => p.kind === "meaning").length < 3) { sents[mi] = sents[mi].replace(/ (is|are|was|were|can|will) /, " $1 not "); planted.push({ kind:"meaning", sec:i, text:sents[mi].trim() }); }
    x.teaching = sents.join(""); x.unfound = []; x.claimIssues = [];
  });
  if (!planted.length) throw new Error("This lecture has nothing suitable to change.");
  factCheck(copy); let aiRan = true;
  try { await claimCheck(copy); } catch { aiRan = false; }
  planted.forEach(p => {
    const x = copy.sections[p.sec], a = norm(p.text);
    p.byFacts = p.kind === "number" ? (x.unfound || []).includes(p.mark) : (x.flips || []).some(f => { const b = norm(f.claim); return a.includes(b) || b.includes(a); });
    p.byClaims = (x.claimIssues || []).some(c => { const b = norm(c.claim); return a.includes(b) || b.includes(a); });
  });
  return { planted, aiRan };
}
function setStab(s) {
  if(s==="study")renderTempoSettings();
  if (s === "models") renderScores();
  if (s === "diag") renderDiag();
  document.querySelectorAll('#setDlg [role=tab]').forEach(b => b.setAttribute("aria-selected", b.dataset.s === s));
  document.querySelectorAll('#setDlg .stack[data-s]').forEach(p => p.hidden = p.dataset.s !== s);
}
const status = (t, ok) => { $("aiStatus").textContent = t; $("aiStatus").className = "status " + (ok ? "ok" : "err"); };
function renderStrong() {
  const st = S.ai.strong || {}, ready = Object.keys(PROVIDERS).filter(id => isReady({ ...provCfg(id), model:provCfg(id).model || "x" }));
  $("strongProv").innerHTML = `<option value="">None</option>` + ready.map(id => `<option value="${id}">${esc(PROVIDERS[id].name)}</option>`).join("");
  $("strongProv").value = ready.includes(st.provider) ? st.provider : "";
  $("strongModel").value = st.model || ""; $("strongModel").disabled = !$("strongProv").value;
  $("strongList").innerHTML = (PROVIDERS[$("strongProv").value]?.models || []).map(m => `<option value="${esc(m)}">`).join("");
}
const pct = ([a, b]) => b ? `${Math.round(a / b * 100)}% (${a}/${b})` : "–";
function renderScores() {
  const all = Object.entries(load("prism_scores", {})).sort((a, b) => b[1].calls - a[1].calls);
  $("scoreRows").innerHTML = all.length ? all.map(([k, m]) => `<tr><td>${esc(k)}</td><td>${m.calls}</td><td>${m.tokens.toLocaleString()}</td><td>${pct(m.lecture)}</td><td>${pct(m.workout)}</td><td>${m.bad}</td><td>${m.stepped}</td><td>${m.dropped}</td><td>${m.votes}</td></tr>`).join("") : `<tr><td colspan="9" class="muted">Results appear here as you use PRISM.</td></tr>`;
}
const getPrompts = () => load("prism_custom_prompts", {});
const discPrompt = k => getPrompts()[k] || DISCIPLINES[k].defaultPrompt;
/* Text before "WORKOUT:" guides teaching. The step-by-step trap recipes after it go only to the workout. */
const discTeach = k => discPrompt(k).split("WORKOUT:")[0].trim();
function loadPrompt() { $("pText").value = discPrompt($("pDisc").value); }

