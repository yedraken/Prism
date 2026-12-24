/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
/* ---------- Storage (2.0) ----------
   Study data lives in IndexedDB, which has no 5 MB limit. A copy is held in memory as JSON text, so load() and save() stay instant
   and work as before: every load returns a fresh copy. Writes go to IndexedDB straight after, batched into one transaction.
   A few small settings stay in localStorage, because they're needed before anything else and are never large.
   On the first start after the update, everything in localStorage is copied across, a snapshot of it is kept in IndexedDB as
   "backup_v1_snapshot", and only then is the old copy removed. If IndexedDB can't be used at all, PRISM falls back to localStorage. */
const LOCAL_KEYS = new Set(["prism_ai", "prism_theme", "prism_usage", "prism_schema", "prism_watch_at", "prism_errors", "prism_calls", "prism_apikey", "prism_provider"]);
const DB_NAME = "prism", DB_VERSION = 3, MEM = new Map(), dirty = new Set();
let storeOk = false, dbPromise = null, flushTimer = 0;
const inStore = k => storeOk && String(k).startsWith("prism_") && !LOCAL_KEYS.has(k);
function openDb() {
  return dbPromise ||= new Promise((ok, no) => {
    let open; try { open = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { return no(e); }
    open.onupgradeneeded = () => { const db = open.result; ["packs", "kv", "data"].forEach(n => { if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, n === "packs" ? { keyPath:"key" } : undefined); }); };
    open.onerror = () => no(open.error || new Error("This browser won't allow offline storage."));
    open.onblocked = () => no(new Error("Close PRISM in your other tabs, then reload."));
    open.onsuccess = () => { const db = open.result; db.onversionchange = () => { db.close(); dbPromise = null; }; ok(db); };
  }).catch(e => { dbPromise = null; throw e; });
}
const load = (k, d) => {
  try { const v = inStore(k) ? MEM.get(k) : localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; }
};
/* Writes waiting to reach IndexedDB go in one transaction. */
async function flushStore() {
  clearTimeout(flushTimer); flushTimer = 0; if (!dirty.size) return;
  const keys = [...dirty]; dirty.clear();
  try { const db = await openDb(); await new Promise((ok, no) => { const tx = db.transaction("data", "readwrite"), st = tx.objectStore("data"); keys.forEach(k => MEM.has(k) ? st.put(MEM.get(k), k) : st.delete(k)); tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); }
  catch (e) { keys.forEach(k => dirty.add(k)); noteError("storage", e); toast("Your study data couldn't be saved to this device's storage. It's kept while PRISM is open: download a backup to be safe.", true); }
}
const queueFlush = () => { if (!flushTimer) flushTimer = setTimeout(flushStore, 0); };
addEventListener("pagehide", () => { flushStore(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) flushStore(); });
/* Deletes a stored item wherever it lives. */
function drop(k) { if (inStore(k)) { MEM.delete(k); dirty.add(k); queueFlush(); } try { localStorage.removeItem(k); } catch {} }
const storedKeys = () => [...new Set([...MEM.keys(), ...Object.keys(localStorage).filter(k => k.startsWith("prism_"))])];
/* Loads everything into memory, then moves anything still in localStorage across. */
const storeReady = (async () => {
  try {
    const db = await openDb();
    const [keys, vals] = await Promise.all(["getAllKeys", "getAll"].map(m => new Promise((ok, no) => { const r = db.transaction("data").objectStore("data")[m](); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })));
    keys.forEach((k, i) => MEM.set(k, vals[i]));
    const legacy = Object.keys(localStorage).filter(k => k.startsWith("prism_") && !LOCAL_KEYS.has(k));
    if (legacy.length) {
      const snap = Object.fromEntries(legacy.map(k => [k, localStorage.getItem(k)]));
      // localStorage wins: it holds anything an older version wrote since.
      await new Promise((ok, no) => { const tx = db.transaction(["data", "kv"], "readwrite"), st = tx.objectStore("data"), kvs = tx.objectStore("kv");
        const g = kvs.get("backup_v1_snapshot"); g.onsuccess = () => { if (!g.result) kvs.put({ at:Date.now(), app:APP_VERSION, data:snap }, "backup_v1_snapshot"); };
        legacy.forEach(k => { MEM.set(k, snap[k]); st.put(snap[k], k); }); tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
      legacy.forEach(k => { try { localStorage.removeItem(k); } catch {} }); // Only once the copy is safely written.
    }
    storeOk = true;
    navigator.storage?.persist?.().catch(() => {}); // Asks the browser not to clear it under storage pressure.
  } catch (e) { storeOk = false; noteError("storage", `IndexedDB unavailable, using localStorage: ${e?.message || e}`); }
})();
const APP_VERSION = "4.10.0";
/* A short record of things that went wrong quietly, for the diagnostics file. Never includes keys. */
function noteError(where, e) {
  try { const list = JSON.parse(localStorage.getItem("prism_errors") || "[]"); list.unshift({ at:Date.now(), where, msg:String(e?.message || e).slice(0, 500) }); localStorage.setItem("prism_errors", JSON.stringify(list.slice(0, 50))); } catch {}
}
/* Says where it happened: the line in the app, and the functions that led there. */
const stackTop = e => String(e?.stack || "").split("\n").map(x => x.trim().replace(/^at /, "").replace(/\(?(?:file|https?|content):[^\s)]*\/([^\/\s):]+)/, "$1").replace(/\)$/, "")).filter(x => x && !/^(?:\w*Error|InternalError)\b/.test(x)).slice(0, 4).join(" < ");
addEventListener("error", e => noteError("page", `${e.message} · line ${e.lineno || "?"}:${e.colno || "?"}${stackTop(e.error) ? " · " + stackTop(e.error) : ""}`));
addEventListener("unhandledrejection", e => { if (!e.reason?.quiet) noteError("background", `${e.reason?.message || e.reason}${stackTop(e.reason) ? " · " + stackTop(e.reason) : ""}`); });
const tune = k => { const v = S.ai?.tune?.[k]; return Number.isFinite(+v) && v !== null && v !== "" ? +v : TUNE_DEFAULT[k]; };
function save(k, v) {
  const text = JSON.stringify(v);
  if (inStore(k)) { if (text === undefined) drop(k); else { MEM.set(k, text); dirty.add(k); queueFlush(); } return true; }
  for (let step = 0; step < 3; step++) {
    try { localStorage.setItem(k, text); return true; }
    catch { if (!freeSpace(k, step)) break; }
  }
  toast("Browser storage is full, so that wasn't saved. Delete some Vault notes or download a backup.", true); return false;
}
/* When storage is full, the AI cache goes first, then the long text kept of older lectures. Study records stay. */
function freeSpace(k, step) {
  try {
    if (step === 0) { ["prism_cache", "prism_calls"].forEach(x => { try { localStorage.removeItem(x); } catch {} }); return true; }
    if (step === 1) { tidyBodies(); if (k !== "prism_errors") localStorage.removeItem("prism_errors"); const st = load("prism_studied", []); st.forEach(x => delete x.material); localStorage.setItem("prism_studied", JSON.stringify(st)); return true; }
  } catch {}
  return false;
}
function storageUsed() { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || "").length; } } catch {} MEM.forEach((v, k) => { n += k.length + String(v || "").length; }); return n * 2; }
function toast(msg, err) {
  const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
  $("toasts").append(t); setTimeout(() => t.remove(), err ? 8000 : 4000);
}
function ask(text, yes) {
  return new Promise(res => {
    const d = $("askDlg"); $("askText").textContent = text; $("askYes").textContent = yes;
    const done = v => { d.close(); res(v); };
    $("askYes").onclick = () => done(true); $("askNo").onclick = () => done(false); d.oncancel = () => res(false);
    d.showModal();
  });
}
async function busy(btn, label, fn) {
  const old = btn.textContent; btn.textContent = label; btn.disabled = true;
  try { return await fn(); }
  catch (e) { if (!e.quiet) toast(e.message, true); }
  finally { btn.textContent = old; btn.disabled = false; }
}
const scriptCache = {};
/* The app ships copies of these libraries, so the graph and PDFs work offline. Anything missing comes from the CDN. */
function addScript(src) {
  return new Promise((ok, no) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = no; document.head.append(el); });
}
function loadScript(url, global) {
  if (window[global]) return Promise.resolve();
  return scriptCache[url] ||= (async () => {
    if (window.PrismNative) { try { await addScript("vendor/" + url.split("/").pop()); scriptCache.local = true; return; } catch {} }
    try { await addScript(url); }
    catch { delete scriptCache[url]; throw new Error(navigator.onLine === false ? "That needs a library that isn't saved on this device. Connect to the internet once and try again." : "A required library couldn't load. Check your internet connection."); }
  })();
}
async function fetchT(url, ms = 7000, opts = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  if (opts.signal) { if (opts.signal.aborted) c.abort(); else opts.signal.addEventListener("abort", () => c.abort(), { once:true }); } // Lets a Cancel button stop it too.
  try { return await fetch(url, { ...opts, signal: c.signal }); } finally { clearTimeout(t); }
}
const download = (name, text, type) => {
  if (window.PrismNative) return window.PrismNative.saveFile(name, type, text);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

/* ---------- Android app bridge. Absent on the website. ---------- */
const NATIVE = window.PrismNative || null;
/* Keeps the screen on while a long AI call runs: a phone that sleeps mid-request drops the connection. */
const awakeFor = new Set(); // Who needs it on. It goes off when nobody does.
function keepAwake(on, who = "build") {
  if (on) awakeFor.add(who); else awakeFor.delete(who); on = awakeFor.size > 0;
  try {
    if (NATIVE?.keepAwake) return NATIVE.keepAwake(on);
    if (on && navigator.wakeLock && !S.wake) navigator.wakeLock.request("screen").then(l => { if (!awakeFor.size) return l.release(); S.wake = l; l.addEventListener("release", () => { if (S.wake === l) S.wake = null; }); }).catch(() => {});
    if (!on && S.wake) { S.wake.release().catch(() => {}); S.wake = null; }
  } catch {}
}
if (NATIVE) {
  document.documentElement.classList.add("app");
  const waiting = {};
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  window.__prismHead = (id, status) => {
    const w = waiting[id]; if (!w) return;
    w.ok(new Response(new ReadableStream({ start(c) { w.ctrl = c; } }), { status }));
  };
  window.__prismChunk = (id, b64) => waiting[id]?.ctrl?.enqueue(bytes(b64));
  window.__prismEnd = id => { waiting[id]?.ctrl?.close(); delete waiting[id]; };
  window.__prismHttp = (id, status, b64, err) => {
    const w = waiting[id]; if (!w) return; delete waiting[id];
    if (w.ctrl) return w.ctrl.error(new TypeError(err || "Network error"));
    if (status === 0) return w.no(new TypeError(err || "Network error"));
    w.ok(new Response([204, 205, 304].includes(status) ? null : bytes(b64), { status }));
  };
  window.fetch = (url, o = {}) => new Promise((ok, no) => {
    const id = uid(); waiting[id] = { ok, no };
    o.signal?.addEventListener("abort", () => { delete waiting[id]; no(new DOMException("Aborted", "AbortError")); });
    (o.stream && NATIVE.httpStream ? NATIVE.httpStream : NATIVE.http).call(NATIVE, id, String(url), o.method || "GET", JSON.stringify(o.headers || {}), o.body || "");
  });
}

/* ---------- State ---------- */
let session = {}; // Read once storage is ready.
const sessionState = session => ({
  discipline: DISCIPLINES[session.discipline] ? session.discipline : "philosophy",
  mode: session.mode || "oxford", red: session.red || null, preMap: session.preMap || null, bridges: session.bridges || [], forTarget: session.forTarget || null, seriesOffer: session.seriesOffer || null, seriesCtx: session.seriesCtx || null,
  searchTerms: session.searchTerms || null, cartFor: session.cartFor || null, sideTopic: session.sideTopic || "", cartridge: session.cartridge || null, answers: session.answers || [], isSample: !!session.isSample, quality: session.quality || "", lecture: session.lecture || null, returnKey: session.returnKey || null, view: session.view || "lecture"
});
const S = {
  ...sessionState({}), pane: "sources",
  cards: [], visuals: [], pinIdx: null, pinPending: null, pinHide: false,
  dirHandle: null, cy: null, picked: [], calls: 0, lastBox: "notes", settingsTab: "ai", ai: null, draftProvider: null
};
function saveSession() {
  save("prism_session", { discipline:S.discipline, mode:S.mode, cartridge:S.cartridge, answers:S.answers, isSample:S.isSample, quality:S.quality, lecture:S.lecture ? { ...S.lecture, cards:undefined } : null, searchTerms:S.searchTerms, cartFor:S.cartFor, sideTopic:S.sideTopic, returnKey:S.returnKey, view:S.view, topic:$("topic").value, notes:$("notes").value, tab:S.tab, red:S.red || null, preMap:S.preMap || null, bridges:S.bridges || [], forTarget:S.forTarget || null, seriesOffer:S.seriesOffer || null, seriesCtx:S.seriesCtx || null });
}

