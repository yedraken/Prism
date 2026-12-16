/* ---------- Bug Hunt: find what's wrong ----------
   Two kinds. A causal map from one of your lectures with one link flipped: you find it, for free, and the source sentence shows
   the real direction. Or a passage with planted flaws, the red team, written for 1 AI call. Spotting an error uses what you
   know in a different way from recalling it, so it catches understanding that only sounds right. */
async function bugMaps() {
  const lecs = [S.lecture, ...(await packs()).map(p => p.lecture)].filter(Boolean), seen = new Set(), out = [];
  lecs.forEach(l => { if (seen.has(l.id)) return; seen.add(l.id);
    (l.sections || []).forEach(x => { const d = x.diagram; if (d?.kind === "causal" && bugFrom(d)) out.push({ topic:l.topic, heading:x.heading, d }); }); });
  return out;
}
async function bugStart() {
  const maps = await bugMaps(); if (!maps.length) { S.bug = null; renderPractice(); return toast("None of your lectures has a cause-and-effect diagram yet. Try the passage instead.", true); }
  const m = maps[Math.floor(Math.random() * maps.length)], b = bugFrom(m.d);
  S.bug = { topic:m.topic, heading:m.heading, ...b, picks:[], found:null, at:Date.now() }; showTab("practice"); renderPractice();
}
function bugPick(j) {
  const x = S.bug; if (!x || x.found !== null) return;
  if (j === x.k) x.found = true; else { x.picks.push(j); if (x.picks.length >= 2) x.found = false; }
  if (x.found !== null) { const log = load("prism_bughunt", []); log.unshift({ at:Date.now(), topic:x.topic, found:x.found, tries:x.picks.length + (x.found ? 1 : 0) }); save("prism_bughunt", log.slice(0, 200)); }
  renderPractice();
}
function bugHtml() {
  const x = S.bug, d = x.d, fixed = { ...d.edges[x.k], sign:x.was };
  const drawn = x.found === null ? d : { ...d, edges:d.edges.map((e, j) => j === x.k ? fixed : e) }; // Once it's found, the map is drawn right.
  const svg = dgSvg(drawn, "bug", null).replace(/ data-act="dg-node"/g, "");
  const links = d.edges.map((e, j) => [e, j]).filter(([e]) => e.sign === "+" || e.sign === "-");
  const cls = j => x.found !== null && j === x.k ? "hit" : x.picks.includes(j) ? "false" : "";
  return `<div class="item stack"><div class="spread"><span class="small muted">🔧 Bug Hunt · ${esc(x.topic)}</span><button class="link" data-act="bug-close">Close</button></div>
    <p><b>One link in this map points the wrong way.</b> <span class="muted">Which one? You get two tries.</span></p>
    <div class="dg">${svg}</div>
    <div class="stack bug-links">${links.map(([e, j]) => `<button class="red-s bug-link ${cls(j)}" data-act="bug-pick" data-j="${j}" ${x.found !== null || x.picks.includes(j) ? "disabled" : ""}>${esc(edgeSentence(d, e))}</button>`).join("")}</div>
    ${x.picks.length && x.found === null ? `<p class="small">That link is right as drawn. One more try.</p>` : ""}
    ${x.found !== null ? `<div class="scn-box small"><b>${x.found ? "Found it." : "It was this one."}</b> In fact ${esc(edgeSentence(d, fixed))}.${x.quote ? ` <span class="muted">Your source: “${esc(x.quote)}”</span>` : ""}</div>
      <div class="row"><button class="btn primary" data-act="bug-start">Another map</button><button class="btn" data-act="bug-close">Done</button></div>` : ""}</div>`;
}
/* The planted-flaws passage is the red team, in the Workout view. */
function bugPassage(el) {
  if (!S.lecture || S.lecture.aiOnly) return toast("Open a lecture built from sources first. The passage is written from it.", true);
  S.mode = "redteam"; document.querySelectorAll("#modeSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === "redteam")); modeLabel();
  showTab("workbench"); setPane("workout"); setView("workout"); saveSession();
  return actions.generate($("genBtn") || el);
}
