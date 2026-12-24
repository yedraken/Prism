
/* Checks every section's diagram after a build, keeping at most 3. A dropped one is noted for the Developer settings, never shown broken. */
function prepDiagrams(l) {
  const hay = `${lectureText(l)} ${(l.keyTerms || []).map(k => `${k.term} ${k.meaning}`).join(" ")} ${l.source || ""}`; let n = 0;
  (l.sections || []).forEach(x => {
    if (!x.diagram) return;
    if (x.diagram.checked) { n++; return; }
    const v = n < DG_PER_LECTURE ? checkDiagram(x.diagram, hay, l.aiOnly ? "" : l.source) : { ok:false, why:"the lecture already has 3 diagrams" };
    if (v.ok) { x.diagram = { ...v.d, checked:true }; n++; } else { noteError("diagram", `${x.heading}: ${v.why}`); x.diagramWhy = v.why; delete x.diagram; }
  });
  return n;
}

/* An edge as a path plus its head: an arrow for raises or leads to, a flat bar (⊣) for lowers, an open arrow on a dashed line for modulates. */
function dgEdge(e, L, tb) {
  const a = L.box[e.from], b = L.box[e.to], back = L.back.has(e);
  let x1, y1, x2, y2, c1, c2;
  if (back) { // Loops go round the outside, so they never cross the boxes.
    if (tb) { x1 = a.x + a.w; y1 = a.y + a.h / 2; x2 = b.x + b.w; y2 = b.y + b.h / 2; const m = Math.max(x1, x2) + 40; c1 = [m, y1]; c2 = [m, y2]; }
    else { x1 = a.x + a.w / 2; y1 = a.y + a.h; x2 = b.x + b.w / 2; y2 = b.y + b.h; const m = Math.max(y1, y2) + 40; c1 = [x1, m]; c2 = [x2, m]; }
  } else if (tb) { x1 = a.x + a.w / 2; y1 = a.y + a.h; x2 = b.x + b.w / 2; y2 = b.y; const m = (y2 - y1) / 2; c1 = [x1, y1 + m]; c2 = [x2, y2 - m]; }
  else { x1 = a.x + a.w; y1 = a.y + a.h / 2; x2 = b.x; y2 = b.y + b.h / 2; const m = (x2 - x1) / 2; c1 = [x1 + m, y1]; c2 = [x2 - m, y2]; }
  const len = Math.hypot(x2 - c2[0], y2 - c2[1]) || 1, ux = (x2 - c2[0]) / len, uy = (y2 - c2[1]) / len, px = -uy, py = ux, ex = x2 - ux * 2, ey = y2 - uy * 2;
  const head = e.sign === "-" ? `<path class="dg-bar" d="M${ex + px * 7},${ey + py * 7}L${ex - px * 7},${ey - py * 7}"/>`
    : e.sign === "0" ? `<path class="dg-open" d="M${ex - ux * 9 + px * 5},${ey - uy * 9 + py * 5}L${ex},${ey}L${ex - ux * 9 - px * 5},${ey - uy * 9 - py * 5}"/>`
    : `<path class="dg-head" d="M${ex},${ey}L${ex - ux * 10 + px * 5},${ey - uy * 10 + py * 5}L${ex - ux * 10 - px * 5},${ey - uy * 10 - py * 5}Z"/>`;
  const mx = (x1 + 3 * c1[0] + 3 * c2[0] + x2) / 8, my = (y1 + 3 * c1[1] + 3 * c2[1] + y2) / 8;
  const lab = e.label ? `<g class="dg-elab"><rect x="${mx - e.label.length * 3.1 - 4}" y="${my - 8}" width="${e.label.length * 6.2 + 8}" height="15" rx="4"/><text x="${mx}" y="${my + 3}">${esc(e.label)}</text></g>` : "";
  const cls = e.sign === "+" ? "plus" : e.sign === "-" ? "minus" : "zero";
  return `<g class="dg-e ${cls}${e.check === "clash" ? " clash" : ""}"><path class="dg-line" d="M${x1},${y1}C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${x2 - ux * (e.sign === "-" ? 2 : 8)},${y2 - uy * (e.sign === "-" ? 2 : 8)}"/>${head}${lab}</g>`;
}

