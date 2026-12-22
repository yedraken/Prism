/* ---------- 2.0: prompts built to share a cached opening ----------
   Providers charge much less for the opening of a prompt they've seen recently: DeepSeek, OpenAI and Gemini do it on their own
   when the opening is byte for byte the same, and Anthropic does it where it's marked. So every call about a lecture now starts
   the same way: house style, then the lecture's sources, then the lecture, and only then the task. The lecture call itself
   starts with the first two, so even it shares an opening with everything after it. CACHE_MARK marks where an opening ends;
   it's removed before sending, except to Anthropic, where it becomes a cache breakpoint. */
const CACHE_MARK = "\u241E", TASK_MARK = "=== TASK ===\n";
const plainPrompt = p => String(p).split(CACHE_MARK).join("");
const taskOf = p => { const s = String(p), i = s.lastIndexOf(TASK_MARK); return i < 0 ? s : s.slice(i + TASK_MARK.length); };
const STUDY_HEAD = () => `${TEACHING_STYLE}\n\nEverything before the task is study material for one student. ${SOURCE_RULE}`;
const sourceBlock = src => `Sources:\n${src || "None. The student gave no sources for this topic."}`;
/* The shared opening for any call about lecture l. Its sources come first and the lecture second, so a change to the lecture
   still leaves the sources cached. */
function studyPrefix(l, withLecture = true) {
  const parts = [`${STUDY_HEAD()}\n\n${sourceBlock(l?.aiOnly ? "" : l?.source)}`];
  if (withLecture && l) parts.push(`\n\nThe lecture the student was taught:\n${lectureText(l)}${(l.coreIdeas || []).length ? `\nCore ideas: ${l.coreIdeas.map(k => k.idea).join(" | ")}` : ""}`);
  return `${parts.join(CACHE_MARK)}${CACHE_MARK}\n\n${TASK_MARK}`;
}
/* Anthropic: each part before a mark becomes a content block that may be cached. */
function anthropicBlocks(prompt) {
  const parts = String(prompt).split(CACHE_MARK), last = parts.length - 1;
  return parts.map((text, i) => ({ type:"text", text:i === last ? `${text}\n\nReply with the JSON object only, with no other text.` : text, ...(i < last && i < 4 ? { cache_control:{ type:"ephemeral" } } : {}) /* A breakpoint caches everything before it, so a short block after a long one still counts. */ })).filter(b => b.text);
}
/* What the provider says it used: real input tokens, how many came from its cache, and output tokens, which include any thinking.
   DeepSeek, OpenAI and Anthropic count thinking inside the output figure. Gemini reports it separately. */
const outputTokens = (meta, text) => meta?.outTok || estTokens(text) + estTokens(meta?.reasoning || ""); // Estimated only when the provider doesn't say.
function noteUsage(meta, u) {
  if (!meta || !u) return;
  const inTok = +u.prompt_tokens || +u.promptTokenCount || ((+u.input_tokens || 0) + (+u.cache_read_input_tokens || 0) + (+u.cache_creation_input_tokens || 0)) || 0;
  const cached = +u.prompt_cache_hit_tokens || +u.prompt_tokens_details?.cached_tokens || +u.cachedContentTokenCount || +u.cache_read_input_tokens || 0;
  const outTok = +u.completion_tokens || ((+u.candidatesTokenCount || 0) + (+u.thoughtsTokenCount || 0)) || +u.output_tokens || 0;
  if (outTok) meta.outTok = Math.max(meta.outTok || 0, outTok);
  if (inTok) meta.inTok = Math.max(meta.inTok || 0, inTok); if (cached) meta.cachedTok = Math.max(meta.cachedTok || 0, cached);
}
