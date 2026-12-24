/* A copy of PRISM opened inside the claude.ai artifact viewer can't reach outside sites at all. */
const inArtifactViewer = () => { try { const where = `${location.hostname} ${[...(location.ancestorOrigins || [])].join(" ")}`; return /(?:^|[\s.])claude\.ai\b|claudeusercontent\.com|claudemcpcontent\.com/.test(where); } catch { return false; } };
/* A line that broke, rather than a refusal from the provider, so the same request can be sent again (services/ai/call.js does).
   Android cuts connections when the phone sleeps, saves power or changes between Wi-Fi and mobile data. */
const LINE_BROKE = /socket|connection (?:abort|reset|closed)|software caused|broken pipe|unexpected end of stream|\bEOF|unable to resolve host|unreachable|failed to connect|timed? ?out/i;
const TOO_SLOW = /read timed out|: timeout$/i; // Connected, but nothing came.
function lineLost(c, e) {
  const name = c?.def.name || "The AI", detail = String(e?.message || e || "").slice(0, 200);
  if (TOO_SLOW.test(detail)) return Object.assign(new AIError(`${name} took too long to answer. Try again or use a faster model.`), { quietLine:true, detail });
  return Object.assign(new AIError(`The connection to ${c ? name : "the AI"} dropped. Check your signal, then try again.`), { lost:true, detail });
}
/* Said only when no reply reached the page at all. */
function noResponse(c, url, e) {
  const n = c.def.name; let u = null; try { u = new URL(url); } catch {}
  const local = u && /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)$/.test(u.hostname);
  if (inArtifactViewer()) return new AIError(`This copy of PRISM is open inside the claude.ai artifact viewer, which blocks every connection to outside sites, so ${n} can't be reached from here. Your key isn't the problem. Download prism.html and open it in your browser, or use the Android app.`);
  if (/[^\x20-\x7e]/.test(c.key)) return new AIError(`Your ${n} key contains a character that can't be sent, such as a curly quote or an invisible space. Paste it again in Settings.`);
  if (u && u.protocol === "http:" && location.protocol === "https:" && !local) return new AIError(`${n} is set to ${u.origin}, a plain http address, and this page was opened over https, so the browser blocks it. Use an https address, or open PRISM from a file or the Android app.`);
  if (local || c.def.noKey) return new AIError(`Couldn't reach ${n} at ${c.base}. Check that it's running and allows browser requests: start Ollama with OLLAMA_ORIGINS set to *, or turn on CORS in LM Studio's server settings.${NATIVE ? " On the phone, localhost means the phone itself, so use your computer's network address instead." : ""}`);
  const why = NATIVE ? `The phone couldn't connect (${String(e?.message || "network error").slice(0, 120)}).` : "This is a network or CORS problem: the request got no readable reply.";
  return Object.assign(new AIError(`No reply reached PRISM from ${n}. ${why} Check your connection.${NATIVE ? "" : ` If your connection is fine, ${n} may be refusing requests from web pages, or sending an error without the headers browsers need, which often means a wrong model name ("${c.model}") or key.`}`), NATIVE && LINE_BROKE.test(String(e?.message || "")) ? { lost:!TOO_SLOW.test(e.message), quietLine:TOO_SLOW.test(e.message) } : {});
}
/* In the Android app, Android sends AI requests itself, so browser rules such as CORS never apply.
   Events come back in order: "status" as "code|content-type", then "data" text, then "done", or "error". */