const KO_TEXT = { 1:"↑", "-1":"↓", 0:"↕" }, KO_WORD = { 1:"rises", "-1":"falls", 0:"depends on which route wins" };
function dgSvg(d, i, ko) {
  const tb = d.kind !== "argument" ? (($("lectureView")?.clientWidth || 0) < 620) : true, L = dgLayout(d, tb), fx = ko?.shown ? knockEffects(d, ko.node, ko.dir) : null;
  const nodes = d.nodes.map(n => {
    const b = L.box[n.id], e = fx && n.id !== ko.node ? fx.effect(n.id) : undefined, isKo = ko?.node === n.id;
    const badge = isKo ? `<g class="dg-badge ko"><circle cx="${b.x + b.w}" cy="${b.y}" r="10"/><text x="${b.x + b.w}" y="${b.y + 4}">${ko.dir < 0 ? "✕" : "↑↑"}</text></g>`
      : e !== undefined ? `<g class="dg-badge ${e > 0 ? "up" : e < 0 ? "down" : "mix"}"><circle cx="${b.x + b.w}" cy="${b.y}" r="10"/><text x="${b.x + b.w}" y="${b.y + 4}">${KO_TEXT[e]}</text>${fx.offset.has(n.id) ? `<text class="dg-fb" x="${b.x + b.w - 20}" y="${b.y + 4}">⟲</text>` : ""}</g>` : "";
    return `<g class="dg-node${n.schematic ? " schematic" : ""}${n.role ? " " + n.role : ""}${isKo ? " knocked" : ""}" ${d.kind === "causal" ? `data-act="dg-node" data-i="${i}" data-n="${esc(n.id)}" role="button" tabindex="0" aria-label="Perturb ${esc(n.label)}"` : ""}><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="9"/><text x="${b.x + b.w / 2}" y="${b.y + 18}">${b.lines.map((t, k) => `<tspan x="${b.x + b.w / 2}" dy="${k ? 16 : 0}">${esc(t)}</tspan>`).join("")}</text>${badge}</g>`;
  }).join("");
  return `<svg class="dg-svg" viewBox="0 0 ${Math.ceil(L.W)} ${Math.ceil(L.H)}" width="100%" style="max-width:${Math.ceil(L.W * 1.25)}px" role="img" aria-label="${esc(d.title || DG_NAMES[d.kind])}: ${esc(d.edges.map(e => `${d.nodes.find(n => n.id === e.from).label} ${e.sign === "+" ? "raises" : e.sign === "-" ? "lowers" : "leads to"} ${d.nodes.find(n => n.id === e.to).label}`).join("; "))}">${d.edges.map(e => dgEdge(e, L, tb)).join("")}${nodes}</svg>`;
}
/* The prediction panel under a perturbed diagram. You commit to each direction before seeing the answer, which is what makes it stick. */
function koHtml(d, i, ko) {
  if (!ko) return d.kind === "causal" ? `<p class="small muted">Tap a box to block it, then predict what happens downstream. Free, checked on your device.</p>` : "";
  const fx = knockEffects(d, ko.node, ko.dir), name = id => d.nodes.find(n => n.id === id)?.label || id, list = fx.order.slice(0, 6);
  if (!list.length) return `<p class="small muted">Nothing in this diagram depends on ${esc(name(ko.node))}. Tap another box.</p>`;
  const verb = ko.dir < 0 ? "blocked" : "raised";
  const rows = list.map(id => { const truth = fx.effect(id), g = ko.guess?.[id];
    return `<div class="wg-row ${ko.shown && g !== undefined ? (g === truth ? "ok" : "no") : ""}"><span>${esc(name(id))}</span>${ko.shown ? `<p class="small">${KO_TEXT[truth]} ${esc(KO_WORD[truth])}${fx.offset.has(id) ? ", then feedback pushes it back part of the way" : fx.boost.has(id) ? ", and feedback pushes it further" : ""}${g !== undefined && g !== truth ? ` <span class="muted">(you said ${KO_TEXT[g]})</span>` : ""}</p>`
      : `<div class="wg-opts">${[[1, "↑ Rises"], [-1, "↓ Falls"], [0, "↕ Depends"]].map(([v, t]) => `<button data-act="dg-guess" data-i="${i}" data-n="${esc(id)}" data-v="${v}" aria-pressed="${g === v}">${t}</button>`).join("")}</div>`}</div>`; }).join("");
  const right = ko.shown ? list.filter(id => ko.guess?.[id] === fx.effect(id)).length : 0, guessed = list.filter(id => ko.guess?.[id] !== undefined).length;
  return `<div class="stack ko" style="gap:8px"><p class="small"><b>You ${verb} ${esc(name(ko.node))}.</b> ${ko.shown ? (guessed ? `You predicted ${right} of ${list.length} right.` : "Here's what follows.") : "What happens to each of these?"}</p>${rows}
    <div class="row">${ko.shown ? "" : `<button class="btn primary" data-act="dg-check" data-i="${i}" ${guessed < list.length ? "disabled" : ""}>Check my predictions</button><button class="link" data-act="dg-show" data-i="${i}">Just show me</button>`}<button class="link" data-act="dg-flip" data-i="${i}">${ko.dir < 0 ? "Raise it instead" : "Block it instead"}</button><button class="link" data-act="dg-reset" data-i="${i}">Clear</button></div>
    <p class="small muted">Worked out by following the signs of the links, so it shows the first effect's direction, not its size. ⟲ marks where a feedback loop pushes back, which is compensation. Where two routes pull opposite ways, the result depends on which is stronger.</p></div>`;
}
function diagramHtml(x, i) {
  const d = x.diagram; if (!d?.nodes?.length) return "";
  const ko = S.dgKo?.lec === S.lecture?.id ? S.dgKo.by[i] : null, schem = d.nodes.some(n => n.schematic), clash = d.edges.some(e => e.check === "clash");
  const legend = d.kind === "causal" ? `<span><i class="lg plus"></i>raises</span><span><i class="lg minus"></i>lowers</span>${d.edges.some(e => e.sign === "0") ? `<span><i class="lg zero"></i>modulates</span>` : ""}` : d.kind === "argument" ? `<span><i class="lg plus"></i>supports</span><span><i class="lg minus"></i>attacks</span>` : "";
  return `<figure class="dg stack" id="dg-${i}"><figcaption class="spread"><b class="small">${esc(d.title || DG_NAMES[d.kind])}</b><span class="chip ${d.fromSource ? "cool" : ""}">${d.fromSource ? "Checked against your sources" : "From the AI's knowledge"}</span></figcaption>
    <div class="dg-wrap">${dgSvg(d, i, ko)}</div>
    <div class="dg-legend small muted">${legend}${schem ? `<span><i class="lg box"></i>dashed box: not named in your sources</span>` : ""}${clash ? `<span class="sample-tag">A red link points the opposite way to a sentence in your sources.</span>` : ""}</div>
    <div id="ko-${i}">${koHtml(d, i, ko)}</div></figure>`;
}
const dgRefresh = i => { const x = S.lecture?.sections?.[i], el = $("dg-" + i); if (x && el) el.outerHTML = diagramHtml(x, i); };
const koState = i => { if (S.dgKo?.lec !== S.lecture?.id) S.dgKo = { lec:S.lecture?.id, by:{} }; return S.dgKo.by; };

