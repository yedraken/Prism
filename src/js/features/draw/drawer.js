/* ---------- The drawing tool ----------
   Three ways to draw: boxes and arrows, a graph, and shapes with a pen. Whatever you make is saved as the same text the lessons use
   (core/flowchart.js), so it can go in a lesson, in your Library, or in an answer, and comes back in review like any other diagram. */
const DRAW_DRAFT = "prism_drawing", DRAW_CHANGE = "prism_drawing_change", DRAW_MODES = { boxes:"Boxes", graph:"Graph", shapes:"Shapes" }, DRAWABLE = ["flowchart", "graph", "sketch", "line", "bars", "scatter", "share"];
const drawBlank = () => ({ mode:"boxes", title:"", boxes:{ nodes:[], edges:[] }, graph:{ kind:"formula", rows:[""], names:[], vars:{}, x:[-10, 10], y:null, home:null, area:null, xName:"", yName:"", points:[], data:"", series:"" }, shapes:{ w:100, h:80, list:[] } });
const drawParts = {}; // boxes, graph and shapes each add: html, tools, paint, down, move, up, key
let drawing = null; // { d: what is drawn, to: where it goes, undo, redo, sel, tool, color, busy, note }
const drawOne = () => drawParts[drawing.d.mode], drawEmpty = d => d.mode === "boxes" ? !d.boxes.nodes.length : d.mode === "shapes" ? !d.shapes.list.length : d.graph.kind === "formula" ? !d.graph.rows.some(r => formulaBody(r)) : !d.graph.data.trim();

/* ---------- To text and back ---------- */
function drawFence(d) {
  if (drawEmpty(d)) return ""; const make = (form, body) => { const words = drawLine(d.caption), f = visualFence(form, drawLine(d.title), words ? `${body}\ncaption: ${words}` : body); return figureRead(f).v ? f : ""; };
  if (d.mode === "boxes") return make("flowchart", flowText(d.boxes)); if (d.mode === "shapes") return make("sketch", shapesText(d.shapes));
  const g = d.graph; return g.kind === "formula" ? make("graph", graphText(g)) : make(g.kind, [drawLine(g.series) && drawColumns(g) > 1 ? `series: ${g.series.split(/[|,;]/).map(drawLine).filter(Boolean).slice(0, 4).join(" | ")}` : "", ...drawRows(g.data), ...(g.kind === "share" ? [] : [["x", g.xName], ["y", g.yName]].map(([k, t]) => drawName(t) ? `${k}: ${drawName(t)}` : ""))].filter(Boolean).join("\n"));
}
/* "1990, 3.2" or "Rome 2.8" or a pasted pair of columns, as the lines a chart reads. */
function drawRows(t) {
  const lines = String(t).split("\n").map(l => l.trim()).filter(Boolean).slice(0, 80);
  // A comma in "Oslo,700,000" may be part of the number. It isn't when every line has as many commas and some couldn't be a number's.
  const tight = lines.filter(l => l.includes(",") && !/[|;\t]|,\s|\s[+\-−£$€]?[\d.,]+%?$/.test(l)), commas = l => l.split(",").length, columns = tight.length > 1 && tight.every(l => commas(l) === commas(tight[0])) && tight.some(l => !/^[^,]*,[+\-−£$€]?\d{1,3}(?:,\d{3})*$/.test(l) || commas(l) === 2);
  return lines.map(l => {
    if (l.includes("|")) return l; const p = l.split(columns && tight.includes(l) ? "," : /\t|,\s+|;\s*|(?<!\d),|,(?!\d{3}(?!\d))/).map(x => x.trim()).filter(Boolean); if (p.length > 1) return p.join(" | ");
    const m = /^([+\-−]?[\d.]+),([+\-−]?[\d.]+)$/.exec(l) || /^(.+?)\s+([+\-−£$€]?[\d.,]+%?)$/.exec(l); return m ? `${m[1]} | ${m[2]}` : l;
  });
}
const drawColumns = g => Math.max(0, ...drawRows(g.data).map(l => vCells(l).slice(1).filter(x => Number.isFinite(vNumber(x))).length));
function drawFrom(fence) {
  const { b, v } = figureRead(fence), d = drawBlank(); if (!v || !DRAWABLE.includes(v.form)) return null; d.title = plainMath(b.title); if (v.caption) d.caption = v.caption;
  if (v.form === "flowchart") { const l = flowLayout(v); d.boxes = { nodes:v.nodes.map((n, i) => ({ id:"n" + i, label:n.label, shape:n.shape, color:n.color || "", x:Math.round(l.at[i].x), y:Math.round(l.at[i].y) })), edges:v.edges.map((e, i) => ({ id:"e" + i, a:"n" + e.a, b:"n" + e.b, label:e.label, kind:e.kind })) }; return d; }
  if (v.form === "sketch") { d.mode = "shapes"; d.shapes = { w:v.w, h:v.h, list:v.shapes.map(s => ({ ...s, n:[...s.n] })) }; return d; }
  d.mode = "graph"; const g = d.graph, lines = b.body.split("\n").filter(l => l.trim()), { set, rest } = vSettings(lines, ["x", "y", "series"]), name = k => { const c = vCells(set[k]?.[0] || ""); return vRange(c[0]) ? c[1] || "" : c[0]; }; g.xName = name("x"); g.yName = name("y");
  if (v.form !== "graph") { g.kind = v.form; g.series = (set.series?.[0] || "").split(/\s*[|,;]\s*/).join(", "); g.data = rest.filter(l => !/^\s*(?:caption|notice|title)\s*:/i.test(l)).map(l => { const c = vCells(l); return c.join(c.some(x => /[,;]/.test(x)) || c.length < 2 ? " | " : ", "); }).join("\n"); return d; }
  if (v.outs.length || v.points.some(p => p.a.uses.length || p.b.uses.length)) return null; // A model with worked-out results, or points that move, has more in it than this tool can show.
  g.rows = v.curves.map(c => plainMath(c.source, false).replace(/^[A-Za-zα-ωΑ-Ω][\wα-ωΑ-Ω₀-₉ ]*(?:\(\s*x\s*\))?\s*=\s*/, "")); g.names = v.curves.map(c => c.label === c.source.slice(0, 60) ? "" : c.label); g.area = v.area; g.vars = Object.fromEntries(v.sliders.map(s => [s.key, { at:v.at?.[s.key] ?? s.start, lo:s.lo, hi:s.hi, label:s.label === s.key ? "" : s.label }])); g.x = [...(v.x.range || [-10, 10])]; g.y = v.y.range ? [...v.y.range] : null; g.home = { x:g.x, y:g.y }; g.points = v.points.map(p => ({ x:p.a.run({}), y:p.b.run({}), label:p.label })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)); return d;
}

