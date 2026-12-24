/* ---------- What you remember, worked out from the review schedule ----------
   FSRS gives every reviewed card a chance of being recalled today. Added up, that estimates how many you'd get right. */
const recallNow = (c, now) => c.st ? fsrsR(Math.max(0, (now - (c.last || now)) / DAY), c.st) : null;
const memoryCards = cards => cards.filter(c => !c.flagged && !c.superseded && c.st && c.last);
function memoryNow(cards, now = Date.now()) {
  const known = memoryCards(cards); return { of:known.length, about:Math.round(known.reduce((s, c) => s + recallNow(c, now), 0)), fresh:cards.filter(c => !c.flagged && !c.st).length };
}
/* The same estimate for each of the next days, as if nothing were reviewed. In hundredths. */
function memoryFade(cards, days = 30, now = Date.now()) {
  const known = memoryCards(cards); if (!known.length) return [];
  return Array.from({ length:days + 1 }, (_, d) => Math.round(100 * known.reduce((s, c) => s + recallNow(c, now + d * DAY), 0) / known.length));
}
/* How many cards fall due on each of the next days. Anything overdue counts today. */
function dueAhead(cards, days = 7, now = Date.now()) {
  const start = new Date(now); start.setHours(0, 0, 0, 0); const ends = Array.from({ length:days }, (_, i) => +new Date(start.getFullYear(), start.getMonth(), start.getDate() + i + 1));
  const out = ends.map(e => ({ at:e - 1, n:0 })); cards.forEach(c => { if (c.flagged) return; const i = ends.findIndex(e => (c.dueAt || 0) < e); if (i >= 0) out[i].n++; }); return out;
}
/* Something recalled after the longest wait, and how many came back when they'd probably gone. */
function memoryBest(log, cards) {
  const byId = new Map(cards.map(c => [String(c.id), c])), held = log.filter(r => r.g >= 3 && r.e >= 3 && byId.has(r.c)).sort((a, b) => b.e - a.e)[0];
  return { long:held ? { card:byId.get(held.c), days:Math.round(held.e) } : null, saved:log.filter(r => r.g >= 3 && r.p >= 0 && r.p < .7).length };
}
/* When you said "Certain", how often you were right. Nothing until there are enough to mean something. */
function sureness(log) { const l = log.filter(r => r.k === 95); return l.length >= 5 ? { n:l.length, right:l.filter(r => r.g >= 3).length } : null; }
/* One plain sentence about where you are. */
function statsStory({ mem, minutes, before, mastered, cards }) {
  if (mem.of >= 5) { const share = mem.about / mem.of; return { big:`${mem.about} of ${mem.of}`, line:share >= .9 ? "cards you'd remember right now. That's in very good shape." : share >= .75 ? "cards you'd remember right now. A short review would bring the rest back." : "cards you'd remember right now. The others are fading, and a review is quickest today." }; }
  if (mastered) return { big:String(mastered), line:`skill${mastered === 1 ? "" : "s"} you've shown you can use on your own.` };
  if (minutes >= 1) return { big:`${Math.round(minutes)} min`, line:before >= 1 && minutes > before ? "of study, more than the period before." : "of study so far. Save a few flashcards and this page will show what you're keeping." };
  return { big:"Day one", line:cards ? "You have cards waiting. Review a few and this page starts filling in." : "Read a lesson or save a flashcard, and this page starts filling in." };
}
