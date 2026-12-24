/* ---------- One flashcard ----------
   A card is a front and a back. The good ones are also of a kind, with a line on why the answer is right:
   case  a small real situation            slip   someone's mistake to find       pick  look-alike ideas to choose between
   gap   the deciding word left out        why    the reason behind something     change  one condition altered       name  an idea to put a name to */
const FLASH_KINDS = { case:["Real case", "◎"], slip:["Spot the slip", "≠"], pick:["Which is it?", "⇄"], gap:["Fill the gap", "＿"], why:["Why?", "?"], change:["What if?", "↻"], name:["Name it", "✎"] };
const FLASH_GAP = /_{3,}/, flashWords = t => String(t || "").trim().split(/\s+/).filter(Boolean).length;
/* A yes or no can be guessed half the time, so the reason has to come with it. */
function flashAsksWhy(front, back) {
  return /^(?:is|are|was|were|does|do|did|can|could|will|would|should|has|have|must|if)\b[^?]*\?$/i.test(front) && /^(?:yes|no|true|false|valid|invalid)\b/i.test(back) && flashWords(back) > 3 && !/\bwhy\b|\bjustify\b|\breason\b|\bgive\b|\bwhat\b|\bwhich\b|\bhow\b/i.test(front) ? `${front} Why?` : front;
}
/* Reads a card from the AI or from storage. Null if it isn't usable by itself. Reading one twice changes nothing. */
function readFlash(x) {
  const text = v => typeof v === "string" ? v.trim() : "", back = text(x?.back); let front = text(x?.stem) || text(x?.front), kind = Object.hasOwn(FLASH_KINDS, x?.kind) ? x.kind : "";
  if (!front || !back || norm(front) === norm(back) && front === back || !norm(front + back)) return null;
  if (/\b(?:the passage|passage \d|(?:the|a) (?:student|answer|response) (?:should|must|needs? to|ha[sd] to|explains?|states?|identif\w+|recogni[sz]es?|demonstrates?)|award marks|accept any|any defensible|full credit|marking scheme|the excerpt|this section)\b/i.test(front + " " + back)) return null;
  const gaps = front.split(FLASH_GAP).length - 1; if (kind === "gap" && gaps !== 1) kind = ""; else if (!kind && gaps === 1) kind = "gap";
  if (kind === "gap" && flashWords(back) > 12) return null;
  if (flashWords(front) > (kind ? 48 : 24) || flashWords(back) > 40) return null;
  // The answer sitting in its own question. A choice shows it on purpose.
  if (kind !== "pick" && flashWords(back) > (kind === "gap" ? 1 : 3) && norm(front).includes(norm(back))) return null;
  const out = { front, back }; if (!kind) { out.front = flashAsksWhy(front, back); } else out.kind = kind;
  if (kind === "pick") {
    const options = [...new Set((Array.isArray(x.options) ? x.options : []).map(text).filter(Boolean))], at = options.findIndex(o => o === back || norm(o) && norm(o) === norm(back));
    if (options.length < 2 || options.length > 4 || at < 0 || options.some(o => flashWords(o) > 20)) return null;
    out.back = options[at]; const place = o => mixText(front + "|" + o); out.options = options.sort((a, b) => place(a) - place(b) || (a < b ? -1 : 1)); // So the right one isn't always where the AI put it.
  }
  const why = text(x.why); if (why && flashWords(why) <= 40 && norm(why) !== norm(back)) out.why = why;
  return out;
}
/* For places that only show words: a choice lists its options in the question. */
const flashText = f => f.options ? `${f.stem || f.front} ${f.options.join(" / ")}` : f.stem || f.front;
const dressFlash = f => f && { ...f, stem:f.stem || f.front, front:flashText(f) };
/* A term's meaning makes a better question than its name does: the name is what has to come to mind. Not if the meaning gives it away. */
function nameFlash(term, meaning) {
  const t = String(term || "").trim(), m = String(meaning || "").trim(), said = new Set(norm(m).split(" ").map(stem2));
  if (!norm(t) || flashWords(m) < 5 || flashWords(m) > 40 || norm(t).split(" ").some(w => w.length > 3 && said.has(stem2(w)))) return null;
  return readFlash({ kind:"name", front:`What is this called? ${m}`, back:t });
}
const flashPlain = c => c.kind === "fact" && !readFlash(c.fresh)?.kind && !(c.flash && readFlash(c.flash)?.kind);
/* How often a card has been missed since it was last rewritten. */
const flashSlips = (c, log) => log.filter(r => r.c === String(c.id) && r.g === 1 && r.at > (c.freshAt || 0)).length;
