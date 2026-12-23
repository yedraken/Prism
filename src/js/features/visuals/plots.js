/* The diagrams that need lines and curves. Drawn 340 units wide, about the width of a phone, so 12 units is readable text. */
const vText = (x, y, s, { at = "middle", size = 12, cls = "", w = 0 } = {}) => {
  const words = plainMath(s).split(/\s+/), lines = [], fit = w ? Math.max(4, Math.floor(w / (size * .54))) : 999;
  for (const word of words) for (const bit of word.match(new RegExp(`.{1,${fit}}`, "gu")) || []) { const l = lines.length - 1; if (l >= 0 && (lines[l] + " " + bit).length <= fit) lines[l] += " " + bit; else lines.push(bit); }
  if (w && lines.length > 3) { lines.length = 3; lines[2] = lines[2].slice(0, fit - 1) + "…"; }
  return `<text class="${cls}" x="${x.toFixed(1)}" y="${(y - (lines.length - 1) * size * .58 + size * .35).toFixed(1)}" text-anchor="${at}" font-size="${size}">${lines.map((l, i) => `<tspan x="${x.toFixed(1)}"${i ? ` dy="${(size * 1.16).toFixed(1)}"` : ""}>${esc(l)}</tspan>`).join("")}</text>`;
};
const vSvg = (w, h, inner, title) => `<svg viewBox="0 0 ${w} ${Math.round(h)}" role="img" aria-label="${esc(plainMath(title || "Diagram"))}">${inner}</svg>`;
const vHead = (x, y, angle, cls = "") => { const p = a => `${(x - 8 * Math.cos(angle + a)).toFixed(1)},${(y - 8 * Math.sin(angle + a)).toFixed(1)}`; return `<polygon class="head ${cls}" points="${x.toFixed(1)},${y.toFixed(1)} ${p(.45)} ${p(-.45)}"/>`; };
/* Curves and points on a pair of axes. */
function vPlot({ xr, yr, x = "", y = "", curves = [], ghosts = [], points = [], area = "", cats = null, title = "" }) {
  const W = 340, H = 224, ty = niceTicks(yr[0], yr[1], 4), tx = cats ? null : niceTicks(xr[0], xr[1], 5), tw = tickWords(ty), xw = tx && tickWords(tx, xr[0] >= 1000 && xr[1] <= 2200 && /\b(?:years?|dates?)\b/i.test(x)), wide = Math.max(...tw.map(t => t.length)) * 6.2 + 12, L = Math.min(84, Math.max(26, wide)), R = 12, T = y ? 24 : 10, B = x ? 40 : 24;
  const X = v => L + (v - xr[0]) / (xr[1] - xr[0]) * (W - L - R), Y = v => H - B - (v - yr[0]) / (yr[1] - yr[0]) * (H - T - B), cut = v => Math.max(T - 6, Math.min(H - B + 6, Y(v)));
  const path = pts => { let d = "", pen = false; for (const [a, b] of pts) { if (!Number.isFinite(b) || b > yr[1] + (yr[1] - yr[0]) * .03 || b < yr[0] - (yr[1] - yr[0]) * .03) { pen = false; continue; } d += `${pen ? "L" : "M"}${X(a).toFixed(1)} ${cut(b).toFixed(1)}`; pen = true; } return d; };
  let s = ty.map((t, i) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/>${vText(L - 6, Y(t), tw[i], { at:"end", size:10.5, cls:"tick" })}`).join("");
  if (cats) { const every = Math.ceil(cats.length / Math.max(2, Math.floor((W - L - R) / (Math.max(...cats.map(c => c.length)) * 6 + 8)))); s += cats.map((c, i) => i % every ? "" : vText(X(i), H - B + 13, c, { size:10.5, cls:"tick" })).join(""); }
  else s += tx.map((t, i) => vText(X(t), H - B + 13, xw[i], { size:10.5, cls:"tick" })).join("");
  s += `<line class="axis" x1="${L}" x2="${W - R}" y1="${Y(Math.min(yr[1], Math.max(yr[0], 0))).toFixed(1)}" y2="${Y(Math.min(yr[1], Math.max(yr[0], 0))).toFixed(1)}"/>`;
  if (!cats && xr[0] < 0 && xr[1] > 0) s += `<line class="axis" y1="${T}" y2="${H - B}" x1="${X(0).toFixed(1)}" x2="${X(0).toFixed(1)}"/>`;
  if (area) s += `<path class="area" d="${area.length ? `M${X(area[0][0]).toFixed(1)} ${cut(0).toFixed(1)}` + area.map(p => `L${X(p[0]).toFixed(1)} ${cut(p[1]).toFixed(1)}`).join("") + `L${X(area[area.length - 1][0]).toFixed(1)} ${cut(0).toFixed(1)}Z` : ""}"/>`;
  s += ghosts.map((p, i) => `<path class="ghost" style="--c:var(--vz${i})" d="${path(p)}"/>`).join("") + curves.map((p, i) => `<path class="curve" style="--c:var(--vz${i})" d="${path(p)}"/>`).join("");
  s += points.filter(p => p.x >= xr[0] && p.x <= xr[1] && p.y >= yr[0] && p.y <= yr[1]).map(p => `<circle class="dot" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.small ? 3.4 : 4.6}"/>${p.label ? vText(Math.min(W - 6, Math.max(L + 4, X(p.x) + (X(p.x) > W - 90 ? -8 : 8))), Y(p.y) - 9, p.label, { at:X(p.x) > W - 90 ? "end" : "start", size:11.5, cls:"halo" }) : ""}`).join("");
  if (y) s += vText(2, 9, y, { at:"start", size:11, cls:"name" }); if (x) s += vText((L + W - R) / 2, H - 8, x, { size:11, cls:"name" });
  return vSvg(W, H, s, title).replace("<svg ", `<svg data-plot="${[L, R, T, B, ...xr, ...yr].join()}" `); // So the drawing tool can turn a touch into numbers.
}
const vPad = (lo, hi, zero = false) => { if (zero && lo > 0 && lo < hi * .6) lo = 0; if (!(hi > lo)) { lo -= 1; hi += 1; } const p = (hi - lo) * .06; return [lo === 0 ? 0 : lo - p, hi + p]; };
/* What a model shows for one setting of its sliders. */
function modelState(v, at) {
  const values = { ...at }; const outs = v.outs.map(o => values[o.key] = o.f.run(values));
  const curves = v.curves.map(c => Array.from({ length:181 }, (_, i) => { const x = v.x.range[0] + (v.x.range[1] - v.x.range[0]) * i / 180; return [x, c.f.run({ ...values, x })]; }));
  return { values, outs, curves };
}
function modelView(v, at) {
  const now = modelState(v, at), first = modelState(v, Object.fromEntries(v.sliders.map(s => [s.key, s.start]))), moved = v.sliders.some(s => at[s.key] !== s.start);
  const outs = v.outs.length ? `<div class="vz-outs">${v.outs.map((o, i) => { const a = first.outs[i], b = now.outs[i], d = moved && Number.isFinite(a) && Number.isFinite(b) && Math.abs(b - a) > Math.abs(a) * 1e-9; return `<div><small>${typeset(o.label)}</small><b>${/^[£$€]$/.test(o.unit) ? o.unit : ""}${niceNumber(b)}${o.unit && !/^[£$€]$/.test(o.unit) ? `${/^[%°]/.test(o.unit) ? "" : " "}${esc(plainMath(o.unit))}` : ""}</b><small class="muted">${d ? `${b > a ? "up" : "down"} from ${niceNumber(a)}` : moved ? "no change" : " "}</small></div>`; }).join("")}</div>` : "";
  if (!v.curves.length) return outs;
  let yr = v.y.range;
  if (!yr) { const all = [...first.curves, ...now.curves].flat().map(p => p[1]).filter(Number.isFinite).sort((a, b) => a - b); if (!all.length) return outs; const q = f => all[Math.floor((all.length - 1) * f)], lo = q(.02), hi = q(.98), wild = all[all.length - 1] - all[0] > 12 * (hi - lo) && hi > lo; yr = wild ? vPad(lo, hi, true) : vPad(all[0], all[all.length - 1], true); }
  const area = v.area ? now.curves[0].filter(p => p[0] >= v.area[0] && p[0] <= v.area[1] && Number.isFinite(p[1])) : "";
  const points = v.points.map(p => ({ x:p.a.run(now.values), y:p.b.run({ ...now.values, x:p.a.run(now.values) }), label:p.label }));
  return vKeys(v.curves.length > 1 ? v.curves : [], c => c.label === c.source.slice(0, 60) ? formulaShown(c.source) : typeset(c.label)) + vPlot({ xr:v.x.range, yr, x:v.x.label, y:v.y.label, curves:now.curves, ghosts:moved ? first.curves : [], points, area, title:v.title }) + (moved ? `<p class="vz-cap">Dashed: where it started.</p>` : "") + outs;
}
/* A typed formula, set as maths: P*(1+r/100)^x reads as it would on paper. */
function formulaShown(source) {
  if (/[$\\]/.test(source)) return typeset(source);
  const tex = source.replace(/\babs\(([^()|]*)\)/g, "|$1|").replace(/\bsqrt\(([^()]*)\)/g, "\\sqrt{$1}").replace(/\^\(([^()]*)\)/g, "^{$1}").replace(/\^(-?\w{2,})/g, "^{$1}").replace(/\b(sin|cos|tan|ln|log|exp|min|max)\b/g, "\\$1 ").replace(/(?<![\\\w])([A-Za-z]{2,})(?![\w{])/g, "\\mathrm{$1}").replace(/(\d)\s*\*\s*(\d)/g, "$1\\times $2").replace(/\*/g, "\\,").replace(/%/g, "\\%");
  return (!/\bif\(/.test(source) && formulaMarkup(tex, false)) || esc(plainMath(source.replace(/\*/g, " × ")));
}
Object.assign(visualDraw, {
  graph(v) {
    const at = v.at ||= Object.fromEntries(v.sliders.map(s => [s.key, s.start])), rule = [...v.curves.filter(c => v.sliders.length || plainMath(c.label) !== plainMath(c.source)).map(c => c.source), ...v.outs.map(o => o.source)].slice(0, 4);
    return `<div class="vz-live">${modelView(v, at)}</div>${v.sliders.map(s => `<label class="vz-slide"><span>${typeset(s.label)}</span><output>${niceNumber(at[s.key])}</output><input type="range" data-vz-slide="${esc(s.key)}" min="${s.lo}" max="${s.hi}" step="${s.step}" value="${at[s.key]}"></label>`).join("")}${rule.length ? `<p class="vz-rule">${rule.map(formulaShown).join("<br>")}</p>` : ""}`;
  },
  line(v) {
    const nums = v.rows.map(r => vNumber(r.label)), numeric = nums.every(Number.isFinite) && nums.every((x, i) => !i || x > nums[i - 1]), all = v.rows.flatMap(r => r.values).filter(Number.isFinite), n = v.rows[0].values.length;
    const xr = numeric ? [nums[0], nums[nums.length - 1]] : [0, v.rows.length - 1], xs = numeric ? nums : v.rows.map((_, i) => i), year = numeric && nums.every(x => Number.isInteger(x) && x > 999 && x < 2200);
    const plot = vPlot({ xr, yr:vPad(Math.min(...all), Math.max(...all), true), x:v.x, y:v.y, curves:Array.from({ length:n }, (_, k) => v.rows.map((r, i) => [xs[i], r.values[k]])), points:n === 1 && v.rows.length <= 14 ? v.rows.map((r, i) => ({ x:xs[i], y:r.values[0], small:true })) : [], cats:numeric && !year ? null : numeric ? null : v.rows.map(r => plainMath(r.label)), title:v.title });
    return vKeys(v.names) + (year ? plot.replace(/>([12]),(\d{3})<\/tspan>/g, ">$1$2</tspan>") : plot); // Years don't take a comma.
  },
  scatter:v => vPlot({ xr:vPad(Math.min(...v.points.map(p => p.x)), Math.max(...v.points.map(p => p.x))), yr:vPad(Math.min(...v.points.map(p => p.y)), Math.max(...v.points.map(p => p.y))), x:v.x, y:v.y, points:v.points.map(p => ({ ...p, small:v.points.length > 14 })), title:v.title }),
  // Nodes sit on a ring, so no link can run behind another node.
  network(v) {
    const n = v.nodes.length, W = 340, rx = 112, ry = n <= 2 ? 1 : n <= 4 ? 88 : n <= 6 ? 124 : 158, H = ry * 2 + 58, cx = W / 2, cy = H / 2, bw = n <= 6 ? 106 : 96;
    const spots = v.nodes.map((label, i) => { const a = n === 2 ? (i ? 0 : Math.PI) : -Math.PI / 2 + i * 2 * Math.PI / n, lines = Math.min(3, Math.ceil(plainMath(label).length / (bw / 6.6))); return { x:cx + rx * Math.cos(a), y:cy + ry * Math.sin(a), h:16 + lines * 14 }; });
    const edgeOf = (p, q, h) => { const dx = q.x - p.x, dy = q.y - p.y, k = Math.min((bw / 2 + 4) / Math.abs(dx || 1e-6), (h / 2 + 4) / Math.abs(dy || 1e-6)); return { x:p.x + dx * k, y:p.y + dy * k }; };
    let lines = "", badges = "";
    v.edges.forEach((e, i) => {
      const p = spots[e.a], q = spots[e.b], pair = v.edges.some(o => o.a === e.b && o.b === e.a), bend = pair ? 30 : 12, len = Math.hypot(q.x - p.x, q.y - p.y) || 1, mx = (p.x + q.x) / 2 - (q.y - p.y) / len * bend * 1.4, my = (p.y + q.y) / 2 + (q.x - p.x) / len * bend * 1.4, a = edgeOf(p, { x:mx, y:my }, p.h), b = edgeOf(q, { x:mx, y:my }, q.h), cls = e.sign === "+" ? "plus" : e.sign ? "minus" : "";
      lines += `<g data-edge="${e.a} ${e.b}"><path class="link ${cls}" d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}"/>${vHead(b.x, b.y, Math.atan2(b.y - my, b.x - mx), cls)}${e.both ? vHead(a.x, a.y, Math.atan2(a.y - my, a.x - mx), cls) : ""}</g>`;
      const bx = a.x * .25 + mx * .5 + b.x * .25, by = a.y * .25 + my * .5 + b.y * .25;
      badges += `<g data-edge="${e.a} ${e.b}" class="badge ${cls}"><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="9"/>${vText(bx, by, e.sign || String(i + 1), { size:e.sign ? 14 : 10.5 })}</g>`;
    });
    const boxes = spots.map((p, i) => `<g data-vz-node="${i}" tabindex="0" role="button" aria-label="${esc(plainMath(v.nodes[i]))}: show its links"><rect x="${(p.x - bw / 2).toFixed(1)}" y="${(p.y - p.h / 2).toFixed(1)}" width="${bw}" height="${p.h}" rx="9"/>${vText(p.x, p.y, v.nodes[i], { w:bw - 10, cls:"vz-l" })}</g>`).join("");
    return vSvg(W, H, lines + badges + boxes, v.title) + `<ul class="vz-links">${v.edges.map((e, i) => `<li data-edge="${e.a} ${e.b}" class="${e.sign === "+" ? "plus" : e.sign ? "minus" : ""}"><i>${e.sign || i + 1}</i><span>${typeset(v.nodes[e.a])} ${e.both ? "↔" : "→"} ${typeset(v.nodes[e.b])}${e.how ? vNote(e.how) : ""}</span></li>`).join("")}</ul>`;
  },
  sets(v) {
    const three = v.sets.length === 3, W = 340, H = three ? 268 : 176, r = three ? 78 : 76, c = three ? [[122, 100], [218, 100], [170, 178]] : [[120, 98], [220, 98]];
    const mid = list => { const pts = list.map(i => c[i]), out = v.sets.map((_, i) => i).filter(i => !list.includes(i)).map(i => c[i]); let x = pts.reduce((a, p) => a + p[0], 0) / pts.length, y = pts.reduce((a, p) => a + p[1], 0) / pts.length; out.forEach(o => { const d = Math.hypot(x - o[0], y - o[1]) || 1, k = list.length === 1 ? 32 / out.length : 26; x += (x - o[0]) / d * k; y += (y - o[1]) / d * k; }); return [x, y]; };
    const names = three ? [[62, 12], [278, 12], [170, H - 5]] : [[104, 10], [236, 10]];
    return vSvg(W, H, c.map((p, i) => `<circle class="set" style="--c:var(--vz${i})" cx="${p[0]}" cy="${p[1]}" r="${r}"/>`).join("") + v.sets.map((s, i) => vText(names[i][0], names[i][1], s, { size:12.5, cls:"vz-l name", w:three && i < 2 ? 124 : 150 })).join("") + v.parts.map((p, i) => { const [x, y] = mid(p.in); return `<circle class="num" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10"/>${vText(x, y, String(i + 1), { size:11.5, cls:"onnum" })}`; }).join(""), v.title) +
      vNumbered(v.parts.map(p => ({ label:p.has, note:p.in.length === v.sets.length ? (three ? "In all three" : "In both") : p.in.length === 1 ? `Only ${v.sets[p.in[0]]}` : p.in.map(i => v.sets[i]).join(" and ") })));
  },
  sketch(v) {
    const W = 340, k = W / v.w, H = Math.min(420, v.h * k), used = [], P = n => n * k;
    const word = (x, y, s, at = "middle") => { if (!s) return ""; const w = Math.min(150, plainMath(s).length * 6.6), left = at === "start" ? x : at === "end" ? x - w : x - w / 2; let dx = left < 3 ? 3 - left : left + w > W - 3 ? W - 3 - left - w : 0; for (let i = 0; i < 6 && used.some(u => Math.abs(u.y - y) < 14 && left + dx < u.r && left + dx + w > u.l); i++) y += y > H / 2 ? -14 : 14; y = Math.max(9, Math.min(H - 9, y)); used.push({ y, l:left + dx, r:left + dx + w }); return vText(x + dx, y, s, { at, size:12, cls:"halo vz-l" }); };
    let g = "", words = "";
    for (const s of v.shapes) {
      const n = s.n.map(P), cls = `ink ${s.color === "gray" ? "grey" : s.color}${s.dash ? " dash" : ""}${s.fill ? " fill" : ""}`;
      if (s.shape === "circle") { g += `<circle class="${cls}" cx="${n[0]}" cy="${n[1]}" r="${Math.abs(n[2])}"/>`; words += Math.abs(n[2]) > 16 ? word(n[0], n[1], s.label) : word(n[0], n[1] - Math.abs(n[2]) - 9, s.label); }
      if (s.shape === "dot") { g += `<circle class="dot ${s.color}" cx="${n[0]}" cy="${n[1]}" r="4"/>`; words += word(n[0] + 8, n[1] - 8, s.label, "start"); }
      if (s.shape === "rect") { g += `<rect class="${cls}" x="${n[0]}" y="${n[1]}" width="${Math.abs(n[2])}" height="${Math.abs(n[3])}" rx="3"/>`; words += word(n[0] + Math.abs(n[2]) / 2, n[1] + Math.abs(n[3]) / 2, s.label); }
      if (s.shape === "line" || s.shape === "arrow") { const [x, y, X, Y] = n, a = Math.atan2(Y - y, X - x), steep = Math.abs(Y - y) > Math.abs(X - x); g += `<line class="${cls}" x1="${x}" y1="${y}" x2="${X}" y2="${Y}"/>${s.shape === "arrow" ? vHead(X, Y, a, s.color) : ""}`; words += s.shape === "arrow" ? word(X + (steep ? (X < W * .45 ? -9 : 9) : Math.sign(X - x) * 2), Y + (steep ? 0 : -11), s.label, steep ? (X < W * .45 ? "end" : "start") : "middle") : word((x + X) / 2 + (steep ? 8 : 0), (y + Y) / 2 + (steep ? 0 : (y + Y) / 2 > H * .7 && (y + Y) / 2 < H - 20 ? 12 : -9), s.label, steep ? "start" : "middle"); }
      if (s.shape === "arc") { const [x, y, r] = n, a = s.n[3] * Math.PI / 180, b = s.n[4] * Math.PI / 180, q = t => `${(x + r * Math.cos(t)).toFixed(1)} ${(y - r * Math.sin(t)).toFixed(1)}`; g += `<path class="${cls}" d="M${q(a)}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 0 : 1} ${q(b)}"/>`; words += word(x + (r + 13) * Math.cos((a + b) / 2), y - (r + 13) * Math.sin((a + b) / 2), s.label); }
      if (s.shape === "poly") { const pts = []; for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]); g += `<polygon class="${cls}" points="${pts.map(p => p.join(",")).join(" ")}"/>`; words += word(pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length, s.label); }
      if (s.shape === "pen") { const p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]); let d = `M${p[0].map(x => x.toFixed(1)).join(" ")}`; for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)} ${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`; g += `<path class="${cls} pen" d="${d}L${p[p.length - 1].map(x => x.toFixed(1)).join(" ")}"/>`; if (s.label) words += word(p[0][0], p[0][1] - 9, s.label); }
      if (s.shape === "text") words += word(n[0], n[1], s.label);
    }
    return vSvg(W, H, g + words, v.title);
  }
});
document.addEventListener("input", e => {
  const key = e.target.dataset?.vzSlide; if (!key) return; const box = e.target.closest("[data-vz]"), v = liveVisuals.get(box?.dataset.vz); if (!v) return;
  v.at[key] = +e.target.value; e.target.closest("label").querySelector("output").textContent = niceNumber(v.at[key]); box.querySelector(".vz-live").innerHTML = visualLive[v.form] ? visualLive[v.form](v) : modelView(v, v.at);
});
const vzPick = node => { const box = node.closest("[data-vz]"), i = node.dataset.vzNode, on = box.dataset.pick !== i; if (on) box.dataset.pick = i; else delete box.dataset.pick; box.querySelectorAll("[data-edge]").forEach(x => x.classList.toggle("dim", on && !x.dataset.edge.split(" ").includes(i))); box.querySelectorAll("[data-vz-node]").forEach(x => x.classList.toggle("on", on && x === node)); };
document.addEventListener("click", e => { const n = e.target.closest?.("[data-vz-node]"); if (n && !e.target.closest(".quiz")) vzPick(n); });
document.addEventListener("keydown", e => { if (["Enter", " "].includes(e.key) && e.target.matches?.("[data-vz-node]")) { e.preventDefault(); vzPick(e.target); } });