/* ---------- Opening and closing ---------- */
/* to: { kind:"lesson", section, raw } puts it in the lesson being read, { kind:"library", id } keeps it, { kind:"answer", el } adds it to an answer. */
function openDrawing(to, d = null, memory = "") {
  // An unfinished drawing and an unfinished change to a finished one are kept apart, so neither loses the other.
  const change = d ? to.id || to.raw || drawnParts.get(to.old) || "" : "", saved = d ? load(DRAW_CHANGE, null) : load(DRAW_DRAFT, null), was = d ? saved?.of === change ? saved.d : null : saved, kept = was?.mode ? was : null, start = drawBlank();
  drawing = { d:kept ? { ...start, ...kept, graph:{ ...start.graph, ...kept.graph } } : d || start, to, change, edit:!!d, undo:[], redo:[], sel:null, tool:"pen", color:"", dirty:!!kept, note:"", check:null, memory };
  if (memory && !kept) drawing.d.title = memory; if (kept) drawing.note = d ? "These are the changes you were part way through." : "This is the drawing you were part way through.";
  drawDraw(); $("drawDlg").showModal(); document.activeElement?.blur(); /* or a phone opens its keyboard for the title */ drawOne().fit?.(); drawDraw();
}
const drawKeep = () => { const s = drawing, key = s.edit ? DRAW_CHANGE : DRAW_DRAFT; if (s.finished) drop(key); else if (s.dirty) drawEmpty(s.d) ? drop(key) : save(key, s.edit ? { of:s.change, d:s.d } : s.d); };
/* One step you can undo. Call it before a change. */
function drawStep() { const s = drawing; s.undo.push(JSON.stringify(s.d)); if (s.undo.length > 80) s.undo.shift(); s.redo = []; s.dirty = true; s.check = null; s.note = ""; }
function drawBack(from, to) { const s = drawing; if (!s[from].length) return; s[to].push(JSON.stringify(s.d)); const { title, caption } = s.d; s.d = Object.assign(JSON.parse(s[from].pop()), { title, caption }); s.sel = null; s.dirty = true; drawDraw(); }