const nativeAI = {};
window.__prismAI = (id, kind, payload) => nativeAI[id]?.(kind, payload);
function nativeFetch(url, o = {}) {
  return new Promise((ok, no) => {
    const id = "ai" + uid(), enc = new TextEncoder(); let ctrl = null, settled = false;
    const fail = e => { delete nativeAI[id]; if (ctrl) { try { ctrl.error(e); } catch {} } else if (!settled) { settled = true; no(e); } };
    nativeAI[id] = (kind, p) => {
      if (kind === "status") { const [code, type] = String(p).split("|"); settled = true; ok(new Response(new ReadableStream({ start(c) { ctrl = c; } }), { status:+code || 502, headers:type ? { "content-type":type } : {} })); }
      else if (kind === "data") { try { ctrl?.enqueue(enc.encode(p)); } catch {} }
      else if (kind === "done") { delete nativeAI[id]; try { ctrl?.close(); } catch {} }
      else fail(new TypeError(p || "Network error"));
    };
    if (o.signal) { if (o.signal.aborted) { fail(new DOMException("Aborted", "AbortError")); return; } o.signal.addEventListener("abort", () => { NATIVE.aiAbort?.(id); fail(new DOMException("Aborted", "AbortError")); }, { once:true }); }
    NATIVE.aiRequest(id, String(url), JSON.stringify(o.headers || {}), o.body || "");
  });
}
/* Every AI request goes out here: through Android when the app's bridge has it, otherwise the browser's fetch. */
function aiFetch(url, ms, opts = {}) {
  if (!NATIVE?.aiRequest) return fetchT(url, ms, opts);
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  if (opts.signal) { if (opts.signal.aborted) c.abort(); else opts.signal.addEventListener("abort", () => c.abort(), { once:true }); }
  return nativeFetch(url, { ...opts, signal:c.signal }).finally(() => clearTimeout(t));
}
async function send(c, url, opts, timeout = 120000) {
  let res;
  try { res = await aiFetch(url, timeout, opts); }
  catch (e) {
    if (opts.signal?.aborted) throw aborted();
    if (e.name === "AbortError") throw Object.assign(new AIError(`${c.def.name} took too long to answer. Try again or use a faster model.`), { quietLine:true });
    throw noResponse(c, url, e);
  }
  const text = res.body?.getReader ? await readSSE(res, () => {}, opts.signal, () => STALL.start, c) : await res.text(); let data = null;
  try { data = JSON.parse(text); } catch {}
  if (!res.ok) throw Object.assign(new AIError(friendly(c, res.status, errorText(text))), { status: res.status });
  return data;
}
function headers(c) {
  if (c.def.kind === "gemini") return { "Content-Type":"application/json", "x-goog-api-key":c.key };
  if (c.def.kind === "anthropic") return { "Content-Type":"application/json", "x-api-key":c.key, "anthropic-version":"2023-06-01", "anthropic-dangerous-direct-browser-access":"true" };
  const h = { "Content-Type":"application/json" };
  if (c.key) h.Authorization = "Bearer " + c.key;
  if (c.id === "openrouter") h["X-Title"] = "PRISM";
  return h;
}
/* DeepSeek thinks hard on every call unless told otherwise, which is the slowest setting.
   off: the prompt plans in its own scratchpad. low: judging or writing from sources. high: the stronger model on important jobs. */
