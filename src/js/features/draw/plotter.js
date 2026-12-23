/* While a slider moves the axes hold still, or they would rescale and hide what changed. Fit lets them go again. */
/* The graph drawer. Type a formula and every loose letter gets a slider. Drag to move about, pinch or use the buttons to zoom, tap to mark a
   point. Or paste your own numbers and choose how to show them. */
const PLOT_KINDS = { formula:"Formula", line:"Line", bars:"Bars", scatter:"Dots", share:"Parts of a whole" };
const plotView = d => { const f = drawFence(d); return f ? figureRead(f).v : null; };
const plotAsk = g => g.rows.map(r => { const t = formulaBody(r); return !t ? "" : readFormula(t, ["x", ...formulaLetters(t)]) ? "" : "Not a formula yet"; });
/* The plot's edges in its own units, and what they stand for, so a finger can be turned into numbers. */
function plotFrame() { const svg = $("drawBody").querySelector(".dw-plot svg[data-plot]"); if (!svg) return null; const [L, R, T, B, x0, x1, y0, y1] = svg.dataset.plot.split(",").map(Number), r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = r.width / vb.width; return { x0, x1, y0, y1, W:(vb.width - L - R) * k, H:(vb.height - T - B) * k, at:(cx, cy) => [x0 + ((cx - r.left) / k - L) / (vb.width - L - R) * (x1 - x0), y0 + (vb.height - B - (cy - r.top) / k) / (vb.height - T - B) * (y1 - y0)] }; }
const plotRound = (v, span) => { const p = 10 ** Math.floor(Math.log10(span / 40)); return +(Math.round(v / p) * p).toPrecision(6); };
function plotZoom(d, by, fx = .5, fy = .5) { const g = d.graph, f = plotFrame(); if (!f) return; const cx = f.x0 + (f.x1 - f.x0) * fx, cy = f.y0 + (f.y1 - f.y0) * fy, w = (f.x1 - f.x0) * by, h = (f.y1 - f.y0) * by; if (w < 1e-6 || w > 1e9) return; g.x = [cx - w * fx, cx + w * (1 - fx)]; g.y = [cy - h * fy, cy + h * (1 - fy)]; }
let plotTouch = null;
drawParts.graph = {
  html(d, s) {
    const g = d.graph, bad = plotAsk(g), letters = [...new Set(g.rows.map(formulaBody).filter((r, i) => r && !bad[i]).flatMap(formulaLetters))].slice(0, 4), f = g.kind === "formula"; letters.forEach(k => { g.vars[k] ||= { at:1, lo:-10, hi:10 }; });
    const names = `<div class="dw-two"><label class="field"><span>Along the bottom</span><input data-f="xName" type="text" maxlength="50" value="${esc(g.xName)}" placeholder="e.g. Time (s)"></label><label class="field"><span>Up the side</span><input data-f="yName" type="text" maxlength="50" value="${esc(g.yName)}" placeholder="e.g. Height (m)"></label></div>`;
    return `<div class="dw-plot vz" data-kind="${g.kind}"></div>
      <div class="dw-bar stack">${f ? `<div class="spread"><p class="small muted">Drag to move. Tap to mark a point.</p><span class="row nowrap"><button class="btn icon" data-act="plot-zoom" data-by="0.6" aria-label="Zoom in">${drawIcon("M12 5v14M5 12h14")}</button><button class="btn icon" data-act="plot-zoom" data-by="1.6" aria-label="Zoom out">${drawIcon("M5 12h14")}</button><button class="btn" data-act="plot-fit">Fit</button>${drawClear(d)}</span></div>` : ""}
      <label class="field"><span>What to plot</span><select id="plotKind">${Object.entries(PLOT_KINDS).map(([k, t]) => `<option value="${k}"${g.kind === k ? " selected" : ""}>${k === "formula" ? t : `My numbers · ${t}`}</option>`).join("")}</select></label>
      ${f ? `${g.rows.map((r, i) => `<div class="dw-row"><i style="--c:var(--vz${i})"></i><span>y =</span><input data-f="row${i}" data-row="${i}" type="text" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Formula ${i + 1}" placeholder="${["x^2 - 4", "2x + 1", "a*sin(x)", "e^(-x)"][i]}" value="${esc(r)}">${g.rows.length > 1 ? `<button class="link" data-act="plot-drop" data-i="${i}" aria-label="Remove formula ${i + 1}">Remove</button>` : ""}</div><p class="small sample-tag" data-bad="${i}">${bad[i]}</p>`).join("")}${g.rows.length < 4 ? `<div><button class="link" data-act="plot-add">Add another line</button></div>` : ""}
      ${letters.map(k => { const v = g.vars[k]; return `<div class="dw-var"><label class="vz-slide"><span>${esc(k)}</span><output>${niceNumber(v.at)}</output><input type="range" data-var="${esc(k)}" min="${v.lo}" max="${v.hi}" step="${+((v.hi - v.lo) / 200).toPrecision(1)}" value="${v.at}"></label><span class="row nowrap"><input data-f="lo${esc(k)}" data-end="lo" data-k="${esc(k)}" type="text" inputmode="decimal" value="${v.lo}" aria-label="Lowest ${esc(k)}"><span class="small muted">to</span><input data-f="hi${esc(k)}" data-end="hi" data-k="${esc(k)}" type="text" inputmode="decimal" value="${v.hi}" aria-label="Highest ${esc(k)}"></span></div>`; }).join("")}
      ${g.points.map((p, i) => `<div class="dw-row"><span>(${niceNumber(p.x)}, ${niceNumber(p.y)})</span><input data-f="pt${i}" data-pt="${i}" type="text" maxlength="40" aria-label="Name this point" placeholder="Name this point" value="${esc(p.label)}"><button class="link" data-act="plot-unpoint" data-i="${i}">Remove</button></div>`).join("")}` : `<label class="field"><span>Your numbers, one pair on each line</span><textarea data-f="data" rows="6" spellcheck="false" maxlength="4000" placeholder="${g.kind === "scatter" ? "160, 5&#10;172, 8&#10;180, 10" : g.kind === "line" ? "1950, 2.5&#10;1980, 4.4&#10;2020, 7.8" : "Rome, 2.8&#10;Oslo, 0.7"}">${esc(g.data)}</textarea></label>`}
      ${g.kind === "share" ? "" : names}</div>`;
  },
  paint(d) { const box = $("drawBody").querySelector(".dw-plot"), v = plotView(d), blank = d.graph.kind === "formula" && !v; box.innerHTML = v ? visualDraw[v.form](v).replace(/<label class="vz-slide">[\s\S]*?<\/label>/g, "").replace(/<p class="vz-rule">[\s\S]*?<\/p>/, "") : blank ? vPlot({ xr:d.graph.x, yr:d.graph.y || [-6, 6], x:d.graph.xName, y:d.graph.yName, title:"Empty graph" }) : `<p class="muted dw-empty">Your chart appears here as you type.</p>`; },
  down(e, d, s) { if (d.graph.kind !== "formula" || !e.target.closest(".dw-plot")) return; e.preventDefault(); plotTouch ||= { on:new Map(), moved:false, held:false }; plotTouch.on.set(e.pointerId, [e.clientX, e.clientY]); e.target.closest(".dw-plot").setPointerCapture?.(e.pointerId); if (plotTouch.on.size === 1) plotTouch.start = [e.clientX, e.clientY]; else plotTouch.moved = true; },
  move(e, d) {
    const t = plotTouch, was = t?.on.get(e.pointerId); if (!was) return; const f = plotFrame(), g = d.graph; if (!f) return; if (!t.moved && Math.hypot(e.clientX - t.start[0], e.clientY - t.start[1]) < 7) return; if (!t.held) { drawStep(); t.held = true; } t.moved = true;
    if (t.on.size === 1) { const dx = (e.clientX - was[0]) / f.W * (f.x1 - f.x0), dy = (e.clientY - was[1]) / f.H * (f.y1 - f.y0); g.x = [f.x0 - dx, f.x1 - dx]; g.y = [f.y0 + dy, f.y1 + dy]; t.on.set(e.pointerId, [e.clientX, e.clientY]); }
    else { const other = [...t.on].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(e.clientX - other[0], e.clientY - other[1]), mid = f.at((e.clientX + other[0]) / 2, (e.clientY + other[1]) / 2); t.on.set(e.pointerId, [e.clientX, e.clientY]); if (a > 8 && b > 8) plotZoom(d, a / b, (mid[0] - f.x0) / (f.x1 - f.x0), (mid[1] - f.y0) / (f.y1 - f.y0)); }
    this.paint(d);
  },
  up(e, d, s) {
    const t = plotTouch; if (!t?.on.has(e.pointerId)) return; t.on.delete(e.pointerId); if (t.on.size) return; plotTouch = null; if (t.moved || e.type === "pointercancel") return drawDraw(); const f = plotFrame(), g = d.graph; if (!f || g.points.length >= 6) return;
    let [x, y] = f.at(e.clientX, e.clientY); if (x < f.x0 || x > f.x1 || y < f.y0 || y > f.y1) return; x = plotRound(x, f.x1 - f.x0);
    // A tap near a line lands on the line, at its exact height.
    const v = plotView(d), at = v?.curves ? Object.fromEntries(v.sliders.map(k => [k.key, k.start])) : {}, near = (v?.curves || []).map(c => c.f.run({ ...at, x })).filter(Number.isFinite).sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0]; y = near !== undefined && Math.abs(near - y) < (f.y1 - f.y0) * .08 ? +near.toPrecision(4) : plotRound(y, f.y1 - f.y0);
    drawStep(); g.points.push({ x, y, label:"" }); drawDraw(); $("drawBody").querySelector(`[data-pt="${g.points.length - 1}"]`)?.scrollIntoView({ block:"nearest" });
  }
};
let plotTyping = "", plotLater = 0;
$("drawDlg").addEventListener("input", e => {
  const s = drawing; if (!s || s.d.mode !== "graph") return; const g = s.d.graph, t = e.target, f = t.dataset.f; if (t.dataset.var) { if (plotTyping !== t.dataset.var) { drawStep(); plotTyping = t.dataset.var; const f = plotFrame(); if (f && !g.y) g.y = [f.y0, f.y1]; } g.vars[t.dataset.var].at = +t.value; t.closest("label").querySelector("output").textContent = niceNumber(+t.value); return drawParts.graph.paint(s.d); }
  if (!f) return; if (plotTyping !== f) { drawStep(); plotTyping = f; }
  if (t.dataset.end) { const v = g.vars[t.dataset.k], n = vNumber(t.value); if (!Number.isFinite(n) || (t.dataset.end === "lo" ? n >= v.hi : n <= v.lo)) return; v[t.dataset.end] = n; v.at = Math.min(v.hi, Math.max(v.lo, v.at)); const r = t.closest(".dw-var").querySelector("[type=range]"); r.min = v.lo; r.max = v.hi; r.step = +((v.hi - v.lo) / 200).toPrecision(1); r.value = v.at; return drawParts.graph.paint(s.d); }
  if (t.dataset.row) g.rows[+t.dataset.row] = t.value; else if (t.dataset.pt) g.points[+t.dataset.pt].label = t.value; else g[f] = t.value;
  drawParts.graph.paint(s.d); $("drawFoot").querySelectorAll("button[disabled]").forEach(b => { if (!drawEmpty(s.d)) b.disabled = false; });
  // New letters need sliders, and a half-typed formula shouldn't be called wrong too soon.
  if (t.dataset.row) { clearTimeout(plotLater); plotLater = setTimeout(() => { if (drawing === s && s.d.mode === "graph") drawDraw(); }, 650); }
});
$("drawDlg").addEventListener("change", e => { plotTyping = ""; if (e.target.id !== "plotKind" || !drawing) return; drawStep(); drawing.d.graph.kind = e.target.value; drawDraw(); });
Object.assign(actions, {
  "plot-zoom":el => { drawStep(); plotZoom(drawing.d, +el.dataset.by); drawDraw(); }, "plot-fit":() => { drawStep(); const g = drawing.d.graph; g.x = [-10, 10]; g.y = null; drawDraw(); },
  "plot-add":() => { drawStep(); drawing.d.graph.rows.push(""); drawDraw(); $("drawBody").querySelector(`[data-row="${drawing.d.graph.rows.length - 1}"]`).focus(); }, "plot-drop":el => { drawStep(); drawing.d.graph.rows.splice(+el.dataset.i, 1); drawDraw(); }, "plot-unpoint":el => { drawStep(); drawing.d.graph.points.splice(+el.dataset.i, 1); drawDraw(); }
});