/* ---------- The screen ---------- */
const drawIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const drawDone = to => to.kind === "answer" ? "Add to my answer" : to.kind === "library" ? (to.id ? "Save changes" : "Save to Library") : to.raw ? "Save changes" : "Add to lesson";
function drawDraw() {
  const s = drawing, d = s.d, one = drawOne(), down = $("drawBody").scrollTop, scroll = $("drawBody").querySelector(".dw-area"), at = scroll ? [scroll.scrollLeft, scroll.scrollTop] : null, focus = document.activeElement?.closest("#drawDlg") ? document.activeElement : null, key = focus?.dataset.f || focus?.id, caret = focus && "selectionStart" in focus ? focus.selectionStart : null;
  if (document.activeElement?.id !== "drawTitle") $("drawTitle").value = d.title; $("drawUndo").disabled = !s.undo.length; $("drawRedo").disabled = !s.redo.length;
  $("drawBody").innerHTML = `<div class="seg" role="group" aria-label="What to draw">${Object.entries(DRAW_MODES).map(([k, t]) => `<button data-act="draw-mode" data-m="${k}" aria-pressed="${d.mode === k}">${t}</button>`).join("")}</div>
    ${one.html(d, s)}${d.caption === undefined ? "" : `<label class="field"><span>Words underneath</span><input data-f="caption" type="text" maxlength="300" value="${esc(d.caption)}"></label>`}${s.note ? `<p class="small muted" role="status">${esc(s.note)}</p>` : ""}${drawCheckHtml(s)}`;
  const off = drawEmpty(d) ? " disabled" : ""; $("drawFoot").innerHTML = `<button class="btn primary" data-act="draw-done"${off}>${drawDone(s.to)}</button>${drawLesson() ? `<button class="btn" data-act="draw-check"${off}>Check it · 1 call</button>` : ""}${s.to.kind === "library" || s.to.raw ? "" : `<button class="btn" data-act="draw-library" aria-label="Save to Library"${off}>Library</button>`}`;
  one.paint?.(d, s); const area = $("drawBody").querySelector(".dw-area"); if (at && area) { area.scrollLeft = at[0]; area.scrollTop = at[1]; }
  $("drawBody").scrollTop = down; // Redrawing must not move the page under your finger.
  if (key) { const f = $("drawBody").querySelector(`[data-f="${CSS.escape(key)}"], #${CSS.escape(key)}`); if (f) { f.focus({ preventScroll:true }); if (caret != null && "setSelectionRange" in f) try { f.setSelectionRange(caret, caret); } catch {} } }
}
const drawClear = d => drawEmpty(d) ? "" : `<button class="link" data-act="draw-clear">Clear</button>`;
/* Colours are named by what they look like, for a screen reader. */
const drawColours = (now, act) => `<div class="dw-colours" role="group" aria-label="Colour">${["", ...FLOW_COLOURS].map(c => `<button data-act="${act}" data-c="${c}" class="${c || "plain"}" aria-label="${c || "plain"}" aria-pressed="${(now || "") === c}"></button>`).join("")}</div>`;

/* ---------- Checking a drawing against the lesson ---------- */
const drawLesson = () => { const [, u] = S.tab === "guided" && drawing.to.kind !== "answer" ? currentUnit() : []; return u?.body && !u.body.blocked ? u : null; };
const drawList = (title, items, cls) => items.length ? `<div class="dw-found ${cls}"><b>${title}</b><ul>${items.map(x => `<li>${typeset(x)}</li>`).join("")}</ul></div>` : "";
function drawCheckHtml(s) { const c = s.check; return c ? `<div class="stack dw-check" role="status"><p><b>${typeset(c.verdict)}</b></p>${drawList("Right", c.right, "good")}${drawList("Look again", c.wrong, "bad")}${drawList("Not there yet", c.missing, "warn")}</div>` : ""; }
async function drawCheck() {
  const s = drawing, u = drawLesson(), fence = drawFence(s.d); if (!u || !fence) return;
  const r = await ai(drawCheckPrompt(u, fence, !!s.memory), { strong:true, job:"judge", fresh:true }), list = k => strings(r?.[k]).slice(0, 6); if (!hasText(r?.verdict)) throw new AIError("The check came back incomplete. Try again.");
  if (drawing !== s) return; s.check = { verdict:r.verdict, right:list("right"), wrong:list("wrong"), missing:list("missing") }; drawDraw(); $("drawBody").querySelector(".dw-check")?.scrollIntoView({ block:"nearest" });
}

