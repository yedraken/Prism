/* ---------- Review: FSRS-4.5 scheduling, entirely local ---------- */
const queue = () => load("prism_spaced_queue", []);
function notePace(kind) {
  const now = Date.now(), p = load("prism_pace", { fact:[], long:[] });
  if (S.paceMark && now - S.paceMark > 2000 && now - S.paceMark < 600000) { p[kind] = [(now - S.paceMark) / 1000, ...(p[kind] || [])].slice(0, 40); save("prism_pace", p); }
  S.paceMark = now;
}
const paceOf = kind => median(load("prism_pace", {})[kind], kind === "fact" ? 20 : 75);
/* ---------- Review history, and confidence that changes scheduling ----------
   Every review is logged: card, grade, confidence, days since the last review, the recall FSRS predicted and time taken.
   The last 5,000 are kept and synced. That's what a future fit of FSRS to your own forgetting curve needs. */
const REVLOG_MAX = 5000;
function logReview(it, g, conf, pred, now) {
  const L = load("prism_revlog", []), ms = S.paceMark ? Math.min(600000, now - S.paceMark) : 0;
  L.push({ id:uid(), c:String(it.id), g, k:conf || 0, e:it.last ? +((now - it.last) / DAY).toFixed(2) : -1, p:pred === null ? -1 : +pred.toFixed(3), m:ms, at:now, t:it.topic || "" });
  save("prism_revlog", L.slice(-REVLOG_MAX));
}
/* Grades a card. Confidence, when you give it, changes the result:
   Right but guessing: stability grows by at most 1.2 times, so a lucky guess isn't scheduled like real recall.
   Wrong but certain: a confident error is a belief, not forgetting, so a "why was I wrong" card is added for tomorrow. */
