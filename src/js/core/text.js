const STOP = new Set("about above after again against their there these those which while would could should being between through under other another where when what with from into that this have will than then them they your you for and are was were the how why does did not its also more most some such only over very been both each few many much own same".split(" "));
const GENERIC = new Set("explain describe discuss analyze analyse evaluate compare consider concept concepts topic student students answer question identify example examples important importance significance overall general specific provide reason reasons using based given think would might change changes effect effects understand argument explanation key main".split(" "));
const norm = t => String(t ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const topicWords = t => norm(t).split(" ").filter(w => w.length > 3 && !STOP.has(w));
/* True when text mentions the topic. Short topics need all their words, longer ones most of them. */
function onTopic(text, topic) {
  const need = topicWords(topic); if (!need.length) return true;
  // Whole words only, so "roses" doesn't match "arose" and "tension" doesn't match "extension".
  const words = new Set(norm(text).split(" ")), list = [...words], hits = need.filter(w => { const st = w.slice(0, Math.max(4, w.length - 3)); return words.has(w) || list.some(x => x.startsWith(st)); }).length;
  return hits >= Math.ceil(need.length * .6);
}
const niceBadge = b => String(b).toLowerCase().replace(/(^|[\s/(])(\S)/g, (m, a, c) => a + c.toUpperCase()).replace(/\b(Pdf|Ncbi|Doaj)\b/g, m => m.toUpperCase()).replace(/\s·\s/, ": ");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function safeUrl(u) { return /^(https?:|data:image\/)/i.test(u || "") ? u : ""; }
/* Long sources are cut to their most useful passages, in the source's own words, so quotes still check out.
   This is keyword scoring on this device, with no AI call. */
/* Splits a long paragraph after sentence ends, in one pass. A pattern did this before, and a long paragraph
   with no full stops could overflow the browser's stack. */
function sentences(p) {
  const out = []; let from = 0;
  for (let i = 0; i < p.length; i++) {
    if (!".!?".includes(p[i])) continue;
    while (i + 1 < p.length && ".!?\"')]".includes(p[i + 1])) i++;
    while (i + 1 < p.length && /\s/.test(p[i + 1])) i++;
    out.push(p.slice(from, i + 1)); from = i + 1;
  }
  if (from < p.length) out.push(p.slice(from));
  return out;
}
const stem1 = w => { const r = w.replace(/(?:isation|ization|ational|fulness|iveness|ations|ation|ments|ment|ness|ities|ity|isms|ism|ists|ist|ians|ian|ically|ical|ings|ing|edly|ed|ies|es|ly|al|s)$/, ""); return r.length >= 3 ? r : w; };
const stem2 = w => stem1(stem1(w));
const stemsOf = terms => [...new Set(terms.flatMap(topicWords).map(stem2))].filter(w => w.length >= 3);
/* A step is anchored when it holds a figure, a quotation or a proper name that doesn't just start a sentence. */
const anchored = t => /\d/.test(t) || /["“‘][^"”’]{6,}["”’]/.test(t) || /(?<![.!?:]\s|^|\n)\b[A-Z][a-z]{2,}/.test(String(t).trim());
const contentWords = t => [...new Set(norm(t).split(" ").filter(w => w.length > 4 && !STOP.has(w) && !GENERIC.has(w)))];
const hashText = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length; };
/* The same text always gives the same number, and texts a letter apart give numbers nowhere near each other. For shuffles that hold still. */
const mixText = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.codePointAt(0), 16777619); h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
