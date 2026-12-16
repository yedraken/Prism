function verifyDisputes(raw, map) {
  const kept = [], debates = []; let dropped = 0;
  (Array.isArray(raw) ? raw : []).forEach((c, i) => {
    const positions = (Array.isArray(c.positions) ? c.positions : []).map(p => {
      const sources = (p.sources || []).filter(id => map[id]);
      return { ...p, sources, verified: sources.some(id => quoteFound(p.quote, map[id].text)), extra: [] };
    }).filter(p => p.sources.length);
    // Sides that say nearly the same thing are one side.
    for (let a = 0; a < positions.length; a++) for (let b = positions.length - 1; b > a; b--) {
      const wa = contentWords(positions[a].claim), wb = contentWords(positions[b].claim), small = Math.min(wa.length, wb.length);
      if (small >= 3 && wa.filter(w => wb.includes(w)).length / small > .6) { positions[a].sources = [...new Set([...positions[a].sources, ...positions[b].sources])]; positions[a].verified ||= positions[b].verified; positions.splice(b, 1); }
    }
    if (positions.filter(p => p.verified).length < 2) { dropped++; return; }
    // Two sides quoted from one source is that source describing a debate. It can't be weighed as source against source.
    if (new Set(positions.filter(p => p.verified).map(p => [...p.sources].sort().join())).size < 2) { debates.push({ issue:c.issue, summary:positions.map(p => p.claim).join(" Against that: ") }); return; }
    kept.push({ id:"D" + (i + 1), issue:c.issue, section:c.section, positions, depth:1, stakes:2, cause:"", why:"", closed:false });
  });
  return { kept, dropped, debates };
}
/* Studies a passage cites, as "Smith 1998" or a DOI. Two sources resting on the same study aren't independent. */
const citeKeys = t => new Set([...[...String(t).matchAll(/\b([A-Z][a-z]{2,})(?: et al\.?| (?:and|&) [A-Z][a-z]+)?,?\s\(?((?:19|20)\d{2})[a-z]?\)?/g)].map(m => `${m[1]} ${m[2]}`), ...[...String(t).matchAll(/\b10\.\d{4,9}\/[^\s)\]]+/g)].map(m => m[0].toLowerCase().replace(/[.,;:]+$/, ""))]);
function nearQuote(text, quote) {
  const t = String(text || ""), w = norm(quote).split(" ").slice(0, 4).join(" "), at = w ? norm(t).indexOf(w) : -1; if (at < 0) return t.slice(0, 3000);
  const mid = Math.floor(at * t.length / Math.max(1, norm(t).length)); return t.slice(Math.max(0, mid - 1500), mid + 1500);
}
/* OpenAlex lists the works each paper cites, as ids like W2741809807. Two papers sharing over 35% of their reference lists
   draw on the same body of evidence, so they count as one witness, even if their wording shares nothing. */
