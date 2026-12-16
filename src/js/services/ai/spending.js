/* ---------- Spending controls ---------- */
const CACHE_KEY = "prism_cache", CACHE_MAX = 60;
const hashText = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
const estTokens = t => Math.ceil(String(t).length / 4);
/* The day is your local day, so the count resets at your midnight, not at midnight in London. */
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function usage() {
  const today = localDay(), u = load("prism_usage", {});
  return u.day === today ? u : { day:today, calls:0, tokens:0, saved:0, cap:0 };
}
async function cacheGet(k) { await cacheReady; return CACHE[k]?.text; }
function cachePut(k, text) {
  if (text.length > 60000) return;
  CACHE[k] = { text, at:Date.now() };
  Object.entries(CACHE).sort((a, b) => b[1].at - a[1].at).slice(CACHE_MAX).forEach(([x]) => delete CACHE[x]);
  kv.set("cache", CACHE);
}
function renderUsage() {
  const u = usage(); $("nCalls").textContent = u.calls; $("nTokens").textContent = u.tokens >= 1000 ? Math.round(u.tokens / 1000) + "k" : u.tokens;
  const cost = u.tokens / 1e6 * (+S.ai.price || 0);
  capLine(); $("usageLine").textContent = `Today: ${u.calls} AI call${u.calls === 1 ? "" : "s"}, about ${u.tokens.toLocaleString()} tokens${S.ai.price ? `, roughly ${cost.toFixed(3)} in your currency` : ""}. ${u.saved} repeat request${u.saved === 1 ? "" : "s"} answered without a call.${u.cachedTok ? ` ${Math.round(u.cachedTok / Math.max(1, u.inTok) * 100)}% of the text sent was read from your provider's cache, which is billed at a fraction of the price.` : ""}`;
}
function strongCfg() {
  const st = S.ai.strong; if (!st?.provider || !st.model) return null;
  const c = { ...provCfg(st.provider), model:cleanModel(st.model) };
  return isReady(c) ? c : null;
}