/* ---------- Diagram links as review cards: only links a source sentence states, with that sentence as the quote ---------- */
function diagramCards(l) {
  const out = [], parts = String(l.source || "").split("\n\n====\n\n");
  (l.sections || []).forEach((x, si) => {
    const d = x.diagram; if (!d || d.kind !== "causal" || !d.fromSource) return;
    d.edges.filter(e => e.check === "ok" && e.sign !== "0").forEach(e => {
      if (out.length >= 4) return;
      const a = d.nodes.find(n => n.id === e.from)?.label, b = d.nodes.find(n => n.id === e.to)?.label, part = parts.find(p => norm(p).includes(norm(e.quote).slice(0, 60)));
      const src = part && (l.sourceList || []).find(s => part.startsWith(`[${s.id} `));
      out.push({ kind:"fact", fromDiagram:true, topic:l.topic, disciplineName:DISCIPLINES[l.discipline || S.discipline].name, scenario:`In ${l.topic}, if ${a} rises, what happens to ${b}?`, expertKey:`${b} ${e.sign === "+" ? "rises" : "falls"}, because ${a} ${e.sign === "+" ? "raises" : "lowers"} it.`, lectureTitle:l.title || l.topic, packKey:`${l.discipline || S.discipline}|${norm(l.topic)}`, section:si + 1, sourceLabel:src ? shortLabel(src.label) : "", quote:e.quote });
    });
  });
  return out;
}

