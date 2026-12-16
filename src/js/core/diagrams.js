/* ---------- 2.0 Diagrams: a small spec written in the lecture call, checked for free, drawn here as SVG ----------
   No image model and no library. The lecture call adds a "diagram" to the 1 to 3 sections that a picture makes clearer:
   a causal chain or feedback loop, a process with stages, or an argument. checkDiagram runs free checks before anything is
   drawn: size, loose boxes, loops in an argument, three-box chains that add nothing, labels your sources and lecture never use,
   and links whose direction your sources contradict. A causal diagram can then be perturbed: block or raise a box, predict
   what follows, and the effects are worked out by following the signed links. */
const DG_KINDS = ["causal", "process", "argument"], DG_MAX_NODES = 14, DG_MAX_EDGES = 22, DG_PER_LECTURE = 3;
const DG_NAMES = { causal:"Causal map", process:"Process", argument:"Argument map" };
const dgSign = s => { const t = String(s ?? "").trim().toLowerCase(); return /^(?:\+|plus|pos|increase|raise|activat|stimulat|support|up)/.test(t) ? "+" : /^(?:-|−|–|minus|neg|decrease|lower|inhibit|block|attack|down|⊣)/.test(t) ? "-" : "0"; };
const dgLabel = t => String(t ?? "").replace(/\s+/g, " ").replace(/^[↑↓]\s*/, "").trim().slice(0, 40);
/* Words for grounding. Unlike stemsOf, short acronyms such as ADH and Na count, since diagrams are full of them. */
const dgWords = t => [...new Set(norm(t).split(" ").filter(w => w && (w.length >= 2 || /\d/.test(w)) && !STOP.has(w)).map(stem2))];
/* Back edges found by depth-first search: the links that close a loop. Layers are worked out without them. */
function dgBackEdges(nodes, edges) {
  const out = new Map(nodes.map(n => [n.id, edges.filter(e => e.from === n.id)])), state = {}, back = [];
  const visit = id => { state[id] = 1; for (const e of out.get(id) || []) { if (state[e.to] === 1) back.push(e); else if (!state[e.to]) visit(e.to); } state[id] = 2; };
  const indeg = id => edges.filter(e => e.to === id).length;
  [...nodes].sort((a, b) => indeg(a.id) - indeg(b.id)).forEach(n => { if (!state[n.id]) visit(n.id); });
  return back;
}
/* Does a source sentence state this link, and in which direction? Only the words between the two names count, so
   "Loop diuretics inhibit NKCC2, so sodium reabsorption falls" says diuretics ⊣ NKCC2, and says nothing about NKCC2 → reabsorption. */