/* ---------- Where it goes ---------- */
async function drawFinish(to) {
  const s = drawing, fence = drawFence(s.d); if (!fence) { s.note = s.d.mode === "boxes" ? "Join at least two boxes with an arrow first." : s.d.mode === "shapes" ? "Draw a second shape first, or name the one you have." : "PRISM can't draw this yet. Check the formula or the numbers."; return drawDraw(); }
  if (to.kind === "answer") drawnInsert(to.el, fence, to.old);
  else if (to.kind === "lesson") { const [c, u] = currentUnit(); if (!u?.body || courseWorking) return toast("Finish the current operation first."); placeVisual(c, u, to.section, fence, to.raw); }
  else if (to.id) {
    const m = changeMedia(to.id, m => { m.figure = fence; m.key = mediaKey({ figure:fence }); m.title = plainMath(s.d.title) || m.title; }), all = queue(), k = all.find(x => x.mediaId === to.id);
    if (k) { k.figure = fence; k.expertKey = mediaAnswer(m); k.rev = (k.rev || 0) + 1; save("prism_spaced_queue", all); } if (mediaShown?.saved?.id === to.id) { mediaShown.saved = m; mediaDraw(); }
  } else { const u = drawLesson(), from = u ? mediaFrom(lessonSee(currentUnit()[0], u)) : { course:"", topic:"", discipline:"" }; if (!await saveMedia({ figure:fence, title:plainMath(s.d.title) || "My drawing", caption:"" }, from)) return; toast("Saved in Library. In a few days you'll be asked to rebuild it"); }
  s.finished = true; $("drawDlg").close(); if (S.tab === "vault") renderMedia();
}

Object.assign(actions, {
  "draw-mode":el => { const s = drawing; if (s.d.mode === el.dataset.m) return; s.d.mode = el.dataset.m; s.sel = null; s.check = null; drawDraw(); drawOne().fit?.(); },
  "draw-undo":() => drawBack("undo", "redo"), "draw-redo":() => drawBack("redo", "undo"),
  "draw-clear":() => { drawStep(); const b = drawBlank(), d = drawing.d; d[d.mode] = b[d.mode]; delete d.caption; drawing.sel = null; drawDraw(); },
  "draw-done":() => drawFinish(drawing.to), "draw-library":() => drawFinish({ kind:"library" }), "draw-check":el => busy(el, "Checking…", drawCheck),
  "draw-lesson":() => { const [, u] = currentUnit(); if (u?.body) openDrawing({ kind:"lesson", section:+$("visualSection")?.value || 0 }); },
  "draw-memory":() => { const [, u] = currentUnit(); if (u?.body) openDrawing({ kind:"library" }, null, plainMath(u.body.title || u.name)); },
  "draw-new":() => openDrawing({ kind:"library" }),
  "draw-saved":() => { const m = mediaShown?.saved, d = m?.figure && drawFrom(m.figure); if (d) openDrawing({ kind:"library", id:m.id }, d); }
});
$("drawDlg").addEventListener("input", e => { const t = e.target; if (!drawing || t.id !== "drawTitle" && t.dataset.f !== "caption") return; drawing.d[t.id === "drawTitle" ? "title" : "caption"] = t.value; drawing.dirty = true; });
$("drawDlg").addEventListener("close", () => { if (!drawing) return; drawKeep(); drawing = null; });
/* Keeps a drag going when the finger leaves what it started on. A finger already lifted can't be held, which is fine. */
const drawHold = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} };
/* After a tap the browser also sends a click, to whatever is under the finger by then. If the page moved, that could be a button such as Clear.
   So the click that follows a touch on a drawing goes nowhere, unless a new touch began somewhere else. */
let drawTouched = 0;
$("drawDlg").addEventListener("pointerdown", e => { drawTouched = e.target.closest(".dw-world, .dw-plot[data-kind=formula], .dw-paper") ? Infinity : 0; }, true);
$("drawDlg").addEventListener("pointerup", () => { if (drawTouched) drawTouched = performance.now() + 500; }, true);
$("drawDlg").addEventListener("click", e => { const after = performance.now() < drawTouched; drawTouched = 0; if (after) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
/* One finger or pointer at a time for drawing. The graph also listens for a second, to zoom. */
for (const [type, fn] of [["pointerdown", "down"], ["pointermove", "move"], ["pointerup", "up"], ["pointercancel", "up"]]) $("drawBody").addEventListener(type, e => { if (drawing) drawOne()[fn]?.(e, drawing.d, drawing); });
$("drawDlg").addEventListener("keydown", e => {
  if (!drawing || e.target.matches("input, textarea, select")) return; const z = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z";
  if (z) { e.preventDefault(); return drawBack(...(e.shiftKey ? ["redo", "undo"] : ["undo", "redo"])); } drawOne().key?.(e, drawing.d, drawing);
});