const THINK_DEFAULT = { lecture:"low", workout:"low", check:"low", strong:"high" };
const EFFORTS = ["off", "low", "high", "max"], atLeast = (e, min) => EFFORTS.indexOf(e) < EFFORTS.indexOf(min) ? min : e;
function effortFor(opt = {}) {
  if (opt.job === "quick") return "off"; // A few words of output never need thinking.
  if (opt.job === "judge") return "low";
  const t = { ...THINK_DEFAULT, ...S.ai.think };
  // Application questions need the problem worked forward before the question is written, or the answer key breaks.
  // So these always think a little, and formal, maths and logic topics think hard. Call 1 is cached, so this is paid once.
  if (opt.job === "workout" || opt.job === "repair") { const w = atLeast(t.workout, "low"); return opt.formal ? atLeast(w, "high") : w; }
  // The claim check quotes the source for each problem it reports, which does the work thinking did, in a fraction of the time.
  if (opt.job === "claims") return { off:"off", low:"off", high:"low", max:"high" }[t.check] || "off";
  return t[opt.job] || (opt.strong ? t.strong : t.lecture);
}
/* Gemini 3 and 4 take a thinking level and can't turn thinking off, and Gemini 4 rejects "minimal". Older Gemini models get no thinking setting. */
const geminiLevel = (c, opt) => /^gemini-(?:[3-9]|\d{2})/.test(c.model) ? ({ off:"low", low:"low", medium:"medium", high:"high", max:"high" }[effortFor(opt)] || "low") : "";
/* Thinking shares the output allowance with the reply, so it is kept large enough that thinking can't use it all. */
const GEMINI_MAX_OUT = 32768;
function geminiRequest(c, prompt, opt) {
  const level = geminiLevel(c, opt);
  return { url:`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model)}:streamGenerateContent?alt=sse`,
    body:{ contents:[{ role:"user", parts:[{ text:plainPrompt(prompt) }] }], systemInstruction:{ parts:[{ text:"Reply with one valid JSON object and nothing else." }] },
      generationConfig:{ temperature:level || opt?.temp == null ? 1 : opt.temp, maxOutputTokens:GEMINI_MAX_OUT, responseMimeType:"application/json", ...(level ? { thinkingConfig:{ thinkingLevel:level } } : {}) } } };
}
/* How long a reply may go quiet. Some models think in silence before the first word, so that wait is longer.
   Anything at all arriving, even a keep-alive, starts the clock again. */
