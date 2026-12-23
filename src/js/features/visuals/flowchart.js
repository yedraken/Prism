/* Draws boxes and arrows (core/flowchart.js decides where they go). The drawing tool uses the same shapes, so what you draw is what you get. */
function flowBoxSvg(n, b, i) {
  const { x, y, w, h } = b, l = x - w / 2, t = y - h / 2, f = v => v.toFixed(1), cls = `fbox ${n.shape} ${n.color || ""}`, words = plainMath(n.label).split(/\s+/), lines = [""];
  words.forEach(q => { const k = lines.length - 1; if (lines[k] && (lines[k] + " " + q).length > b.chars) lines.push(q); else lines[k] += (lines[k] ? " " : "") + q; });
  const shape = n.shape === "ask" ? `<polygon class="${cls}" points="${f(l)},${f(y)} ${f(l + 15)},${f(t)} ${f(l + w - 15)},${f(t)} ${f(l + w)},${f(y)} ${f(l + w - 15)},${f(t + h)} ${f(l + 15)},${f(t + h)}"/>` : n.shape === "note" ? `<path class="${cls}" d="M${f(l)} ${f(t)}H${f(l + w - 10)}L${f(l + w)} ${f(t + 10)}V${f(t + h)}H${f(l)}Z"/>` : `<rect class="${cls}" x="${f(l)}" y="${f(t)}" width="${w}" height="${h}" rx="${n.shape === "round" ? h / 2 : 8}"/>`;
  return `<g>${shape}<text class="vz-l" text-anchor="middle" font-size="12.5">${lines.map((s, k) => `<tspan x="${f(x)}" y="${f(y + (k - (lines.length - 1) / 2) * 15 + 4.3)}">${esc(s)}</tspan>`).join("")}</text></g>`;
}
function flowEdgeSvg(e, p) { return `<path class="flink" d="${p.d}"/>${e.kind === "line" ? "" : vHead(p.end.x, p.end.y, p.angle, "fhead")}${e.kind === "both" ? vHead(p.start.x, p.start.y, p.out ? p.out : 0, "fhead") : ""}`; }
const flowPairs = edges => edges.map(e => edges.some(o => o !== e && o.a === e.b && o.b === e.a));
visualDraw.flowchart = v => {
  const g = flowLayout(v), pair = flowPairs(v.edges), paths = v.edges.map((e, i) => flowPath(g.at[e.a], g.at[e.b], g.routes?.[i], pair[i], g.at.filter((_, k) => k !== e.a && k !== e.b)));
  // An arrow that bends round a box may go outside them all.
  let left = 0, right = g.W; if (!g.routes) paths.forEach((p, i) => { const half = v.edges[i].label ? Math.min(50, v.edges[i].label.length * 3.4) + 4 : 6; left = Math.min(left, p.mid.x - half); right = Math.max(right, p.mid.x + half); }); if (right - left < 200) { const more = (200 - right + left) / 2; left -= more; right += more; } const W = right - left;
  // Two labels side by side would read as one phrase, so the second drops a line.
  const seen = []; v.edges.forEach((e, i) => { if (!e.label) return; const m = paths[i].mid, half = Math.min(48, e.label.length * 3.3); for (let k = 0; k < 4 && seen.some(s => Math.abs(s.y - m.y) < 13 && Math.abs(s.x - m.x) < s.half + half + 12); k++) m.y += 15; seen.push({ x:m.x, y:m.y, half }); });
  const words = v.edges.map((e, i) => e.label ? vText(paths[i].mid.x + (paths[i].mid.side ? -4 : 0), paths[i].mid.y, e.label, { at:paths[i].mid.side ? "end" : "middle", size:11.5, cls:"halo flabel", w:96 }) : "").join("");
  return `<div class="vz-pan"${W > 360 ? ` role="region" tabindex="0" aria-label="Flowchart, scrolls sideways"` : ""}>${vSvg(W, g.H, v.edges.map((e, i) => flowEdgeSvg(e, paths[i])).join("") + v.nodes.map((n, i) => flowBoxSvg(n, g.at[i], i)).join("") + words, v.title).replace(/viewBox="0 0 /, `viewBox="${left.toFixed(0)} 0 `).replace("<svg ", `<svg style="${W > 360 ? `width:${Math.round(W * .92)}px;max-width:none` : `max-width:${Math.round(W * 1.12)}px`}" `)}</div>`;
};
