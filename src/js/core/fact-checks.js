/* ---------- Accuracy checks ---------- */
const plain = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/(\d),(?=\d)/g, "$1");
function factsIn(text) {
  // Sentences that set up an example ("Suppose a car travels 20 m/s") use made-up numbers, so they aren't checked.
  const t = String(text).split(/(?<=[.!?])\s+/).filter(x => !/^(suppose|imagine|for example|for instance|say|e\.g\.|if (?:a|an|we|you|the)\b)/i.test(x.trim())).join(" ").replace(/(\d),(?=\d)/g, "$1");
  const nums = (t.match(/\d+(?:\.\d+)?/g) || []).filter(n => n.includes(".") || +n > 12);
  const tagged = t.match(/\b(?:type|stage|phase|grade|class|factor|level|step|cranial nerve|cn|dsm|lead|schedule|tier|category|chapter|article)[\s-]?(?:\d{1,2}|[ivx]{1,4})(?![\w])/gi) || [];
  const codes = t.match(/\b[A-Z]\d{1,2}\b/g) || [];
  const units = t.match(/\b\d+(?:\.\d+)?\s?(?:%|mg|mcg|µg|kg|g|ml|mmol|mol|mm|cm|km|m\/s|hz|°c|°f|years?|days?|hours?)(?![a-z])/gi) || [];
  const names = (t.match(/(?<=[\p{Ll}\d,;:)] )\p{Lu}[\p{L}'’-]+(?: \p{Lu}[\p{L}'’-]+)*/gu) || []).map(n => n.replace(/['’]s?$/, ""));
  return [...new Set([...nums, ...tagged, ...codes, ...units, ...names])];
}
const squash = t => plain(t).replace(/[\s()\[\]-]+/g, "");
const factFound = (f, hay, flat = squash(hay)) => /\d/.test(f) && /[a-z%°µ]/i.test(f) ? flat.includes(squash(f)) : /^\d/.test(f) ? new RegExp(`(^|[^\\d.])${f.replace(".", "\\.")}($|[^\\d])`).test(hay) : hay.includes(plain(f.split(" ").pop()));
const factsMissing = (text, source, skip = "") => { const hay = plain(source), own = plain(skip), flat = squash(source), flatOwn = squash(skip); return factsIn(text).filter(f => !factFound(f, hay, flat) && !factFound(f, own, flatOwn)); };
/* Numbers, dates and names must appear in the sources. Takes no AI call. */
/* A figure worked out from two source figures, such as the gap between two measurements, isn't missing from the sources. */
function derived(f, text, hay) {
  const v = parseFloat(f); if (!/^\d/.test(f) || !Number.isFinite(v) || v === 0) return false;
  const have = [...new Set((String(text).replace(/(\d),(?=\d)/g, "$1").match(/\d+(?:\.\d+)?/g) || []).filter(n => factFound(n, hay)))].map(Number).slice(0, 14), near = x => Math.abs(x - v) <= Math.max(.051, Math.abs(v) * .03);
  return have.some(a => have.some(b => a !== b && (near(Math.abs(a - b)) || near(a * b) || near(a / b) || near(Math.abs(a - b) / b * 100) || near(a / b * 100))));
}
function factCheck(l) {
  if (l.aiOnly || !l.source) return;
  const hay = plain(l.source), srcQ = quantities(l.source), srcCounts = countsIn(l.source), srcSents = flipIndex(l.source);
  (l.sections || []).forEach(x => {
    if (x.fromAI) { x.unfound = []; x.flips = []; return; }
    // A figure given in other units, such as 450 ms for the source's 0.45 s, is the same figure, so it isn't missing.
    const missing = factsMissing(x.teaching, l.source, l.topic).filter(f => !derived(f, x.teaching, hay) && !converted(f, x.teaching, srcQ));
    x.unfound = [...new Set([...missing, ...countFlips(x.teaching, srcCounts)])].slice(0, 6);
    x.flips = directionFlips(x.teaching, srcSents).slice(0, 3);
  });
}
/* ---------- 2.0: free checks the number list missed ----------
   Units: a value is compared as a quantity, so 0.45 s and 450 ms match.
   Small counts: "12 ATP" where the source only ever gives "2 ATP". Counts of 12 or less were never checked before.
   Direction: a sentence that closely matches a source sentence but says the opposite direction (rises against falls, activates against
   inhibits) or drops or adds a "not". These are flagged as "may be reversed", for you to look at, since they are judged on wording alone. */
const UNITS = { s:["t", 1], sec:["t", 1], secs:["t", 1], second:["t", 1], seconds:["t", 1], ms:["t", 1e-3], millisecond:["t", 1e-3], milliseconds:["t", 1e-3], "µs":["t", 1e-6], us:["t", 1e-6], min:["t", 60], mins:["t", 60], minute:["t", 60], minutes:["t", 60], h:["t", 3600], hr:["t", 3600], hrs:["t", 3600], hour:["t", 3600], hours:["t", 3600],
  kg:["m", 1e3], g:["m", 1], mg:["m", 1e-3], "µg":["m", 1e-6], mcg:["m", 1e-6], ug:["m", 1e-6], ng:["m", 1e-9],
  km:["l", 1e3], m:["l", 1], cm:["l", 1e-2], mm:["l", 1e-3], "µm":["l", 1e-6], um:["l", 1e-6], nm:["l", 1e-9],
  l:["v", 1], litre:["v", 1], litres:["v", 1], liter:["v", 1], liters:["v", 1], dl:["v", .1], ml:["v", 1e-3], "µl":["v", 1e-6], ul:["v", 1e-6],
  mol:["n", 1], mmol:["n", 1e-3], "µmol":["n", 1e-6], umol:["n", 1e-6], nmol:["n", 1e-9],
  kpa:["p", 1e3], pa:["p", 1], mmhg:["p", 133.322], atm:["p", 101325], kj:["e", 1e3], j:["e", 1], kcal:["e", 4184], hz:["f", 1], khz:["f", 1e3], mhz:["f", 1e6] };
const UNIT_RE = /(\d+(?:\.\d+)?)\s?(µs|µg|µm|µl|µmol|mmhg|millisecond|milliseconds|seconds|second|secs|sec|ms|us|minutes|minute|mins|min|hours|hour|hrs|hr|h|s|kg|mg|mcg|ug|ng|g|km|cm|mm|um|nm|m|litres|litre|liters|liter|dl|ml|ul|l|mmol|umol|nmol|mol|kpa|pa|atm|kj|kcal|j|khz|mhz|hz)(?![a-zµ])/gi;
function quantities(text) {
  const out = []; for (const m of String(text).replace(/(\d),(?=\d{3})/g, "$1").matchAll(UNIT_RE)) { const u = UNITS[m[2].toLowerCase()]; if (u) out.push({ num:m[1], dim:u[0], v:+m[1] * u[1] }); }
  return out;
}
/* True when figure f is written next to a unit in the teaching, and the sources give the same quantity in another unit. */
function converted(f, teaching, srcQ) {
  if (!/^\d/.test(f)) return false;
  const mine = quantities(teaching).filter(q => q.num === f || `${q.num} ` === f.replace(/\s?[a-zµ°%]+$/i, " ") || quantities(f).some(z => z.num === q.num));
  return mine.some(q => srcQ.some(s => s.dim === q.dim && Math.abs(s.v - q.v) <= Math.max(1e-12, Math.abs(q.v) * .01)));
}
const NUM_WORDS = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12 };
const COUNT_SKIP = new Set("and or the of to in a an for on by with at from as is are was were be per than times percent".split(" "));
const countWord = w => { const t = String(w).toLowerCase().replace(/[^a-z0-9+-]/g, ""); return t.length > 2 && !COUNT_SKIP.has(t) && !UNITS[t] ? stem1(t) : ""; };
/* Every "number + word" the sources give, as word → [{ n, ctx }], where ctx is the content stems of the 6 words either side.
   "two molecules of ATP" counts for both words. */
function countsIn(text) {
  const map = new Map(), t = String(text), add = (n, w, at, len) => { const k = countWord(w); if (!k || !(n >= 2 && n <= 12)) return;
    const ctx = new Set(stemsOf([t.slice(Math.max(0, at - 60), at + len + 60)]).filter(x => x !== k && x.length >= 4)); (map.get(k) || map.set(k, []).get(k)).push({ n, ctx }); };
  for (const m of t.matchAll(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+([A-Za-z][\w+-]*)(?:\s+of\s+([A-Za-z][\w+-]*))?/gi)) { const n = NUM_WORDS[m[1].toLowerCase()] || +m[1]; add(n, m[2], m.index, m[0].length); if (m[3]) add(n, m[3], m.index, m[0].length); }
  return map;
}
/* "12 ATP" in the teaching is flagged when the sources count ATP in the same context, such as "per glucose", but never as 12. */
function countFlips(teaching, srcCounts) {
  const out = [], mine = countsIn(String(teaching).split(/(?<=[.!?])\s+/).filter(x => !/^(suppose|imagine|for example|for instance|say|e\.g\.|if (?:a|an|we|you|the)\b)/i.test(x.trim())).join(" "));
  // Shown as written in the teaching, such as "12 ATP", not as the stem used to compare.
  const shown = (n, k) => [...String(teaching).matchAll(new RegExp(`\\b${n}\\s+([A-Za-z][\\w+-]*)(?:\\s+of\\s+([A-Za-z][\\w+-]*))?`, "g"))].map(m => countWord(m[1]) === k ? m[1] : countWord(m[2] || "") === k ? m[2] : "").find(Boolean) || k;
  mine.forEach((list, k) => {
    const theirs = srcCounts.get(k); if (!theirs) return;
    list.forEach(({ n, ctx }) => {
      const same = theirs.filter(x => [...ctx].some(w => x.ctx.has(w))); // Only counts given about the same thing are compared.
      if (same.length && !same.some(x => x.n === n) && !theirs.some(x => x.n === n)) out.push(`${n} ${shown(n, k)}`);
    });
  });
  return [...new Set(out)];
}
const DIR_UP = /\b(?:increas\w*|ris(?:e|es|ing)|rose|raise[sd]?|rais\w*|higher|elevat\w*|boost\w*|enhanc\w*|stimulat\w*|activat\w*|promot\w*|upregulat\w*|augment\w*|accelerat\w*)\b/i;
const DIR_DOWN = /\b(?:decreas\w*|fall(?:s|ing|en)?|fell|drop(?:s|ped|ping)?|lower(?:s|ed|ing)?|reduc\w*|declin\w*|inhibit\w*|suppress\w*|block(?:s|ed|ing)?|downregulat\w*|diminish\w*|attenuat\w*|slow(?:s|ed)?)\b/i;
const DIR_WORDS = /\b(?:increas|ris|rose|rais|higher|elevat|boost|enhanc|stimulat|activat|promot|upregulat|augment|accelerat|decreas|fall|fell|drop|lower|reduc|declin|inhibit|suppress|block|downregulat|diminish|attenuat|slow)\w*\b/gi;
const hasNeg = t => joinNt(t).split(" ").some(w => NEGATORS.has(w));
const dirOf = t => { const u = DIR_UP.test(t), d = DIR_DOWN.test(t); return u && !d ? "up" : d && !u ? "down" : ""; };
const flipStems = t => [...new Set(stemsOf([String(t).replace(DIR_WORDS, " ")]))].filter(w => w.length >= 4);
function flipIndex(text) { return sentences(String(text).replace(/\n+/g, " ")).map(t => t.trim()).filter(t => t.length > 25 && t.length < 600).map(t => ({ t, stems:new Set(flipStems(t)), dir:dirOf(t), neg:hasNeg(t) })); }
function directionFlips(teaching, index) {
  const out = [];
  sentences(String(teaching)).map(t => t.trim()).filter(t => t.length > 25).forEach(t => {
    const mine = flipStems(t); if (mine.length < 4) return;
    let best = null, top = 0; index.forEach(s => { const n = mine.filter(w => s.stems.has(w)).length; if (n > top) { top = n; best = s; } });
    if (!best || top < 4) return;
    const share = top / mine.length, d = dirOf(t);
    if (d && best.dir && d !== best.dir && share >= .6) out.push({ claim:t, says:best.t, kind:"direction" });
    else if (share >= .8 && top >= 4 && hasNeg(t) !== best.neg && !(d && best.dir && d !== best.dir)) out.push({ claim:t, says:best.t, kind:"negation" });
  });
  return out;
}