function reviewCard(it, g, conf, belief = "", now = Date.now()) {
  const pred = it.st ? fsrsR(Math.max(0, (now - (it.last || now)) / DAY), it.st) : null;
  let n = fsrsNext(it, g, now), capped = false, refuted = false;
  if (conf === 50 && g >= 3) { const cap = it.st ? it.st * 1.2 : FSRS_W[1]; if (n.st > cap) { n = { ...n, st:cap, days:Math.max(1, Math.round(Math.min(365, cap * retentionFactor(it)))) }; capped = true; } }
  logReview(it, g, conf, pred, now);
  linkedReview(it,g,now);
  if (conf) logMeta([{ conf, score:g >= 3 ? 100 : g === 2 ? 50 : 0 }], it.topic || "", it.discipline || "");
  // A missed transfer card comes back tomorrow, not in 10 minutes, so you can't just remember the story; with new scenarios on, it gets a new one first.
  const rewrap = g === 1 && it.kind === "transfer";
  Object.assign(it, { st:n.st, d:n.d, last:n.last, dueAt:now + (g === 1 ? (rewrap ? DAY : relearnMs()) : n.days * DAY), rev:(it.rev || 0) + 1 });
  if (rewrap && S.ai.variants) it.rewrap = true;
  if (conf === 95 && g === 1 && it.kind !== "refutation") {
    const said = String(belief || "").trim().slice(0, 300);
    refuted = addCards([{ kind:"refutation", refutes:it.id, topic:it.topic, discipline:it.discipline,
      scenario:said ? `You were certain that “${said}”, and it was wrong. Why doesn't that hold for: ${it.scenario}` : `You were certain about this and got it wrong: ${it.scenario} What did you believe, and why doesn't it hold here?`,
      expertKey:`${it.expertKey}\n\nName the belief you had, then the reason the answer above replaces it.` }]) > 0;
  }
  rewardCard(g, pred); return { n, capped, refuted, rewrap };
}
/* How well FSRS's predictions have matched your recall so far. */
function revlogStats() {
  const L = load("prism_revlog", []).filter(x => x.p >= 0); if (L.length < 10) return null;
  const pred = L.reduce((a, x) => a + x.p, 0) / L.length, got = L.filter(x => x.g >= 2).length / L.length;
  return { n:L.length, all:load("prism_revlog", []).length, pred, got };
}
const confPills = (id, cur) => `<div class="conf-pick" role="group" aria-label="How sure are you?"><span class="small muted">How sure? (optional)</span>${CONF.map(([n, t]) => `<button class="chipbtn" data-act="rev-conf" data-id="${esc(id)}" data-v="${n}" aria-pressed="${cur === n}">${t}</button>`).join("")}</div>`;
const reviewToast = (r, g) => toast(`${r.rewrap ? `Back tomorrow${S.ai.variants ? " with a new scenario" : ""}` : g === 1 ? "Back in 10 minutes" : `Back in ${r.n.days} day${r.n.days === 1 ? "" : "s"}`}${r.capped ? ". Guessed, so it grows more slowly" : ""}${r.refuted ? ". Added a “why was I wrong” card for tomorrow" : ""}`);
function addCards(cards) {
  syncSoon();
  const q = queue(), have = new Set(q.map(i => recallKey(i.scenario)));
  let n = 0;
  cards.forEach(c => { if (c.scenario && !have.has(recallKey(c.scenario))) { have.add(recallKey(c.scenario)); q.push({ id:uid(), createdAt:new Date().toLocaleDateString(), dueAt:Date.now() + DAY, ...c }); n++; } });
  save("prism_spaced_queue", q); counts(); return n;
}
/* When a new lecture settles a disagreement, older cards that teach the losing side are marked. */
function markSuperseded(l) {
  const wins = (l.conflicts || []).filter(c => c.verdict === "Better supported" && c.positions?.length > 1); if (!wins.length) return;
  const q = queue(); let n = 0;
  q.forEach(c => {
    if (norm(c.topic) === norm(l.topic) || c.superseded || c.supersededKept) return;
    const card = new Set(stemsOf([`${c.scenario} ${c.expertKey}`])), share = t => { const w = stemsOf([t]); return w.length ? w.filter(x => card.has(x)).length / w.length : 0; };
    const d = wins.find(d => { const lose = share(d.positions[1].claim); return lose >= .6 && lose > share(d.positions[0].claim) + .2; });
    if (d) { c.superseded = { topic:l.topic, claim:d.positions[0].claim, at:Date.now() }; c.rev = (c.rev || 0) + 1; n++; }
  });
  if (n) { save("prism_spaced_queue", q); toast(`Your lecture on ${l.topic} found stronger evidence against ${n} older card${n === 1 ? "" : "s"}. They're marked in Review.`); }
}
function cardLinks(i) {
  return `<div class="card-from">${i.questionId ? `<button class="link" data-act="ask-open" data-id="${esc(i.questionId)}">Open this question</button>` : ""}${i.superseded ? `<div class="scn-box small"><b>Newer evidence from your lecture on ${esc(i.superseded.topic)}:</b> ${esc(i.superseded.claim)}<div class="row"><button class="link" data-act="sup-keep" data-id="${esc(i.id)}">Keep this card</button><button class="link" data-act="sup-flag" data-id="${esc(i.id)}">Move to Flagged</button></div></div>` : ""}${i.unverified ? `<p class="small sample-tag">Not checked against a source.</p>` : ""}<div class="row"><button class="link flag" data-act="flag" data-k="card" data-id="${esc(i.id)}">Looks wrong?</button></div>${i.sourceLabel ? `<p class="small"><b>Source:</b> ${esc(i.sourceLabel)}</p>` : ""}${i.quote ? `<p class="evid">“${esc(i.quote)}”</p>` : ""}${i.packKey ? `<button class="link" data-act="rev-open" data-k="${esc(i.packKey)}" data-s="${i.section || ""}">Open ${esc(i.lectureTitle || i.topic)}</button>` : ""}</div>`;
}
const gradeButtons = (i, now, act = "grade-q") => [[1, "Again"], [2, "Hard"], [3, "Good"], [4, "Easy"]].map(([g, t]) => `<button class="btn ${g === 3 ? "primary" : ""}" data-act="${act}" data-id="${esc(i.id)}" data-g="${g}">${t} · ${g === 1 ? (i.kind === "transfer" ? "1d" : `${tune("relearnMinutes")}m`) : `${fsrsNext(i, g, now).days}d`}</button>`).join(""); // Again shows when it really comes back.
function startDeck() {
  const now = Date.now(), f = S.revTopic || "";
  S.deck = queue().filter(c => !c.flagged && isFact(c) && (c.dueAt || 0) <= now && (!f || c.topic === f)).sort(() => Math.random() - .5).map(c => c.id);
  S.deckDone = 0; S.deckLog = []; S.flip = false; S.picked = -1;
}
/* A transfer card seen twice is just remembered, so long-lasting ones get a new surface story each time they're due. */
async function refreshTransfers(due) {
  // Long-lasting cards, cards on a topic you've proved you can apply, and cards you just missed get a new story.
  const want = due.filter(c => c.kind === "transfer" && ((c.st || 0) >= 14 || c.rewrap || transferOpen(c.topic)) && c.variantFor !== c.dueAt).slice(0, 5);
  if (!want.length || S.mutating || !isReady(provCfg(S.ai.active))) return;
  S.mutating = true;
  try {
    const r = await ai(transferPrompt({ want }), { job:"quick", fresh:true, background:true });
    const q = queue();
    (r.cards || []).forEach(x => { const c = want[+x.n - 1], it = c && q.find(y => y.id === c.id); if (!it || !x.front || !x.back) return; it.original ||= { scenario:it.scenario, expertKey:it.expertKey }; Object.assign(it, { scenario:String(x.front), expertKey:String(x.back), variantFor:it.dueAt, rev:(it.rev || 0) + 1 }); delete it.rewrap; });
    save("prism_spaced_queue", q); if (S.tab === "queue" && !["flash","library"].includes(S.revMode)) renderQueue();
  } catch (e) { if (!e.capped) noteError("new transfer scenarios", e); } finally { S.mutating = false; }
}
function renderFlash(box) {
  const q = queue().filter(c => !c.flagged), facts = q.filter(isFact), topics = [...new Set(facts.map(c => c.topic))], now = Date.now();
  if (!S.deck) startDeck();
  const pickTopic = topics.length > 1 ? `<select id="revTopic" aria-label="Choose a topic"><option value="">All topics</option>${topics.map(t => `<option ${t === S.revTopic ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>` : "";
  const c = q.find(x => x.id === S.deck[0]);
  if (!c) {
    const next = facts.filter(x => !S.revTopic || x.topic === S.revTopic).sort((a, b) => a.dueAt - b.dueAt)[0];
    box.innerHTML = `${pickTopic}<div class="empty">${!facts.length ? "No flashcards yet. Open a lesson and save some from Flashcards, or tap Choose review cards in a lecture." : `${S.deckDone ? `Done: ${S.deckDone} card${S.deckDone === 1 ? "" : "s"}. ` : ""}${next?.dueAt <= now ? "Another round is ready." : `Nothing else is due${next ? `. Next on ${esc(new Date(next.dueAt).toLocaleDateString())}` : ""}.`}`}</div>${next?.dueAt <= now ? `<button class="btn primary big" data-act="rev-mode" data-m="flash">Keep going</button>` : ""}${deckSummary()}`;
    return;
  }
  const x = recallPair(c), shown = !!S.flip, total = S.deck.length + (S.deckDone || 0), missed = shown && x.options && x.options[S.picked] !== x.back && S.picked >= 0;
  box.innerHTML = `${pickTopic}<div class="spread"><p class="small muted">${S.deck.length} left</p><button class="link" data-act="flash-voice">${speech.cards ? "Stop hands-free" : "Hands-free"}</button></div>
    <progress class="deck-bar" max="${total}" value="${S.deckDone || 0}" aria-label="Cards done"></progress>
    <div class="flash${shown ? " shown" : ""}">
      <div class="spread">${flashKind(x)}<span class="small muted">${esc(c.topic)}</span></div>
      ${cardShows(c, !shown)}<p class="flash-q">${flashQuestion(x, shown)}</p>${flashOptions(x, "flash-pick", "", S.picked ?? -1, shown)}
      ${shown ? `${flashAnswer(x)}<div class="row flash-g${missed ? " missed" : ""}">${gradeButtons(c, now, "flash-grade")}</div>${slipLine(c)}<details class="small"><summary>More about this card</summary><div class="stack">${recallDetails(c)}${cardLinks(c)}</div></details>` : `${confPills(c.id, S.revConf?.[c.id])}${x.options ? "" : `<button class="btn primary big" data-act="flash-show">Show answer</button>`}`}
    </div>`;
}
/* What the round amounted to, by first tries, and which cards to expect again. */
function deckSummary() {
  const log = S.deckLog || []; if (!log.length) return "";
  const first = [...new Map([...log].reverse().map(x => [x.id, x])).values()].reverse(), right = first.filter(x => x.g >= 3).length, all = queue(), hard = first.filter(x => x.g < 3).map(x => all.find(c => c.id === x.id)).filter(Boolean), far = first.map(x => all.find(c => c.id === x.id)).filter(Boolean).sort((a, b) => (b.dueAt || 0) - (a.dueAt || 0))[0], days = far ? Math.round((far.dueAt - Date.now()) / DAY) : 0;
  return `<section class="item stack deck-end"><span class="eyebrow">This round</span><h3>${right} of ${first.length} first time</h3><p class="small">${hard.length ? "These gave you trouble, so they come back sooner:" : "Nothing slipped."}${days >= 7 ? `${hard.length ? "" : " "}` : ""}</p>${hard.length ? `<ul>${hard.slice(0, 4).map(c => `<li>${typeset(recallPair(c).stem || recallPair(c).front)}</li>`).join("")}</ul>` : ""}${days >= 7 ? `<p class="small muted">The one you know best won't be back for ${days} days.</p>` : ""}${freshButton(plainCards().length)}</section>`;
}
function renderQueue() {
  const now = Date.now(), everything = queue(), flagged = everything.filter(c => c.flagged), all = everything.filter(c => !c.flagged), facts = all.filter(isFact), long = all.filter(c => !isFact(c)).sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
  const due = l => l.filter(i => (i.dueAt || 0) <= now).length, mode = S.revMode || "flash";
  $("revTabs").innerHTML = `<button data-act="rev-mode" data-m="flash" aria-pressed="${mode === "flash"}">Flashcards (${due(facts)})</button><button data-act="rev-mode" data-m="long" aria-pressed="${mode === "long"}">Longer reviews (${due(long)})</button>`;
  $("revTabs").insertAdjacentHTML("beforeend", `<button data-act="rev-mode" data-m="flagged" aria-pressed="${mode === "flagged"}">Flagged (${flagged.length})</button>`);
  $("revTools").hidden = false;
  if(!$("revTools").querySelector('[data-act="browse-cards"]'))$("revTools").insertAdjacentHTML("afterbegin",libraryButton());
  $("revTools").querySelector('[data-act="browse-cards"]').hidden=mode==="library";
  $("revTools").querySelector('[data-act="anki"]').hidden=mode==="library"||!facts.length;
  if(mode==="library")return renderCardLibrary();
  if (S.ai.variants) refreshTransfers(long.filter(c => (c.dueAt || 0) <= now));
  if (mode === "flash") return renderFlash($("queueList"));
  if (mode === "flagged") { $("queueList").innerHTML = flagged.length ? flagged.map(i => `<div class="item"><span class="eyebrow">${esc(i.topic)}</span><p><b>${typeset(recallPair(i).front)}</b></p><p class="small muted">${typeset(recallPair(i).back)}</p>${i.flagNote ? `<p class="small sample-tag">${esc(i.flagNote)}</p>` : ""}<div class="row"><button class="btn" data-act="unflag" data-id="${esc(i.id)}">Put back in Review</button><button class="link" data-act="${isFact(i)?"delete-saved":"archive"}" data-id="${esc(i.id)}">Delete</button></div></div>`).join("") : `<div class="empty">Cards you flag as wrong wait here, out of your reviews.</div>`; return; }
  const kinds = { card:"Understanding", dispute:"Disagreement", check:"Missed check", refutation:"Why was I wrong" };
  $("queueList").innerHTML = long.length ? `<p class="small muted">${due(long)} due now, ${long.length - due(long)} scheduled.</p>` + long.slice(0, 40).map(i => {
    const isDue = (i.dueAt || 0) <= now;
    return `<div class="item ${isDue ? "" : "up"}">
      <div class="spread"><span class="eyebrow">${esc(i.topic)}</span><span class="row"><span class="chip">${kinds[i.kind] || "New scenario"}</span>${isDue ? `<span class="chip warn">Due now</span>` : `<span class="chip cool">Due ${esc(new Date(i.dueAt).toLocaleDateString())}</span>`}</span></div>
      ${i.figure ? "" : cardShows(i, true)}<p><b>${typeset(recallPair(i).front)}</b></p>${i.figure ? cardShows(i, true) : ""}
      <textarea id="q-${esc(i.id)}"${i.figure ? " hidden" : ""} rows="3" aria-label="Your answer" placeholder="Work it out before you check the answer"></textarea>${confPills(i.id, S.revConf?.[i.id])}
      <div id="k-${esc(i.id)}" class="stack" hidden><div class="analysis">${typeset(recallPair(i).back)}</div>${cardLinks(i)}</div>
      <div class="spread"><button class="btn" data-act="reveal" data-id="${esc(i.id)}">Show the answer</button>
        <span class="row" id="g-${esc(i.id)}" hidden>${gradeButtons(i, now)}</span>
        <button class="link" data-act="archive" data-id="${esc(i.id)}">Archive</button></div></div>`;
  }).join("") : `<div class="empty">Finish a graded workout or choose review cards from a lecture, and they appear here.</div>`;
}

/* ---------- Mistake memory and saved disputes: stored locally, sent only inside existing calls ---------- */
const mistakes = () => load("prism_misconceptions", []);
function relevantMistakes(key = S.discipline) {
  const name = DISCIPLINES[key].name;
  return mistakes().filter(m => !m.fixed && m.discipline === name).sort((a, b) => b.count - a.count).slice(0, 5);
}
function recordMistakes(list, topic, key = S.discipline) {
  const all = mistakes(), name = DISCIPLINES[key].name;
  (Array.isArray(list) ? list : []).forEach(x => {
    if (!x?.concept) return;
    const hit = all.find(m => norm(m.concept) === norm(x.concept));
    if (hit) { hit.count++; hit.mistake = x.mistake || hit.mistake; hit.fixed = false; hit.last = new Date().toLocaleDateString(); }
    else all.unshift({ id:uid(), concept:x.concept, mistake:x.mistake || "", discipline:name, topic, count:1, last:new Date().toLocaleDateString() });
  });
  save("prism_misconceptions", all);
  // A mistake about an earlier topic flags that topic as weak, so Today sends you back to it.
  const studied = load("prism_studied", []); let hit = 0;
  (Array.isArray(list) ? list : []).forEach(x => studied.forEach(a => { if (x?.concept && norm(a.topic) !== norm(topic) && conceptMatch(x.concept, a.topic)) { a.weakAt = Date.now(); a.weakWhy = `A mistake about it came up in ${topic}`; hit++; } }));
  if (hit) save("prism_studied", studied);
}
const claims = () => load("prism_claims", []);
function relevantClaims(topic) {
  const name = DISCIPLINES[S.discipline].name, words = new Set(topicWords(topic)), sig = sourceSig();
  return claims().filter(c => c.status === "open" && c.sig !== sig && c.discipline === name && (norm(c.topic) === norm(topic) || topicWords(c.topic + " " + c.issue).some(w => words.has(w)))).slice(0, 5);
}
function saveClaims(topic) {
  const all = claims(), name = DISCIPLINES[S.discipline].name;
  // Only real disputes are worth watching. Slips, matters of certainty and compatible claims aren't.
  (S.lecture.conflicts || []).filter(c => Array.isArray(c.positions) && !["definition", "scope", "apparent", "confidence", "error"].includes(c.cause)).forEach(c => {
    const hit = all.find(x => norm(x.issue) === norm(c.issue) && norm(x.topic) === norm(topic)), sides = c.positions.map(p => p.claim), winner = c.verdict === "Better supported" ? sides[0] : "";
    if (hit) { hit.verdict = c.verdict; hit.why = c.why; hit.sides = sides; hit.winner = winner; hit.sig = S.lecture.sig; }
    else all.unshift({ id:"C" + uid(), issue:c.issue, topic, discipline:name, verdict:c.verdict, winner, why:c.why, sides, status:"open", updates:[], date:new Date().toLocaleDateString(), sig:S.lecture.sig });
  });
  save("prism_claims", all);
}
function applyClaimUpdates(list, map, offered) {
  const all = claims(); let n = 0;
  (Array.isArray(list) ? list : []).forEach(u => {
    const c = all.find(x => x.id === u.id && offered.some(o => o.id === x.id)), src = map[u.source];
    if (c && src && quoteFound(u.quote, src.text)) { c.status = "updated"; c.updates.push({ date:new Date().toLocaleDateString(), finding:u.finding, quote:u.quote, source:src.label }); n++; }
  });
  if (n) { save("prism_claims", all); toast(`New evidence on ${n} saved disagreement${n > 1 ? "s" : ""}. See the Graph tab.`); }
}
function renderClaims() {
  const all = claims();
  $("claimsBox").innerHTML = `<h3>Saved disagreements</h3>` + (all.length ? all.slice(0, 20).map(c => `<div class="stack" style="gap:2px"><div class="spread"><strong>${esc(c.issue)}</strong><span class="chip ${c.status === "open" ? "warn" : "good"}">${c.status === "open" ? "Open" : "New evidence"}</span></div>
    <p class="small muted">${esc(c.topic)} · ${esc(c.verdict)}${c.winner ? `: ${esc(c.winner)}` : ""}</p>${c.updates.map(u => `<p class="small">${esc(u.date)}: ${esc(u.finding)} <span class="muted">(${esc(u.source)})</span></p>`).join("")}</div>`).join("") : `<p class="small muted">Disagreements from your lectures are kept here until a later source settles them.</p>`);
}

/* ---------- Debate: one call per turn, only when you send an argument ---------- */
const DEBATE_ROUNDS = 3;
function renderDebate() {
  const D = S.debate, side = D.c.positions[D.side];
  $("debTitle").textContent = D.c.issue;
  $("debSide").textContent = `You argue: ${side.claim}. Round ${Math.min(D.round + 1, DEBATE_ROUNDS)} of ${DEBATE_ROUNDS}. Each argument you send uses 1 AI call.`;
  $("debLog").innerHTML = D.log.map(t => `<div class="turn ${t.you ? "you" : ""}">${esc(t.text)}</div>`).join("") + (D.result ? `<div class="analysis">${esc(D.result)}</div>` : "");
  $("debForm").hidden = D.round >= DEBATE_ROUNDS;
}

