/* Per-model record, kept only in this browser. */
function modelStat(model, fn) {
  if (!model) return;
  const all = load("prism_scores", {}), m = all[model] ||= { calls:0, tokens:0, lecture:[0, 0], workout:[0, 0], bad:0, stepped:0, dropped:0, votes:0 };
  fn(m); save("prism_scores", all);
}
const note = (kind, ok) => { if (S.served) modelStat(S.served, m => { m[kind][1]++; if (ok) m[kind][0]++; }); };
/* What each kind of reply must contain. Checked in one place, so a malformed reply is caught before any feature uses it.
   "list" must be a non-empty list, "text" non-empty words, "number" a number. A "?" means it may be missing. Dotted names check every item. */
const SHAPES = [
  ["lecture", /"coreIdeas":\[/, { sections:"list", "sections.heading":"text", "sections.teaching":"text" }],
  ["cards", /^Write study cards/, { flashcards:"list?", reviewCards:"list?" }],
  ["claims", /strict fact-checker/, { problems:"list?" }],
  ["card check", /^Check these study cards/, { cards:"list?" }],
  ["workout check", /answer key of each workout step/, { steps:"list?" }],
  ["workout", /"stepTitle"/, { challenges:"list", "challenges.question":"text" }],
  ["related titles", /file its material under other titles/, { inside:"list?", around:"list?" }],
  ["source screen", /^Screen these sources/, { sources:"list" }],
  ["gap fill", /sources miss important material/, { sections:"list?" }],
  ["wrong-answer check", /may be wrong\. /, { verdict:"text" }],
  ["question step", /^Teach one curious person/, { answer:"text", key:"text" }],
  ["drawing check", /^Check a diagram someone drew/, { verdict:"text" }],
  ["things to see", /^Suggest what to look up/, { look:"list?" }],
  ["picture choice", /^Choose pictures and videos/, { pictures:"list?", videos:"list?" }],
  ["video moments", /^Find the moments in a video/, { moments:"list?" }],
  ["picture question", /^Answer one question about a picture or video/, { answer:"text" }],
  ["returning case", /^Write one new situation for someone/, { where:"text", material:"text", task:"text", worked:"text" }],
  ["returning reply", /^Reply to someone who met a situation/, { feedback:"text" }],
  ["deeper problem", /^Write one real problem that someone can take apart/, { where:"text", material:"text", task:"text", worked:"text" }],
  ["second look", /^Solve one problem from its own words/, { solution:"text" }],
  ["deeper reply", /^Answer someone who is taking a real problem apart/, { holds:"text?" }],
  ["deeper summary", /^Sum up what someone understands/, { solid:"list?", shaky:"list?" }],
  ["use cases", /^Find places where someone would really use/, { uses:"list", "uses.material":"text", "uses.task":"text" }],
  ["use reply", /^Reply to someone who has just used/, { feedback:"text" }],
  ["question reply", /^Reply to one curious person/, { feedback:"text" }],
  ["student quiz", /^Play a student/, { questions:"list" }]
];
const shapeOf = prompt => { const t = taskOf(prompt); return SHAPES.find(([, when]) => when.test(t)); };
function shapeProblems(shape, v) {
  if (!shape) return []; const out = [], bad = (x, kind) => kind === "list" ? !Array.isArray(x) || !x.length : kind === "text" ? typeof x !== "string" || !x.trim() : !Number.isFinite(+x) || x === "" || x === null;
  Object.entries(shape[2]).forEach(([path, kind]) => {
    const [a, b] = path.split("."), opt = kind.endsWith("?"), k = kind.replace("?", "");
    if (!b) { if (v?.[a] == null ? !opt : bad(v[a], k) && !(opt && Array.isArray(v[a]))) out.push(`"${a}" should be a ${k}`); return; }
    const n = (Array.isArray(v?.[a]) ? v[a] : []).filter(x => bad(x?.[b], k)).length; if (n) out.push(`${n} of "${a}" ${n === 1 ? "has" : "have"} no usable "${b}"`);
  });
  return out;
}
/* Optional record of what was asked and what came back, so prompts can be improved from real replies. Stays on this device. */
function aiLog(entry) {
  if (!S.ai.logAI) return;
  const key = "log:" + String(entry.at).padStart(15, "0") + Math.random().toString(36).slice(2, 5);
  kv.set(key, entry).then(async () => { const all = await kv.all("log:"); for (const [k] of all.slice(0, Math.max(0, all.length - 60))) await kv.del(k); });
}
const aborted = () => Object.assign(new DOMException("Cancelled.", "AbortError"), { quiet:true });
/* The screen stays on while you wait for a reply, because a phone that sleeps cuts the connection. It's let go a little after the
   last reply, since most jobs make several calls in a row. Work done ahead in the background doesn't hold it. */
let awaited = 0, letGo = 0;
function holdScreen(on) {
  awaited += on ? 1 : -1; clearTimeout(letGo);
  if (on) keepAwake(true, "ai"); else if (!awaited) letGo = setTimeout(() => keepAwake(false, "ai"), 5000);
}
/* A request whose line dropped is sent again, up to this many times. */
const LINE = { tries:2, pause:900, offline:60000 };
/* Notices whether PRISM left the screen or the phone went offline while a request was out. */
function watchLine() {
  const off = () => document.hidden || navigator.onLine === false, w = { away:off() }, see = () => { if (off()) w.away = true; };
  document.addEventListener("visibilitychange", see); addEventListener("offline", see);
  w.stop = () => { document.removeEventListener("visibilitychange", see); removeEventListener("offline", see); }; return w;
}
/* Waits until PRISM is on screen and the phone is online, then a moment more, because the signal shows before it works.
   A request sent while the phone is asleep or in another app would only be cut off again. */
function lineBack(signal, tried = 0) {
  return new Promise((ok, no) => {
    let timer = 0; const events = [[document, "visibilitychange"], [window, "online"], [window, "offline"]];
    const end = go => { clearTimeout(timer); events.forEach(([t, k]) => t.removeEventListener(k, look)); signal?.removeEventListener("abort", stop); go(); };
    const stop = () => end(() => no(aborted())), look = () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(() => end(ok), navigator.onLine === false ? LINE.offline : LINE.pause * (tried + 1)); };
    if (signal?.aborted) return no(aborted());
    events.forEach(([t, k]) => t.addEventListener(k, look)); signal?.addEventListener("abort", stop, { once:true }); look();
  });
}
/* opt.strong uses the stronger model if one is set. opt.cfg names an exact model, as the comparison does. */
let activeRequests=0;
async function ai(prompt, opt = {}) {
  const main = provCfg(S.ai.active);
  if (!opt.cfg && !isReady(main)) { openSettings("ai"); throw Object.assign(new Error("Connect an AI provider first."), { quiet:true }); }
  const c = opt.cfg || (opt.strong && strongCfg()) || main;
  const key = hashText(`${c.id}|${c.model}|${c.id === "deepseek" || c.id === "gemini" ? effortFor(opt) : ""}|${prompt}`), hit = opt.fresh ? null : await cacheGet(key);
  const u = usage(); S.lastModel = { id:c.id, model:c.model };
  if (hit) { S.served = null; u.saved++; save("prism_usage", u); renderUsage(); opt.onStage?.("saved", c); return parseJson(hit); }
  if (navigator.onLine === false && !c.def.noKey && !c.def.editBase) throw new Error("You're offline, so the AI can't answer. Your saved packs, Vault and Review still work.");
  const cap = (+S.ai.dailyCap || 0) + (u.cap || 0);
  if (+S.ai.dailyCap && u.calls+activeRequests >= cap) {
    if (opt.background) throw Object.assign(new Error("Skipped because you've reached your daily limit."), { quiet:true, capped:true }); // Never interrupts what you're reading.
    if (!await ask(`You've made ${u.calls+activeRequests} AI calls today including requests in progress, which is your daily limit. Allow 10 more?`, "Allow 10 more")) throw Object.assign(new Error("Stopped at your daily limit."), { quiet:false });
    const granted=usage();
    granted.cap=(granted.cap||0)+10;
    save("prism_usage",granted);
  }
  opt.onStage?.("connect", c);
  let t0 = performance.now(); const meta = opt.meta = {}, shape = shapeOf(prompt), job = opt.job || (opt.strong ? "strong" : "main"), effort = c.id === "deepseek" ? effortFor(opt) : c.id === "gemini" ? geminiLevel(c, opt) : ""; let first = 0, text;
  const record = extra => aiLog({ at:Date.now(), job, shape:shape?.[0] || "", provider:c.id, model:c.model, effort, retry:!!opt._retried, ms:Math.round(performance.now() - t0), first:first ? Math.round(first - t0) : null, prompt, reply:text || "", thinking:(meta.reasoning || "").slice(0, 20000), ...extra });
  const told = e => ({ ok:false, error:[e.message || e, e.detail].filter(Boolean).join(" · ") });
  activeRequests++; if (!opt.background) holdScreen(true);
  try {
    for (let tried = 0; ; tried++) {
      const line = watchLine();
      try {
        text = opt.onText ? await streamCall(c, prompt, t => { if (!first) first = performance.now(); opt.onText(t); }, opt) : await rawCall(c, prompt, opt);
        if (opt.signal?.aborted) throw aborted();
        break;
      } catch (e) {
        // A line that went quiet counts as dropped only if you were away: otherwise the provider is slow, and asking again wouldn't help.
        if (e.name === "AbortError" || opt.signal?.aborted || tried >= LINE.tries || !(e.lost || e.quietLine && line.away)) throw e;
        record({ ...told(e), dropped:tried + 1 }); opt.onStage?.("dropped", c); await lineBack(opt.signal, tried);
        if (!opt.background) toast("The connection dropped, so PRISM is asking again.");
        Object.keys(meta).forEach(k => delete meta[k]); first = 0; t0 = performance.now();
      } finally { line.stop(); }
    }
  } catch (e) { if (e.name !== "AbortError") { record(told(e)); noteError(`AI call (${job})`, told(e).error); } throw e; }
  finally { activeRequests--; if (!opt.background) holdScreen(false); }
  opt.onStage?.("reply", c);
  const inTok = meta.inTok || estTokens(prompt), cachedTok = Math.min(inTok, meta.cachedTok || 0), outTok = outputTokens(meta, text);
  logCall({ at:Date.now(), job, model:c.model, effort, first:first ? Math.round(first - t0) : null, ms:Math.round(performance.now() - t0), inTok, cachedTok, outTok });
  const used = inTok + outTok;
  // Another concurrent request may have completed since this one started.
  const latest=usage();
  latest.calls++; latest.tokens+=used;
  latest.inTok=(latest.inTok||0)+inTok;
  latest.cachedTok=(latest.cachedTok||0)+cachedTok;
  save("prism_usage",latest); renderUsage();
  S.served = c.model; modelStat(c.model, m => { m.calls++; m.tokens += used; });
  const again = () => ai(prompt, { ...opt, strong:true, fresh:true, _retried:true, onText:undefined, job:opt.job === "quick" ? "check" : strongCfg()?.model === c.model || !strongCfg() ? "strong" : opt.job });
  let value;
  try { value = parseJson(text); }
  catch (e0) {
    // Say plainly when the reply stopped at the output limit, rather than calling it badly formed.
    const e = meta.cut ? new AIError(`${c.def.name}'s reply was cut off at its output limit before the JSON was finished. Try again, or use a lower thinking level or a shorter source budget.`) : e0;
    modelStat(c.model, m => { m.bad++; }); record({ ok:false, error:e.message });
    const up = strongCfg();
    // One more try, on the stronger model if there is one. A reply that hit the output limit would only hit it again on the same model.
    if (!opt.noRetry && !opt.cfg && !opt._retried && (!meta.cut || (up && up.model !== c.model))) { modelStat(c.model, m => { m.stepped++; }); return again(); }
    throw e;
  }
  const problems = shapeProblems(shape, value); record({ ok:!problems.length, problems });
  if (problems.length) { // One more try with more thinking. If that fails too, the feature's own checks decide what to do.
    modelStat(c.model, m => { m.bad++; }); noteError(`AI reply (${shape[0]})`, problems.join("; "));
    if (!opt.noRetry && !opt.cfg && !opt._retried) { modelStat(c.model, m => { m.stepped++; }); try { return await again(); } catch (e) { if (e.name === "AbortError") throw e; } }
    return value;
  }
  cachePut(key, text); return value;
}
/* Shows text as it arrives. If the provider can't stream, it falls back to a normal request before anything is charged. */
async function streamCall(c, prompt, onText, opt) {
  if (c.def.kind === "gemini") return geminiCall(c, prompt, onText, opt);
  if (NATIVE && !NATIVE.aiRequest && !NATIVE.httpStream) return rawCall(c, prompt, opt);
  let url, body, pick;
  if (c.def.kind === "anthropic") {
    url = "https://api.anthropic.com/v1/messages";
    body = { model:c.model, max_tokens:16000, stream:true, ...(opt?.temp != null ? { temperature:opt.temp } : {}), messages:[{ role:"user", content:anthropicBlocks(prompt) }] };
    pick = d => d.type === "content_block_delta" ? d.delta?.text || "" : "";
  } else {
    url = c.base + "/chat/completions";
    body = { model:c.model, stream:true, ...(["deepseek", "openai"].includes(c.id) ? { stream_options:{ include_usage:true } } : {}), messages:[{ role:"user", content:plainPrompt(prompt) }], response_format:{ type:"json_object" }, ...thinkFor(c, opt), ...(opt?.temp != null ? { temperature:opt.temp } : {}) };
    pick = d => d.choices?.[0]?.delta?.content || "";
  }
  let res;
  try { res = await aiFetch(url, 180000, { method:"POST", headers:headers(c), body:JSON.stringify(body), stream:true, signal:opt?.signal }); }
  catch (e) { if (opt?.signal?.aborted) throw aborted(); const why = noResponse(c, url, e); if (why.lost) throw why; return rawCall(c, prompt, opt); } // Some servers refuse streaming from a page. A normal request gives the real reason if it fails too.
  if (!res.ok || !res.body) {
    if (res.status === 400 || res.status === 422 || !res.body) return rawCall(c, prompt, opt);
    throw Object.assign(new AIError(friendly(c, res.status, errorText(await res.text()))), { status:res.status });
  }
  opt?.onStage?.("linked", c);
  let text = "", err = null;
  const raw = await readSSE(res, j => {
    if (j.type === "error" || (j.error && !j.choices)) { err = j.error || j; return; }
    if (opt?.meta) noteUsage(opt.meta, j.usage || j.message?.usage); // The last chunk, or Anthropic's start and end events.
    if (j.choices?.[0]?.delta?.reasoning_content) { opt?.onStage?.("think", c); if (opt?.meta) opt.meta.reasoning = (opt.meta.reasoning || "") + j.choices[0].delta.reasoning_content; }
    if (j.choices?.[0]?.finish_reason === "length" || j.delta?.stop_reason === "max_tokens") { if (opt?.meta) opt.meta.cut = true; }
    const piece = pick(j); if (piece) { text += piece; onText(text); }
  }, opt?.signal, () => text ? STALL.mid : STALL.start, c);
  if (err && !text) throw new AIError(friendly(c, +err.code || 500, err.message || err.type));
  if (text) return text;
  // The provider ignored streaming and sent a normal reply. Read it, because asking again would be charged twice.
  try {
    const d = JSON.parse(raw);
    text = d.choices?.[0]?.message?.content || (d.content || []).map(p => p.text || "").join("") || (d.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
  } catch {}
  if (!text) throw new AIError(`${c.def.name} sent an empty reply. Try again.`);
  return text;
}
async function listModels(c) {
  if (c.def.kind === "gemini") {
    const d = await send(c, "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers:headers(c) }, 15000);
    return (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => m.name.replace(/^models\//, "")).filter(m => !/embedding|aqa|image|tts|live|robotics/i.test(m));
  }
  if (c.def.kind === "anthropic") {
    const d = await send(c, "https://api.anthropic.com/v1/models?limit=100", { headers:headers(c) }, 15000);
    return (d.data || []).map(m => m.id);
  }
  const d = await send(c, c.base + "/models", { headers:headers(c) }, 15000);
  return (d.data || []).map(m => m.id).filter(m => !/embed|tts|whisper|moderation|realtime|transcri|dall-e|sora|gpt-image|audio/i.test(m)).sort();
}


/* The daily limit field. While typing, only a whole number is taken, so clearing the box to type a new one never switches the
   limit off. When you leave the box, it shows what was saved: a number from 1 to 999, or 0 for no limit. */
const CAP_MAX = 999;
function setDailyCap(raw, final) {
  const v = String(raw ?? "").trim(), n = /^\d+$/.test(v) ? Math.min(CAP_MAX, parseInt(v, 10)) : /^(off|none|no limit)$/i.test(v) ? 0 : null;
  if (n !== null) { S.ai.dailyCap = n; persistAI(); }
  if (final) { const el = $("dailyCap"); if (el) el.value = S.ai.dailyCap; if (n === null) toast(`Kept your limit of ${S.ai.dailyCap || "no limit"}. Type a whole number, or 0 for no limit.`); capLine(); }
}
function capLine() { const el = $("capLine"); if (!el) return; const u = usage(), cap = +S.ai.dailyCap; el.textContent = cap ? `${u.calls} of ${cap} used today${u.cap ? `, plus ${u.cap} you allowed` : ""}. Resets at midnight.` : `No daily limit. ${u.calls} call${u.calls === 1 ? "" : "s"} today.`; }