function edgePolarity(e, a, b, sents) {
  if (e.sign === "0") return { state:"" };
  const wa = new Set(dgWords(a.label)), wb = new Set(dgWords(b.label)); let agree = null, clash = null;
  for (const s of sents) {
    const raw = s.split(/\s+/), st = raw.map(w => stem2(norm(w)));
    const ia = st.findIndex(w => wa.has(w)); if (ia < 0) continue;
    const ib = st.findIndex((w, k) => k > ia && wb.has(w)); if (ib < 0 || ib - ia > 12) continue;
    const between = raw.slice(ia + 1, ib).join(" "), d = dirOf(between);
    if (!d || hasNeg(between)) continue;
    if ((d === "up") === (e.sign === "+")) { agree = s; break; } else clash ||= s;
  }
  return agree ? { state:"ok", quote:agree.trim().slice(0, 300) } : clash ? { state:"clash", quote:clash.trim().slice(0, 300) } : { state:"" };
}
/* Free checks. Returns { ok, d } with a clean diagram, or { ok:false, why }. hay is the lecture and its sources; src is the sources alone. */
function checkDiagram(raw, hay, src = "") {
  if (!raw || typeof raw !== "object") return { ok:false, why:"there was no diagram" };
  const kind = DG_KINDS.includes(String(raw.kind || "").toLowerCase()) ? String(raw.kind).toLowerCase() : "causal", ids = new Map(), nodes = [];
  (Array.isArray(raw.nodes) ? raw.nodes : []).forEach((n, i) => {
    const id = String(n?.id ?? `n${i + 1}`).trim(), label = dgLabel(n?.label ?? n?.name);
    if (!id || !label || ids.has(id) || nodes.some(x => norm(x.label) === norm(label))) return;
    const node = { id, label, role:kind !== "argument" ? "" : /conclu/i.test(n?.role) ? "conclusion" : /object|rebut|attack|counter/i.test(n?.role) ? "objection" : "premise" };
    ids.set(id, node); nodes.push(node);
  });
  const seen = new Set(), edges = [];
  (Array.isArray(raw.edges) ? raw.edges : []).forEach(e => {
    const a = String(e?.from ?? e?.source ?? "").trim(), b = String(e?.to ?? e?.target ?? "").trim();
    if (!ids.has(a) || !ids.has(b) || a === b || seen.has(a + ">" + b)) return; seen.add(a + ">" + b);
    edges.push({ from:a, to:b, sign:kind === "process" ? "0" : dgSign(e.sign ?? e.polarity), label:dgLabel(e.label).slice(0, 24) });
  });
  const used = new Set(edges.flatMap(e => [e.from, e.to])), kept = nodes.filter(n => used.has(n.id));
  if (kept.length > DG_MAX_NODES || edges.length > DG_MAX_EDGES) return { ok:false, why:`it was too big to read (${kept.length} boxes and ${edges.length} links)` };
  if (kept.length < 3 || edges.length < 2) return { ok:false, why:"it was too small to add anything to the text" };
  const deg = id => [edges.filter(e => e.from === id).length, edges.filter(e => e.to === id).length];
  if (kind !== "argument" && kept.length <= 3 && edges.length === kept.length - 1 && kept.every(n => deg(n.id).every(x => x <= 1))) return { ok:false, why:"a chain of three boxes says no more than the sentence" };
  if (kind === "argument" && dgBackEdges(kept, edges).length) return { ok:false, why:"an argument map can't loop back on itself" };
  if (kind === "argument" && !kept.some(n => n.role === "conclusion")) { const sink = kept.find(n => !edges.some(e => e.from === n.id)); if (sink) sink.role = "conclusion"; }
  // Boxes named in the lecture or sources are drawn solid. Others are dashed, and too many of them means the picture isn't grounded.
  const H = new Set(dgWords(hay));
  kept.forEach(n => { const w = dgWords(n.label); n.schematic = w.length > 0 && w.filter(x => H.has(x)).length / w.length < .5; });
  const loose = kept.filter(n => n.schematic).length;
  if (loose / kept.length > .4) return { ok:false, why:`${loose} of its ${kept.length} boxes aren't named in your lecture or sources` };
  // Direction: a link your sources state the other way round is a clash. Two clashes and the diagram isn't shown.
  const sents = sentences(String(src || hay).replace(/\[S\d+ · [^\]\n]*\]/g, " ").replace(/\n+={3,}\n+/g, ". ").replace(/\n+/g, " ")).map(t => t.trim()).filter(s => s.length > 15 && s.length < 700); // Source headers and separators aren't sentences.
  if (kind !== "process") edges.forEach(e => { const c = edgePolarity(e, ids.get(e.from), ids.get(e.to), sents); if (c.state) { e.check = c.state; e.quote = c.quote; } });
  const clash = edges.filter(e => e.check === "clash").length;
  if (clash >= 2) return { ok:false, why:`${clash} of its links point the opposite way to your sources` };
  return { ok:true, d:{ kind, title:String(raw.title || "").trim().slice(0, 80), nodes:kept, edges, fromSource:!!src } };
}
/* ---------- Layout: layered, with crossings reduced by averaging neighbours' positions ---------- */
function dgLines(label, max = 15) { const out = []; let cur = ""; String(label).split(" ").forEach(w => { if (cur && (cur + " " + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }); if (cur) out.push(cur); return out.slice(0, 3); }
function dgLayout(d, tb) {
  const back = new Set(dgBackEdges(d.nodes, d.edges)), fwd = d.edges.filter(e => !back.has(e)), layer = {};
  d.nodes.forEach(n => { layer[n.id] = 0; });
  for (let k = 0; k < d.nodes.length; k++) fwd.forEach(e => { if (layer[e.to] < layer[e.from] + 1) layer[e.to] = layer[e.from] + 1; });
  const L = Math.max(0, ...Object.values(layer)) + 1, rows = Array.from({ length:L }, () => []);
  d.nodes.forEach(n => rows[layer[n.id]].push(n.id));
  const pos = id => rows[layer[id]].indexOf(id), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  for (let s = 0; s < 4; s++) {
    for (let r = 1; r < L; r++) { const k = Object.fromEntries(rows[r].map(id => { const p = fwd.filter(e => e.to === id).map(e => pos(e.from)); return [id, p.length ? mean(p) : pos(id)]; })); rows[r].sort((a, b) => k[a] - k[b]); }
    for (let r = L - 2; r >= 0; r--) { const k = Object.fromEntries(rows[r].map(id => { const p = fwd.filter(e => e.from === id).map(e => pos(e.to)); return [id, p.length ? mean(p) : pos(id)]; })); rows[r].sort((a, b) => k[a] - k[b]); }
  }
  const box = {}, GAP = 16, STEP = tb ? 50 : 58;
  d.nodes.forEach(n => { const lines = dgLines(n.label); box[n.id] = { lines, w:Math.max(64, Math.min(150, Math.max(...lines.map(x => x.length)) * 7.4 + 22)), h:lines.length * 16 + 14 }; });
  // Rows run down the page (tb) or across it. Each row is centred on the widest.
  const along = r => rows[r].reduce((a, id) => a + (tb ? box[id].w : box[id].h) + GAP, -GAP), thick = r => Math.max(...rows[r].map(id => tb ? box[id].h : box[id].w));
  const span = Math.max(...rows.map((_, r) => along(r))); let at = 12;
  rows.forEach((row, r) => { let c = 12 + (span - along(r)) / 2; const t = thick(r);
    row.forEach(id => { const b = box[id]; if (tb) { b.x = c; b.y = at + (t - b.h) / 2; c += b.w + GAP; } else { b.y = c; b.x = at + (t - b.w) / 2; c += b.h + GAP; } });
    at += t + STEP; });
  const W = tb ? span + 24 + (back.size ? 46 : 0) : at - STEP + 12, H = tb ? at - STEP + 12 : span + 24 + (back.size ? 46 : 0);
  return { box, back, W, H };
}
/* ---------- Perturbation: block or raise one box and follow the signed links ---------- */
/* The first effect follows the links forward from the box you changed. A link that loops back towards it is feedback: it doesn't
   reverse the first effect, it pushes back on it (compensation) or pushes it further, and it's reported that way. Only two forward
   routes pulling opposite ways make an effect "depends", since then sign alone can't settle it. */
function knockEffects(d, start, dir) {
  const signed = d.edges.filter(e => e.sign !== "0"), fb = new Set(), state = {};
  const visit = id => { state[id] = 1; for (const e of signed.filter(e => e.from === id)) { if (e.to === start || state[e.to] === 1) fb.add(e); else if (!state[e.to]) visit(e.to); } state[id] = 2; };
  visit(start);
  const fwd = signed.filter(e => !fb.has(e)), eff = new Map([[start, dir]]), order = [], q = [start], mixed = new Set(); let guard = 0;
  while (q.length && guard++ < 400) {
    const a = q.shift(), v = eff.get(a);
    fwd.filter(e => e.from === a).forEach(e => {
      const nv = v * (e.sign === "+" ? 1 : -1);
      if (!eff.has(e.to)) { eff.set(e.to, nv); order.push(e.to); q.push(e.to); }
      else if (eff.get(e.to) !== nv) mixed.add(e.to);
    });
  }
  const spread = [...mixed]; while (spread.length) { const a = spread.shift(); fwd.filter(e => e.from === a).forEach(e => { if (!mixed.has(e.to)) { mixed.add(e.to); spread.push(e.to); } }); }
  const offset = new Set(), boost = new Set();
  fb.forEach(e => { if (e.to === start || !eff.has(e.from) || !eff.has(e.to) || mixed.has(e.to) || mixed.has(e.from)) return; (eff.get(e.from) * (e.sign === "+" ? 1 : -1) === eff.get(e.to) ? boost : offset).add(e.to); });
  return { order, effect:id => mixed.has(id) ? 0 : eff.get(id), offset, boost };
}
