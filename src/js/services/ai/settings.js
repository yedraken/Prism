/* ---------- AI settings ---------- */
function loadAI() {
  const a = load("prism_ai", null) || { active:"gemini", remember:true, budget:24000, reader:true, p:{} };
  // Carry over a key saved by the earlier version.
  const oldKey = localStorage.getItem("prism_apikey");
  if (oldKey) {
    const prov = localStorage.getItem("prism_provider") || "gemini";
    a.active = prov; (a.p[prov] ||= {}).key = oldKey;
    localStorage.removeItem("prism_apikey"); localStorage.removeItem("prism_provider");
  }
  if (!a.flashMoved) { a.flashMoved = true; if (a.strong?.model === "deepseek-v4-pro") a.strong.model = "deepseek-flash"; } // V4.1 Flash replaced Pro as the better model. Happens once, so Pro can still be chosen.
  if (!a.budgetMoved) { a.budgetMoved = true; if (+a.budget === 12000) a.budget = 24000; } // 2.0: 12,000 characters left about one paragraph and a half per source. Once, so a later choice of 12,000 sticks.
  a.verify ??= true;
  if (!a.logMoved) { a.logMoved = true; a.logAI = true; } /* 2.2: replies are recorded by default, so a problem can be traced. Off in Settings, Developer. */
  a.gate ??= true; a.warmup ??= true; a.variants ??= true; a.aiPassages ??= false; a.relatedSearch ??= true; a.screen ??= true; a.visuals ??= true; a.ahead ??= true; a.rewards ??= true; a.splitCards ??= true; a.depth ??= 3; a.level ??= "auto"; a.dailyCap ??= 75; if (!a.capMoved && a.dailyCap === 30) a.dailyCap = 75; a.capMoved = true; // 1.9 raised the default from 30, since tokens, not calls, are the real cost.
  if (!a.thinkMoved) { a.thinkMoved = true; if (a.think?.workout === "off") a.think.workout = "low"; } // Workouts and drill questions now always think a little. a.price ??= 0;
  if (NATIVE?.secureGet) { try { Object.entries(JSON.parse(NATIVE.secureGet() || "{}")).forEach(([k, v]) => { (a.p[k] ||= {}).key = v; }); } catch {} }
  S.ai = a; persistAI();
}
function persistAI() {
  const copy = JSON.parse(JSON.stringify(S.ai));
  if (NATIVE?.secureSet) {
    // In the app, keys go to the Android Keystore and never into web storage.
    const keys = {}; Object.entries(copy.p).forEach(([k, p]) => { if (p.key) keys[k] = p.key; });
    NATIVE.secureSet(copy.remember ? JSON.stringify(keys) : "{}");
    Object.values(copy.p).forEach(p => delete p.key);
  } else if (!copy.remember) Object.values(copy.p).forEach(p => delete p.key);
  save("prism_ai", copy);
}
/* A saved model name like "models/gemini-4-hydrogen" or one with stray spaces still works. An empty one falls back to the provider's default. */
const cleanModel = m => String(m || "").trim().replace(/^models\//, "");
const provCfg = id => {
  const def = PROVIDERS[id], p = S.ai.p[id] || {};
  return { id, def, key: String(p.key || "").trim(), model: cleanModel(p.model) || def.models[0] || "", base: (p.base || def.base || "").trim().replace(/\/+$/, "") };
};
const isReady = c => (c.def.noKey || c.def.optionalKey || c.key) && c.model && (c.def.kind !== "openai" || c.base);

class AIError extends Error {}
/* The provider's own words come first, then what the status usually means. */
function friendly(c, status, msg) {
  const n = c.def.name, said = msg ? `${n} said: "${String(msg).slice(0, 300)}"` : `${n} gave no details`;
  const hint = { 400:"The request wasn't accepted. If this keeps happening, try another model.", 401:"This usually means the key is wrong or has been revoked. Check it in Settings.", 402:"This usually means the account has no credit left.", 403:"This usually means the key isn't allowed to use this model or service. Check it in Settings.", 404:`This usually means the model name is wrong or retired. Check "${c.model}" in Settings.`, 429:"This usually means a rate limit, or no credit or quota left. Wait a moment, check your balance, or switch provider." }[status]
    || (status >= 500 ? "The provider is having trouble. Try again in a minute." : "");
  return `${n} returned an error (${status}). ${said}. ${hint}`.trim();
}
/* Finds the message in any provider's error reply, including Gemini's streamed errors, which come as a list. */
function errorText(text) {
  let d = null; try { d = JSON.parse(text); } catch {}
  if (Array.isArray(d)) d = d.find(x => x?.error) || d[0];
  const m = d?.error?.message || (typeof d?.error === "string" ? d.error : "") || d?.message || d?.detail;
  return String(m || String(text || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200));
}
