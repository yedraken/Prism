/* Boxes and arrows. The writer gives only what leads to what and this lays it out. A drawing of yours keeps where you put things:
   Is it raining? (ask) @ 120 40
   Is it raining? -> Take an umbrella | yes */
const FLOW_SHAPES = { ask:"ask", question:"ask", decision:"ask", start:"round", end:"round", round:"round", note:"note", box:"box", step:"box" }, FLOW_COLOURS = ["blue", "green", "red", "amber", "grey"];
const flowName = x => vClean(String(x).replace(/^\[|\]$/g, ""), 90);
const flowLabel = id => id.replace(/ #\d+$/, ""); // "Boil #2" is a second box that also says Boil.
function readFlow(lines, max = 24) {
  const nodes = [], edges = [], find = (id, make = true) => { let i = nodes.findIndex(n => n.id === id); if (i < 0) i = nodes.findIndex(n => norm(n.id) === norm(id) && !/#\d+$/.test(id)); if (i < 0 && make && id && nodes.length < max) i = nodes.push({ id, label:flowLabel(id), shape:/\?$/.test(flowLabel(id)) ? "ask" : "box", color:"" }) - 1; return i; };
  const tag = text => { const at = /\s*@\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*$/.exec(text), body = at ? text.slice(0, at.index) : text, t = /\s*\(([a-z ]+)\)\s*$/i.exec(body), words = t?.[1].toLowerCase().trim().split(/\s+/) || [], ours = words.length && words.every(w => FLOW_SHAPES[w] || FLOW_COLOURS.includes(w)); return { id:flowName(ours ? body.slice(0, t.index) : body), shape:ours ? FLOW_SHAPES[words.find(w => FLOW_SHAPES[w])] : undefined, color:ours ? words.find(w => FLOW_COLOURS.includes(w)) : undefined, x:at ? +at[1] : undefined, y:at ? +at[2] : undefined }; };
  const place = text => { const t = tag(text), i = find(t.id); if (i >= 0) ["shape", "color", "x", "y"].forEach(k => { if (t[k] !== undefined) nodes[i][k] = t[k]; }); return i; };
  for (const l of lines) {
    const c = vCells(l), parts = c[0].split(/\s*(<->|<-->|↔|--?>|→|=>|\s--\s)\s*/);
    if (parts.length < 3) { place(c[0]); continue; }
    for (let i = 0; i + 2 < parts.length && edges.length < 48; i += 2) { const a = place(parts[i]), b = place(parts[i + 2]), op = parts[i + 1].trim(); if (a < 0 || b < 0) continue; edges.push({ a, b, label:vClean(c[1] || "", 40), kind:/^<|↔/.test(op) ? "both" : op === "--" ? "line" : "arrow" }); }
  }
  return nodes.length >= 2 && edges.length ? { nodes, edges } : null;
}
/* How big a box has to be for its words. */
function flowSize(n) {
  const words = plainMath(n.label).split(/\s+/), long = Math.max(3, ...words.map(w => w.length)), all = plainMath(n.label).length, chars = Math.max(Math.min(long, 17), Math.min(17, Math.ceil(all / Math.max(1, Math.ceil(all / 17))))), w = Math.round(Math.max(62, chars * 6.8 + 20)); let lines = 1, at = 0;
  words.forEach(x => { if (at && at + 1 + x.length > chars) { lines++; at = x.length; } else at += (at ? 1 : 0) + x.length; });
  return n.shape === "ask" ? { w:w + 26, h:Math.max(44, lines * 15 + 24), lines, chars } : { w, h:Math.max(36, lines * 15 + 16), lines, chars };
}
/* Rows from top to bottom, each arrow pointing down where it can. A long arrow holds a place in every row it crosses, so it goes round the
   boxes between, and rows are reordered to uncross the arrows. One that has to go back up runs along the side. */
function flowLayout(g) {
  const size = g.nodes.map(flowSize), N = g.nodes.length;
  if (g.nodes.every(n => Number.isFinite(n.x) && Number.isFinite(n.y))) {
    const l = Math.min(...g.nodes.map((n, i) => n.x - size[i].w / 2)) - 10, t = Math.min(...g.nodes.map((n, i) => n.y - size[i].h / 2)) - 10, at = g.nodes.map((n, i) => ({ ...size[i], x:n.x - l, y:n.y - t }));
    return { at, W:Math.max(...at.map(b => b.x + b.w / 2)) + 10, H:Math.max(...at.map(b => b.y + b.h / 2)) + 10, routes:null };
  }
  const state = [], back = new Set(), out = i => g.edges.filter(e => e.a === i), walk = i => { state[i] = 1; out(i).forEach(e => { if (e.a === e.b || state[e.b] === 1) back.add(e); else if (!state[e.b]) walk(e.b); }); state[i] = 2; };
  g.nodes.map((_, i) => i).sort((x, y) => g.edges.some(e => e.b === x) - g.edges.some(e => e.b === y)).forEach(i => { if (!state[i]) walk(i); });
  const row = Array(N).fill(0), fwd = g.edges.filter(e => !back.has(e)); for (let k = 0; k < N; k++) fwd.forEach(e => { if (row[e.b] < row[e.a] + 1) row[e.b] = row[e.a] + 1; });
  // A box with nothing above it sits just above what it leads to.
  g.nodes.forEach((_, i) => { if (!fwd.some(e => e.b === i)) { const next = fwd.filter(e => e.a === i).map(e => row[e.b]); if (next.length) row[i] = Math.max(0, Math.min(...next) - 1); } });
  const R = Math.max(...row) + 1, rows = Array.from({ length:R }, () => []), cells = g.nodes.map((_, i) => ({ i, w:size[i].w, h:size[i].h, row:row[i], up:[], down:[] })); cells.forEach(c => rows[c.row].push(c));
  const paths = new Map(); fwd.forEach(e => { let from = cells[e.a]; const path = []; for (let r = row[e.a] + 1; r < row[e.b]; r++) { const d = { w:14, h:0, row:r, up:[from], down:[] }; from.down.push(d); rows[r].push(d); path.push(d); from = d; } from.down.push(cells[e.b]); cells[e.b].up.push(from); paths.set(e, path); });
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  for (let s = 0; s < 8; s++) (s % 2 ? [...rows].reverse() : rows).forEach(line => { const key = new Map(line.map((c, k) => { const near = s % 2 ? c.down : c.up; return [c, near.length ? mean(near.map(x => rows[x.row].indexOf(x) / Math.max(1, rows[x.row].length - 1))) : k / Math.max(1, line.length - 1)]; })); line.sort((a, b) => key.get(a) - key.get(b)); });
  const GAP = 16; rows.forEach(line => { let x = 0; line.forEach(c => { c.x = x + c.w / 2; x += c.w + GAP; }); const w = x - GAP; line.forEach(c => { c.x -= w / 2; }); });
  for (let s = 0; s < 14; s++) (s % 2 ? [...rows].reverse() : rows).forEach(line => {
    const want = line.map(c => { const near = s % 2 ? c.down : c.up; return near.length ? mean(near.map(x => x.x)) : c.x; }), left = [...want], right = [...want];
    for (let k = 1; k < line.length; k++) left[k] = Math.max(left[k], left[k - 1] + (line[k - 1].w + line[k].w) / 2 + GAP); for (let k = line.length - 2; k >= 0; k--) right[k] = Math.min(right[k], right[k + 1] - (line[k + 1].w + line[k].w) / 2 - GAP); line.forEach((c, k) => { c.x = (left[k] + right[k]) / 2; });
  });
  let y = 10; rows.forEach((line, r) => { const h = Math.max(24, ...line.map(c => c.h)); line.forEach(c => { c.y = y + h / 2; }); y += h + (fwd.some(e => e.label && row[e.a] === r) ? 44 : 34); });
  const all = rows.flat(), l = Math.min(...all.map(c => c.x - c.w / 2)) - 10; all.forEach(c => { c.x -= l; }); let W = Math.max(...all.map(c => c.x + c.w / 2)) + 10; const H = Math.max(...cells.map(c => c.y + c.h / 2)) + 10;
  const loops = [...back].sort((p, q) => Math.abs(row[p.a] - row[p.b]) - Math.abs(row[q.a] - row[q.b])), lanes = loops.map(e => { W += e.a === e.b ? 0 : 18; return W - 12; });
  return { at:cells.map(c => ({ x:c.x, y:c.y, w:c.w, h:c.h, lines:size[c.i].lines, chars:size[c.i].chars })), W, H, routes:g.edges.map(e => back.has(e) ? { lane:lanes[loops.indexOf(e)] } : { via:paths.get(e).map(d => ({ x:d.x, y:d.y })) }) };
}
/* Where a straight line from one box leaves it, on the way to a point. */
function flowBorder(b, to, gap = 3) { const dx = to.x - b.x || 1e-6, dy = to.y - b.y || 1e-6, k = Math.min((b.w / 2 + gap) / Math.abs(dx), (b.h / 2 + gap) / Math.abs(dy)); return { x:b.x + dx * k, y:b.y + dy * k }; }
/* The gentlest bend that keeps an arrow clear of the boxes between its ends: straight if it can be, and further out only as needed. */
function flowBend(a, b, others, pair) {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, at = off => ({ x:(a.x + b.x) / 2 + nx * off, y:(a.y + b.y) / 2 + ny * off });
  const hits = m => { let n = 0; for (let t = .04; t < 1; t += .04) { const x = (1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t * t * b.x, y = (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t * t * b.y; if (others.some(o => Math.abs(x - o.x) < o.w / 2 + 5 && Math.abs(y - o.y) < o.h / 2 + 5)) n++; } return n; };
  const first = pair ? 21 : 0, tries = [first, ...[34, 60, 90, 125, 165, 210, 260].flatMap(k => [k, -k])]; let best = null; for (const off of tries) { const m = at(off), n = hits(m); if (!n) return m; if (!best || n < best.n) best = { m, n }; } return best.m;
}
/* An arrow as a path, with where its head points and where its words go. */
function flowPath(a, b, route, pair = false, others = []) {
  const f = n => n.toFixed(1), last = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  if (a === b) { const x = a.x + a.w / 2, y = a.y; return { d:`M${f(x)} ${f(y - 8)}C${f(x + 30)} ${f(y - 22)} ${f(x + 30)} ${f(y + 22)} ${f(x + 3)} ${f(y + 8)}`, end:{ x:x + 3, y:y + 8 }, angle:Math.PI * .85, start:{ x, y:y - 8 }, out:0, mid:{ x:x + 26, y } }; }
  if (route?.lane) { const s = { x:a.x + a.w / 2, y:a.y }, e = { x:b.x + b.w / 2 + 3, y:b.y }, x = route.lane, up = e.y < s.y ? -1 : 1, r = Math.min(9, Math.abs(e.y - s.y) / 2); return { d:`M${f(s.x)} ${f(s.y)}H${f(x - r)}Q${f(x)} ${f(s.y)} ${f(x)} ${f(s.y + up * r)}V${f(e.y - up * r)}Q${f(x)} ${f(e.y)} ${f(x - r)} ${f(e.y)}H${f(e.x)}`, end:e, angle:Math.PI, start:s, out:0, mid:{ x:x - 4, y:(s.y + e.y) / 2, side:true } }; }
  if (route) {
    const pts = [...route.via, b], next = pts[0], prev = route.via[route.via.length - 1] || a, lean = (box, to, k) => Math.max(-box.w * .3, Math.min(box.w * .3, (to.x - box.x) * k)), s = { x:a.x + lean(a, next, .45), y:a.y + a.h / 2 }, e = { x:b.x + lean(b, prev, .3), y:b.y - b.h / 2 - 3 };
    let d = `M${f(s.x)} ${f(s.y)}`, p = s; [...route.via, e].forEach(q => { const m = (p.y + q.y) / 2; d += `C${f(p.x)} ${f(m)} ${f(q.x)} ${f(m)} ${f(q.x)} ${f(q.y)}`; p = q; });
    const first = route.via[0] || e; return { d, end:e, angle:Math.PI / 2, start:s, out:-Math.PI / 2, mid:{ x:(s.x + first.x) / 2 + (first.x - s.x) * .06, y:(s.y + first.y) / 2 } };
  }
  const m = flowBend(a, b, others, pair), s = flowBorder(a, m), e = flowBorder(b, m);
  return { d:`M${f(s.x)} ${f(s.y)}Q${f(m.x)} ${f(m.y)} ${f(e.x)} ${f(e.y)}`, end:e, angle:last(m, e), start:s, out:last(m, s), mid:{ x:(s.x + 2 * m.x + e.x) / 4, y:(s.y + 2 * m.y + e.y) / 4 } };
}
visualForm("flowchart", { name:"Flowchart, or boxes and arrows", group:"happens", for:"steps that branch, meet again or loop back, or any map of what leads to what", read:lines => readFlow(lines) });

/* ---------- Drawings, as text and back ---------- */
/* A pen line keeps its shape with far fewer points. */
function penSimple(pts, near = .7) {
  if (pts.length < 3) return pts; const [a, b] = [pts[0], pts[pts.length - 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], d = len ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; at = i; } }
  return far > near ? [...penSimple(pts.slice(0, at + 1), near).slice(0, -1), ...penSimple(pts.slice(at), near)] : [a, b];
}
const drawSafe = t => String(t || "").replace(/\s+/g, " ").replace(/\|/g, "/").replace(/(<?-+>|→|↔|=>)/g, "–").trim();
function flowText(g) {
  const seen = new Map(), ids = g.nodes.map(n => { const l = drawSafe(n.label).replace(/ #\d+$/, "") || "…", k = norm(l) || l, c = (seen.get(k) || 0) + 1; seen.set(k, c); return c > 1 ? `${l} #${c}` : l; }), at = new Map(g.nodes.map((n, i) => [n.id, i]));
  return [...g.nodes.map((n, i) => `${ids[i]} (${[n.shape === "round" ? "start" : n.shape || "box", n.color].filter(Boolean).join(" ")}) @ ${Math.round(n.x)} ${Math.round(n.y)}`), ...g.edges.filter(e => at.has(e.a) && at.has(e.b)).map(e => `${ids[at.get(e.a)]} ${{ both:"<->", line:"--" }[e.kind] || "->"} ${ids[at.get(e.b)]}${e.label ? ` | ${drawSafe(e.label)}` : ""}`)].join("\n");
}
const drawNumber = n => +(+n).toFixed(1);
const shapesText = s => [`size: ${s.w} x ${s.h}`, ...s.list.map(x => `${x.shape} ${x.n.map(drawNumber).join(" ")}${x.color ? " " + x.color : ""}${x.dash ? " dashed" : ""}${x.fill ? " fill" : ""}${x.label ? ` | ${drawSafe(x.label)}` : ""}`)].join("\n");
/* The letters in a formula that could be anything, so each can have a slider. */
function formulaLetters(text) {
  const out = []; for (const w of plainMath(text, false).match(/[A-Za-zα-ωΑ-Ω]+/g) || []) { if (Object.hasOwn(FORMULA_FUNCTIONS, w) || Object.hasOwn(FORMULA_NUMBERS, w) || w === "x") continue; (w.length > 3 ? [w] : [...w]).forEach(l => { if (l !== "x" && !Object.hasOwn(FORMULA_NUMBERS, l) && !out.includes(l)) out.push(l); }); }
  return out.slice(0, 4);
}
const formulaBody = t => String(t || "").replace(/^\s*(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, "").trim();
function graphText(g) {
  const rows = g.rows.map(formulaBody).filter(Boolean), letters = [...new Set(rows.flatMap(formulaLetters))].slice(0, 4), r = n => +(+n).toPrecision(4);
  return [...letters.map(k => { const v = g.vars[k] || { at:1, lo:-10, hi:10 }; return `slider: ${k} = ${r(v.at)} | ${r(v.lo)} to ${r(v.hi)}`; }), ...rows.map(t => `curve: y = ${drawSafe(t)}`), `x: ${r(g.x[0])} to ${r(g.x[1])}${g.xName ? ` | ${drawSafe(g.xName)}` : ""}`, g.y ? `y: ${r(g.y[0])} to ${r(g.y[1])}${g.yName ? ` | ${drawSafe(g.yName)}` : ""}` : g.yName ? `y: ${drawSafe(g.yName)}` : "", ...g.points.map(p => `point: ${r(p.x)}, ${r(p.y)}${p.label ? ` | ${drawSafe(p.label)}` : ""}`)].filter(Boolean).join("\n");
}
