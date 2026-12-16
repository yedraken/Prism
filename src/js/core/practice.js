/* ---------- Practice: the pure parts of Quick Fire and Bug Hunt ----------
   Quick Fire is two or three minutes of what is due: flashcards (facts and one-step micro-applications) with an application
   question every third item. Cards keep their FSRS schedule: nothing is reviewed early, so a short round never spoils the spacing. */
const QF_SECONDS = 180, QF_MAX = 12, QF_APPS = 3;
const QF_APP_KINDS = ["check", "transfer", "card", "refutation"];
/* A round: due flashcards, most overdue first, with an application every third item. Applications are due longer cards first,
   then the check questions of your recent lectures, which aren't scheduled, so practising them costs nothing. */
function qfPick(cards, checks = [], now = Date.now(), max = QF_MAX) {
  const live = cards.filter(c => !c.flagged && (c.dueAt || 0) <= now), byDue = (a, b) => (a.dueAt || 0) - (b.dueAt || 0);
  const facts = live.filter(c => c.kind === "fact").sort(byDue).map(c => ({ t:"card", id:c.id }));
  const apps = live.filter(c => QF_APP_KINDS.includes(c.kind)).sort(byDue).slice(0, 2).map(c => ({ t:"card", id:c.id, app:true }));
  const seen = new Set(cards.map(c => String(c.scenario || "").toLowerCase().trim()));
  checks.filter(x => x.q && x.a && !seen.has(String(x.q).toLowerCase().trim())).slice(0, QF_APPS - apps.length).forEach(x => apps.push({ t:"check", ...x, app:true }));
  const out = []; let f = 0, a = 0;
  while (out.length < max && (f < facts.length || a < apps.length)) {
    const appTurn = (out.length % 3 === 2 || f >= facts.length) && a < apps.length;
    out.push(appTurn ? apps[a++] : facts[f++]);
  }
  return out;
}
/* Days in a row with a finished round, counting today or, if today has none yet, up to yesterday. */
function qfStreak(days, today) {
  const set = new Set(days), pad = n => String(n).padStart(2, "0");
  const step = d => { const [y, m, dd] = d.split("-").map(Number), x = new Date(y, m - 1, dd - 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; }; // Local dates, so no time zone shifts a day.
  let d = set.has(today) ? today : step(today), n = 0;
  while (set.has(d)) { n++; d = step(d); }
  return n;
}
/* Bug Hunt: one link of a causal map is flipped, and you find which. Links your sources state are chosen first, so the
   correct direction can be shown with the source's own sentence. A map needs 3 signed links to hide one among. */
function bugFrom(d, rnd = Math.random) {
  const signed = (d?.edges || []).map((e, k) => [e, k]).filter(([e]) => e.sign === "+" || e.sign === "-");
  if (signed.length < 3) return null;
  const sure = signed.filter(([e]) => e.check === "ok"), pool = sure.length ? sure : signed, [e, k] = pool[Math.floor(rnd() * pool.length) % pool.length];
  const copy = JSON.parse(JSON.stringify(d)); copy.edges[k].sign = e.sign === "+" ? "-" : "+"; delete copy.edges[k].check; delete copy.edges[k].quote;
  return { d:copy, k, was:e.sign, quote:e.quote || "" };
}
/* A link as a sentence: "Aldosterone raises sodium reabsorption." */
function edgeSentence(d, e) {
  const name = id => d.nodes.find(n => n.id === id)?.label || id;
  return `${name(e.from)} ${e.sign === "+" ? "raises" : e.sign === "-" ? "lowers" : "leads to"} ${name(e.to).toLowerCase()}`;
}