/* ---------- Figures: the source images you already found, placed beside the sections they show ---------- */
const FIG_FROM = /^(?:Wikipedia|Wikimedia Commons|Art Institute of Chicago|NASA|Openverse)$/;
function placeFigures(l, visuals = S.visuals) {
  const topic = new Set(stemsOf([l.topic])), used = new Set((l.sections || []).map(x => x.figure?.url).filter(Boolean));
  const pool = (visuals || []).filter(v => v.type === "image" && /^(https?:|data:image)/.test(v.url || "") && !BAD_IMAGE.test(v.title || "") && (v.sel || FIG_FROM.test(v.from || "")) && !used.has(v.sourceUrl || v.url));
  let n = used.size;
  const want = (l.sections || []).map((x, i) => ({ x, i, w:new Set(stemsOf([`${x.heading} ${x.heading} ${x.teaching}`]).filter(s => !topic.has(s))) })).filter(s => !s.x.figure);
  // Sections without a diagram choose first, so pictures spread through the lecture.
  want.sort((a, b) => !!a.x.diagram - !!b.x.diagram).forEach(({ x, w }) => {
    if (n >= 3) return;
    let best = null, top = 0;
    pool.forEach(v => { if (used.has(v.sourceUrl || v.url)) return; const t = stemsOf([v.title || "", v.caption || ""]).filter(s => !topic.has(s)); const hit = t.filter(s => w.has(s)).length; const sc = hit / Math.sqrt(Math.max(1, t.length)) + (v.sel ? .3 : 0); if (hit >= 1 && sc > top) { top = sc; best = v; } });
    if (!best) return;
    used.add(best.sourceUrl || best.url); n++;
    x.figure = { url:best.sourceUrl || best.url, title:String(best.caption || best.title || "").slice(0, 200), from:best.from || "", license:best.license || "", by:best.by || "", link:best.link || "" };
  });
  return n;
}
function sectionFigureHtml(x) {
  const f = x.figure; if (!f?.url) return "";
  const local = (S.visuals || []).find(v => v.sourceUrl === f.url && /^data:/.test(v.url || "")); // A copy saved for offline, if there is one.
  return `<figure class="lec-fig"><img src="${esc(safeUrl(local?.url || f.url))}" alt="${esc(f.title)}" loading="lazy" onerror="this.closest('figure').hidden=true"><figcaption class="small muted">${esc(f.title)}${[f.by, f.from, f.license].filter(Boolean).length ? ` · ${esc([f.by, f.from, f.license].filter(Boolean).join(", "))}` : ""}${f.link ? ` · <a href="${esc(safeUrl(f.link))}" target="_blank" rel="noopener">Source</a>` : ""}</figcaption></figure>`;
}

/* ---------- One diagram on demand, for a section built before 2.0 or left without one ---------- */
async function drawSection(l, i) {
  const x = l.sections[i], d = DISCIPLINES[l.discipline || S.discipline];
  const r = await ai(drawSectionPrompt({ l, d, x }), { job:"lecture", fresh:true });
  if (!r?.diagram) throw new Error("The AI judged that a diagram wouldn't make this section clearer.");
  const v = checkDiagram(r.diagram, `${lectureText(l)} ${l.source || ""}`, l.aiOnly ? "" : l.source);
  if (!v.ok) throw new Error(`The diagram wasn't shown because ${v.why}.`);
  x.diagram = { ...v.d, checked:true }; delete x.diagramWhy;
}

Object.assign(actions, {
  "dg-node": el => {
    const i = +el.dataset.i, by = koState(i), cur = by[i];
    by[i] = cur?.node === el.dataset.n && !cur.shown ? null : { node:el.dataset.n, dir:-1, guess:{}, shown:false };
    dgRefresh(i);
  },
  "dg-guess": el => { const i = +el.dataset.i, ko = koState(i)[i]; if (!ko || ko.shown) return; ko.guess[el.dataset.n] = +el.dataset.v; $("ko-" + i).innerHTML = koHtml(S.lecture.sections[i].diagram, i, ko); },
  "dg-check": el => {
    const i = +el.dataset.i, ko = koState(i)[i]; if (!ko) return; ko.shown = true;
    dgRefresh(i);
  },
  "dg-show": el => { const i = +el.dataset.i, ko = koState(i)[i]; if (ko) { ko.shown = true; dgRefresh(i); } },
  "dg-flip": el => { const i = +el.dataset.i, ko = koState(i)[i]; if (ko) { ko.dir = -ko.dir; ko.guess = {}; ko.shown = false; dgRefresh(i); } },
  "dg-reset": el => { const i = +el.dataset.i; koState(i)[i] = null; dgRefresh(i); },
  "dg-draw": el => {
    const i = +el.dataset.i, l = S.lecture; if (!l) return;
    return busy(el, "Drawing…", async () => { await reserveCalls(1, "This diagram"); await drawSection(l, i); S.lecKey = null; renderLecture(); saveSession(); packRefresh(); $("dg-" + i)?.scrollIntoView({ behavior:"smooth", block:"center" }); });
  }
});