const refIds = w => (Array.isArray(w?.referenced_works) ? w.referenced_works : []).map(x => String(x).split("/").pop()).slice(0, 150);
function refOverlap(a, b) {
  if (!a?.length || !b?.length || a.length < 5 || b.length < 5) return 0;
  const A = new Set(a), shared = b.filter(x => A.has(x)).length; return shared / (A.size + b.length - shared);
}
function lineageFamilies(members, quote) {
  const groups = members.map(m => ({ fam:new Set([family(m)]), keys:citeKeys(nearQuote(m?.full || m?.text, quote)), refs:m?.refs || [] })); let shared = "";
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
    const a = groups[i], b = groups[j]; if (a === b) continue;
    const k = [...a.keys].find(x => b.keys.has(x)) || (refOverlap(a.refs, b.refs) > .35 ? "a largely shared reference list" : "");
    if (k) { shared ||= k; b.fam.forEach(f => a.fam.add(f)); b.keys.forEach(x => a.keys.add(x)); a.refs = [...new Set([...a.refs, ...b.refs])]; groups[j] = a; }
  }
  const sets = []; [...new Set(groups)].forEach(g => { const hit = sets.find(x => [...g.fam].some(f => x.has(f))); if (hit) g.fam.forEach(f => hit.add(f)); else sets.push(new Set(g.fam)); });
  return { fams:sets.length, shared };
}
function rankPositions(n, map, key) {
  n.positions.forEach(p => {
    const members = [...p.sources.map(id => map[id]), ...p.extra];
    const best = members.reduce((a, m) => { const x = scoreSource(m, key); return x.score > a.score ? { ...x, who:m.label } : a; }, { score:0, reasons:[] });
    const { fams, shared } = lineageFamilies(members, p.quote), bonus = Math.min(2, fams - 1) * 8;
    p.score = Math.max(0, Math.min(100, best.score + bonus + (p.verified ? 5 : -25)));
    p.reasons = [...best.reasons, ...(bonus ? [`${fams} independent sources: +${bonus}`] : []), ...(shared ? [`Some sources rely on the same study (${shared}), so they count once`] : []), p.verified ? "Quote found in source: +5" : "Quote not found: -25"];
  });
  n.positions.sort((a, b) => b.score - a.score);
  n.margin = n.positions[0].score - n.positions[1].score;
  n.verdict = n.cause === "confidence" ? "Agree in direction" : COMPATIBLE.has(n.cause) ? "Both can hold" : n.cause === "interpretation" ? "Open debate" : n.cause === "error" ? "Probably a slip" : !n.cause ? "Not yet examined" : n.margin >= tune("betterMargin") ? "Better supported" : "Close call";
  return n;
}
const priority = n => n.stakes * 10 + (30 - Math.min(30, n.margin));
// A detail a student could get wrong without misunderstanding the topic isn't worth a search and another call.
const shouldClose = n => COMPATIBLE.has(n.cause) || ["interpretation", "confidence", "error"].includes(n.cause) || n.stakes <= 1 || n.margin >= tune("settleMargin");
/* expand(frontier, depth) makes one batched call for that level. */
async function deepen(nodes, expand, rerank, maxDepth, width = 4) {
  for (let limit = 2; limit <= maxDepth; limit++) {
    const frontier = nodes.filter(n => n.depth === limit - 1 && !n.closed).sort((a, b) => priority(b) - priority(a));
    if (!frontier.length) break;
    const batch = frontier.slice(0, width);
    await expand(batch, limit);
    batch.forEach(n => { n.depth = limit; rerank(n); n.closed = limit >= 2 && shouldClose(n); });
  }
  return nodes.sort((a, b) => priority(b) - priority(a));
}
async function findEvidence(query, topic) {
  const out = [], q = encodeURIComponent(query);
  try {
    const j = await (await fetchT(`https://api.openalex.org/works?search=${q}&filter=has_abstract:true&per_page=4`, 7000)).json();
    (j.results || []).forEach(w => { const text = abstractFrom(w.abstract_inverted_index); if (!w.is_retracted && text.length > 140 && onTopic(w.title + " " + text, topic)) out.push({ badge:"OPENALEX", label:`${w.title} (${w.publication_year || "n.d."})`, text, year:w.publication_year, cited:w.cited_by_count, url:w.doi || "", refs:refIds(w) }); });
  } catch {}
  try {
    const j = await (await fetchT(`https://api.crossref.org/works?query.bibliographic=${q}&filter=has-abstract:true&rows=4`, 7000)).json();
    (j.message?.items || []).forEach(it => { const text = (it.abstract || "").replace(/<[^>]+>/g, "").trim(); if (text.length > 120 && onTopic((it.title?.[0] || "") + " " + text, topic)) out.push({ badge:"CROSSREF", label:it.title?.[0] || query, text, year:it.published?.["date-parts"]?.[0]?.[0], cited:it["is-referenced-by-count"], url:it.DOI ? "https://doi.org/" + it.DOI : "" }); });
  } catch {}
  return out.slice(0, 3);
}
async function investigate(topic, items, el) {
  const l = S.lecture, key = S.discipline, d = DISCIPLINES[key], map = Object.fromEntries(items.map(i => [i.id, i]));
  const { kept, dropped, debates } = verifyDisputes(l.conflicts, map);
  if (debates.length) l.debates = [...(Array.isArray(l.debates) ? l.debates : []), ...debates];
  if (dropped) modelStat(S.served, m => { m.dropped += dropped; });
  const rerank = n => rankPositions(n, map, key), brief = n => `${n.id}: ${n.issue}\n${n.positions.map((p, i) => `  Side ${i + 1}: ${p.claim} ("${p.quote}")`).join("\n")}`;
  kept.forEach(rerank);
  const expand = async (batch, depth) => {
    if (depth === 2) {
      if (el) el.textContent = "Working out why sources disagree…";
      const r = await ai(disputeCausesPrompt({ d, topic, batch, brief }), { strong:true, job:"check" });
      (r.disputes || []).forEach(x => {
        const n = batch.find(b => b.id === x.id); if (!n) return;
        // Every side is named by number in the brief, so any "Side 2" left in the explanation matches the label on screen.
        Object.assign(n, { cause:CAUSES[x.cause] ? x.cause : "", why:String(x.why || "").replace(/\bSide (\d)\b/g, "side $1"), stakes:Math.min(3, Math.max(1, +x.stakes || 2)), settle:x.whatWouldSettle || "", query:x.searchQuery || "" });
        const drop = new Set((Array.isArray(x.notRival) ? x.notRival : []).map(Number).filter(i => i >= 1 && i <= n.positions.length));
        if (drop.size && n.positions.length - drop.size >= 2) n.positions = n.positions.filter((p, i) => !drop.has(i + 1));
      });
    } else {
      if (el) el.textContent = "Looking for more evidence…";
      const found = await Promise.all(batch.map(n => n.query ? findEvidence(n.query, topic) : []));
      const refs = []; batch.forEach((n, i) => { n.searched = true; found[i].forEach(e => refs.push({ ...e, ref:"E" + (refs.length + 1), dispute:n })); });
      if (!refs.length) return;
      if (el) el.textContent = "Weighing the new evidence…";
      const r = await ai(disputeEvidencePrompt({ batch, brief, refs }), { strong:true, job:"check" });
      (r.evidence || []).forEach(x => {
        const e = refs.find(f => f.ref === x.ref), p = e?.dispute.positions[+x.side - 1];
        if (p && +x.side >= 1 && quoteFound(x.quote, e.text)) p.extra.push({ badge:e.badge, label:e.label, year:e.year, cited:e.cited, url:e.url, quote:x.quote, note:x.note || "" });
      });
    }
  };
  l.conflicts = kept; l.dropped = dropped; l.checked = true;
  if (kept.length && +S.ai.depth > 1) {
    try { l.conflicts = await deepen(kept, expand, rerank, +S.ai.depth); }
    catch (e) { l.checked = false; toast("The lecture is ready, but the disagreement check stopped early: " + e.message, true); }
  }
}
function disputesHtml(l) {
  const list = l.conflicts || [];
  if (!list.length && !l.dropped) return "";
  const chipFor = v => ({ "Better supported":"good", "Both can hold":"cool", "Agree in direction":"cool", "Probably a slip":"cool", "Open debate":"warn", "Close call":"warn" }[v] || "warn");
  const one = (c, i) => {
    if (!Array.isArray(c.positions)) return `<div class="stack" style="gap:2px"><strong>${esc(c.issue)}</strong><p class="small">${esc(c.positions)}</p><p class="small muted">${esc(c.assessment)}</p></div>`;
    const top = c.positions[0].score || 1;
    return `<div class="dispute" id="dispute-${i}">
      <div class="spread"><strong>${esc(c.issue)}</strong><span class="chip ${chipFor(c.verdict)}">${esc(c.verdict)}</span></div>
      ${c.cause ? `<p class="small"><b>${esc(CAUSES[c.cause])}.</b> ${esc(c.why)}</p>` : ""}
      ${c.positions.map((p, r) => `<div class="side">
        <div class="spread small"><b>${r === 0 && c.verdict === "Better supported" ? "Stronger side" : "Side " + (r + 1)}</b>${refMarks(l, p.sources)}<b>${p.extra.length ? ` + ${p.extra.length} new` : ""}</b><span class="mono">${p.score}/100</span></div>
        <div class="bar"><i style="width:${Math.round(p.score / Math.max(top, 100) * 100)}%"></i></div>
        <p class="small">${esc(p.claim)}</p>
        <p class="evid">“${esc(p.quote)}”${p.verified ? "" : " (quote not found in the source)"}</p>
        ${p.extra.map(e => `<p class="small muted">Also supported by ${e.url ? `<a href="${esc(safeUrl(e.url))}" target="_blank" rel="noopener">${esc(e.label)}</a>` : esc(e.label)}. ${esc(e.note)}</p>`).join("")}
        <details><summary>How this score was reached</summary><p class="small">${esc(p.reasons.join(" · "))}</p></details>
      </div>`).join("")}
      <div class="row"><button class="btn" data-act="debate" data-i="${i}">Debate this</button></div>
      ${c.settle ? `<p class="small muted"><b>What would settle it:</b> ${esc(c.settle)}</p>` : ""}
      <p class="mono muted">Checked to depth ${c.depth} of 3${c.searched && !c.positions.some(p => p.extra.length) ? " · no further evidence found" : ""}</p>
    </div>`;
  };
  return `<div class="stack lec-block" id="disputes"><h3>Where the sources disagree</h3>${list.map(one).join("")}
    ${l.dropped ? `<p class="small muted">${l.dropped} possible disagreement${l.dropped > 1 ? "s were" : " was"} left out because the quotes couldn't be found in the sources.</p>` : ""}
    ${list.length ? `<p class="small muted">Scores rate how well supported a side looks from its source type, citations, age and corroboration. They don't prove which side is true.</p>` : ""}</div>`;
}