const STALL = { start:180000, mid:60000 };
/* Reads a server-sent event stream line by line, including a last line with no newline after it. Returns the raw text too. */
async function readSSE(res, onData, signal, quiet = () => STALL.start, c = null) {
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "", raw = "";
  const line = l => { if (!l.startsWith("data:")) return; const d = l.slice(5).trim(); if (!d || d === "[DONE]") return; let j; try { j = JSON.parse(d); } catch { return; } onData(j); };
  for (;;) {
    if (signal?.aborted) { try { reader.cancel(); } catch {} throw aborted(); }
    let timer; const next = reader.read(), stalled = new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new AIError(`${c?.def.name || "The AI"} stopped sending part way through. Try again.`), { quietLine:true })), quiet()); });
    let step; try { step = await Promise.race([next, stalled]); }
    catch (e) { next.catch(() => {}); try { reader.cancel().catch(() => {}); } catch {} throw signal?.aborted ? aborted() : e instanceof AIError ? e : lineLost(c, e); } // The reply had begun, so this can only be the line.
    finally { clearTimeout(timer); }
    const { done, value } = step; if (done) break;
    const piece = dec.decode(value, { stream:true }); buf += piece; if (raw.length < 4000000) raw += piece;
    const lines = buf.split("\n"); buf = lines.pop(); lines.forEach(line);
  }
  const tail = dec.decode(); buf += tail; if (raw.length < 4000000) raw += tail; // Only the decoder's last bytes are new: the rest of buf is already in raw.
  if (buf) line(buf);
  return raw;
}
/* Gemini's native streaming API, used for every Gemini call. Thought parts are kept out of the reply, and a reply that hit the output limit is marked as cut off. */
async function geminiCall(c, prompt, onText, opt = {}) {
  const { url, body } = geminiRequest(c, prompt, opt);
  let res;
  try { res = await aiFetch(url, 180000, { method:"POST", headers:headers(c), body:JSON.stringify(body), signal:opt.signal }); }
  catch (e) { if (opt.signal?.aborted) throw aborted(); if (e.name === "AbortError") throw Object.assign(new AIError(`${c.def.name} took too long to answer. Try again or lower the thinking level.`), { quietLine:true }); throw noResponse(c, url, e); }
  if (!res.ok) throw Object.assign(new AIError(friendly(c, res.status, errorText(await res.text()))), { status:res.status });
  opt.onStage?.("linked", c);
  let text = "", finish = "", blocked = "", err = null;
  const take = j => {
    if (j?.error) { err = j.error; return; }
    if (j?.promptFeedback?.blockReason) blocked = j.promptFeedback.blockReason;
    if (j?.usageMetadata && opt.meta) noteUsage(opt.meta, j.usageMetadata);
    const cand = j?.candidates?.[0]; if (!cand) return;
    for (const p of cand.content?.parts || []) {
      if (typeof p.text !== "string") continue;
      if (p.thought) { opt.onStage?.("think", c); if (opt.meta) opt.meta.reasoning = (opt.meta.reasoning || "") + p.text; }
      else if (p.text) { text += p.text; onText(text); }
    }
    if (cand.finishReason) finish = cand.finishReason;
  };
  const raw = await readSSE(res, take, opt.signal, () => text ? STALL.mid : STALL.start, c);
  // The stream setting was ignored, and one JSON reply or a list of them came back instead.
  if (!text && !err && /^[[{]/.test(raw.trim())) { try { [].concat(JSON.parse(raw)).forEach(take); } catch {} }
  if (err) throw Object.assign(new AIError(friendly(c, +err.code || 500, err.message)), { status:+err.code || 500 });
  if (finish === "MAX_TOKENS" && opt.meta) opt.meta.cut = true;
  if (!text) {
    if (finish === "MAX_TOKENS") throw new AIError(`${c.def.name} used its whole output allowance on thinking and sent no reply. Try again, or set a lower thinking level in Settings.`);
    if (blocked || /SAFETY|RECITATION|BLOCKLIST|PROHIBITED/.test(finish)) throw new AIError(`Gemini blocked this request (${blocked || finish}). Try different sources.`);
    throw new AIError(`${c.def.name} sent an empty reply${finish ? ` (${finish})` : ""}. Try again.`);
  }
  return text;
}
function thinkFor(c, opt = {}) {
  if (c.id !== "deepseek") return {};
  const e = effortFor(opt);
  return e === "off" ? { thinking:{ type:"disabled" } } : { thinking:{ type:"enabled" }, reasoning_effort:e };
}
async function rawCall(c, prompt, opt) {
  if (c.def.kind === "gemini") return geminiCall(c, prompt, () => {}, opt);
  if (c.def.kind === "anthropic") {
    const d = await send(c, "https://api.anthropic.com/v1/messages", {
      method:"POST", headers:headers(c), signal:opt?.signal,
      body: JSON.stringify({ model:c.model, max_tokens:16000, ...(opt?.temp != null ? { temperature:opt.temp } : {}), messages:[{ role:"user", content:anthropicBlocks(prompt) }] }) });
    if (d.stop_reason === "max_tokens" && opt?.meta) opt.meta.cut = true;
    noteUsage(opt?.meta, d.usage);
    return (d.content || []).filter(p => !p.type || p.type === "text").map(p => p.text || "").join("");
  }
  const body = { model:c.model, messages:[{ role:"user", content:plainPrompt(prompt) }], response_format:{ type:"json_object" }, ...thinkFor(c, opt), ...(opt?.temp != null ? { temperature:opt.temp } : {}) };
  const post = b => send(c, c.base + "/chat/completions", { method:"POST", headers:headers(c), body:JSON.stringify(b), signal:opt?.signal });
  let d;
  try { d = await post(body); }
  catch (e) { // Some servers and models don't support JSON mode.
    if (e.status !== 400 && e.status !== 422) throw e;
    delete body.response_format; delete body.thinking; delete body.reasoning_effort; body.messages[0].content += "\n\nReply with the JSON object only, with no other text.";
    d = await post(body);
  }
  if (opt?.meta) { opt.meta.reasoning = d.choices?.[0]?.message?.reasoning_content || ""; if (d.choices?.[0]?.finish_reason === "length") opt.meta.cut = true; noteUsage(opt.meta, d.usage); }
  return d.choices?.[0]?.message?.content || "";
}
function parseJson(text) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < a) throw new AIError("The model's reply wasn't in the expected format. Try again or switch model.");
  const d = readJson(text); // core/json-fix.js: also saves formulas whose backslashes weren't doubled
  if (!d) throw new AIError("The model's reply was cut off or badly formed. Try again or switch model.");
  return d;
}
