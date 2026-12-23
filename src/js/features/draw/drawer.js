/* ---------- The drawing tool ----------
   Three ways to draw: boxes and arrows, a graph, and shapes with a pen. Whatever you make is saved as the same text the lessons use
   (core/flowchart.js), so it can go in a lesson, in your Library, or in an answer, and comes back in review like any other diagram. */
const DRAW_DRAFT = "prism_drawing", DRAW_MODES = { boxes:"Boxes", graph:"Graph", shapes:"Shapes" }, DRAWABLE = ["flowchart", "graph", "sketch", "line", "bars", "scatter", "share"];
const drawBlank = () => ({ mode:"boxes", title:"", boxes:{ nodes:[], edges:[] }, graph:{ kind:"formula", rows:[""], vars:{}, x:[-10, 10], y:null, xName:"", yName:"", points:[], data:"" }, shapes:{ w:100, h:80, list:[] } });
const drawParts = {}; // boxes, graph and shapes each add: html, tools, paint, down, move, up, key
let drawing = null; // { d: what is drawn, to: where it goes, undo, redo, sel, tool, color, busy, note }
const drawOne = () => drawParts[drawing.d.mode], drawEmpty = d => d.mode === "boxes" ? !d.boxes.nodes.length : d.mode === "shapes" ? !d.shapes.list.length : d.graph.kind === "formula" ? !d.graph.rows.some(r => formulaBody(r)) : !d.graph.data.trim();

/* ---------- To text and back ---------- */
function drawFence(d) {
  if (drawEmpty(d)) return ""; const make = (form, body) => { const f = visualFence(form, drawSafe(d.title), body); return figureRead(f).v ? f : ""; };
  if (d.mode === "boxes") return make("flowchart", flowText(d.boxes)); if (d.mode === "shapes") return make("sketch", shapesText(d.shapes));
  const g = d.graph; return g.kind === "formula" ? make("graph", graphText(g)) : make(g.kind, [...drawRows(g.data), g.kind !== "share" && g.xName && g.kind !== "bars" ? `x: ${drawSafe(g.xName)}` : "", g.kind !== "share" && g.yName ? `y: ${drawSafe(g.yName)}` : ""].filter(Boolean).join("\n"));
}
/* "1990, 3.2" or "Rome 2.8" or a pasted pair of columns, as the lines a chart reads. */
const drawRows = t => String(t).split("\n").map(l => l.trim()).filter(Boolean).slice(0, 80).map(l => { if (l.includes("|")) return l; const p = l.split(/\t|,\s+|;\s*|,(?=\S)(?!\d{3}\b)/).map(x => x.trim()).filter(Boolean); if (p.length > 1) return p.join(" | "); const m = /^(.+?)\s+([+\-−£$€]?[\d.,]+%?)$/.exec(l); return m ? `${m[1]} | ${m[2]}` : l; });
function drawFrom(fence) {
  const { b, v } = figureRead(fence), d = drawBlank(); if (!v || !DRAWABLE.includes(v.form)) return null; d.title = plainMath(b.title);
  if (v.form === "flowchart") { const l = flowLayout(v); d.boxes = { nodes:v.nodes.map((n, i) => ({ id:"n" + i, label:n.label, shape:n.shape, color:n.color || "", x:Math.round(l.at[i].x), y:Math.round(l.at[i].y) })), edges:v.edges.map((e, i) => ({ id:"e" + i, a:"n" + e.a, b:"n" + e.b, label:e.label, kind:e.kind })) }; return d; }
  if (v.form === "sketch") { d.mode = "shapes"; d.shapes = { w:v.w, h:v.h, list:v.shapes.map(s => ({ ...s, n:[...s.n] })) }; return d; }
  d.mode = "graph"; const g = d.graph, lines = b.body.split("\n").filter(l => l.trim()), { set, rest } = vSettings(lines, ["x", "y", "series"]), name = k => { const c = vCells(set[k]?.[0] || ""); return vRange(c[0]) ? c[1] || "" : c[0]; }; g.xName = name("x"); g.yName = name("y");
  if (v.form !== "graph") { g.kind = v.form; g.data = rest.map(l => vCells(l).join(", ")).join("\n"); return d; }
  if (v.outs.length) return null; // A model with worked-out results has more in it than this tool can show.
  g.rows = v.curves.map(c => plainMath(c.source, false).replace(/^\w+\s*(?:\(x\))?\s*=\s*/, "")); g.vars = Object.fromEntries(v.sliders.map(s => [s.key, { at:v.at?.[s.key] ?? s.start, lo:s.lo, hi:s.hi }])); g.x = [...(v.x.range || [-10, 10])]; g.y = v.y.range ? [...v.y.range] : null; g.points = v.points.map(p => ({ x:p.a.run({}), y:p.b.run({}), label:p.label })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)); return d;
}

/* ---------- Opening and closing ---------- */
/* to: { kind:"lesson", section, raw } puts it in the lesson being read, { kind:"library", id } keeps it, { kind:"answer", el } adds it to an answer. */
function openDrawing(to, d = null, memory = "") {
  const kept = !d && load(DRAW_DRAFT, null); drawing = { d:d || (kept?.mode ? kept : drawBlank()), to, undo:[], redo:[], sel:null, tool:"pen", color:"", dirty:false, note:"", check:null, memory };
  if (memory && !kept?.mode) drawing.d.title = memory; if (kept?.mode && !d) drawing.note = "This is the drawing you were part way through.";
  drawDraw(); $("drawDlg").showModal(); document.activeElement?.blur(); /* or a phone opens its keyboard for the title */ drawOne().fit?.(); drawDraw();
}
const drawKeep = () => { if (drawing?.dirty && !drawEmpty(drawing.d)) save(DRAW_DRAFT, drawing.d); else drop(DRAW_DRAFT); };
/* One step you can undo. Call it before a change. */
function drawStep() { const s = drawing; s.undo.push(JSON.stringify(s.d)); if (s.undo.length > 80) s.undo.shift(); s.redo = []; s.dirty = true; s.check = null; s.note = ""; }
function drawBack(from, to) { const s = drawing; if (!s[from].length) return; s[to].push(JSON.stringify(s.d)); s.d = JSON.parse(s[from].pop()); s.sel = null; s.dirty = true; drawDraw(); }

/* ---------- The screen ---------- */
const drawIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const drawDone = to => to.kind === "answer" ? "Add to my answer" : to.kind === "library" ? (to.id ? "Save changes" : "Save to Library") : to.raw ? "Save changes" : "Add to lesson";
function drawDraw() {
  const s = drawing, d = s.d, one = drawOne(), down = $("drawBody").scrollTop, scroll = $("drawBody").querySelector(".dw-area"), at = scroll ? [scroll.scrollLeft, scroll.scrollTop] : null, focus = document.activeElement?.closest("#drawDlg") ? document.activeElement : null, key = focus?.dataset.f || focus?.id, caret = focus && "selectionStart" in focus ? focus.selectionStart : null;
  if (document.activeElement?.id !== "drawTitle") $("drawTitle").value = d.title; $("drawUndo").disabled = !s.undo.length; $("drawRedo").disabled = !s.redo.length;
  $("drawBody").innerHTML = `<div class="seg" role="group" aria-label="What to draw">${Object.entries(DRAW_MODES).map(([k, t]) => `<button data-act="draw-mode" data-m="${k}" aria-pressed="${d.mode === k}">${t}</button>`).join("")}</div>
    ${one.html(d, s)}${s.note ? `<p class="small muted" role="status">${esc(s.note)}</p>` : ""}${drawCheckHtml(s)}`;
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
  const s = drawing, fence = drawFence(s.d); if (!fence) { s.note = s.d.mode === "boxes" ? "Join at least two boxes with an arrow first." : s.d.mode === "shapes" ? "Draw at least two shapes first." : "PRISM can't draw this yet. Check the formula or the numbers."; return drawDraw(); }
  if (to.kind === "answer") drawnInsert(to.el, fence, to.old);
  else if (to.kind === "lesson") { const [c, u] = currentUnit(); if (!u?.body || courseWorking) return toast("Finish the current operation first."); placeVisual(c, u, to.section, fence, to.raw); }
  else if (to.id) {
    const m = changeMedia(to.id, m => { m.figure = fence; m.key = mediaKey({ figure:fence }); m.title = plainMath(s.d.title) || m.title; }), all = queue(), k = all.find(x => x.mediaId === to.id);
    if (k) { k.figure = fence; k.expertKey = mediaAnswer(m); k.rev = (k.rev || 0) + 1; save("prism_spaced_queue", all); } if (mediaShown?.saved?.id === to.id) { mediaShown.saved = m; mediaDraw(); }
  } else { const u = drawLesson(), from = u ? mediaFrom(lessonSee(currentUnit()[0], u)) : { course:"", topic:"", discipline:"" }; if (!await saveMedia({ figure:fence, title:plainMath(s.d.title) || "My drawing", caption:"" }, from)) return; toast("Saved in Library. In a few days you'll be asked to rebuild it"); }
  s.dirty = false; drop(DRAW_DRAFT); $("drawDlg").close(); if (S.tab === "vault") renderMedia();
}

Object.assign(actions, {
  "draw-mode":el => { const s = drawing; if (s.d.mode === el.dataset.m) return; s.d.mode = el.dataset.m; s.sel = null; s.check = null; drawDraw(); drawOne().fit?.(); },
  "draw-undo":() => drawBack("undo", "redo"), "draw-redo":() => drawBack("redo", "undo"),
  "draw-clear":() => { drawStep(); const b = drawBlank(), d = drawing.d; d[d.mode] = b[d.mode]; drawing.sel = null; drawDraw(); },
  "draw-done":() => drawFinish(drawing.to), "draw-library":() => drawFinish({ kind:"library" }), "draw-check":el => busy(el, "Checking…", drawCheck),
  "draw-lesson":() => { const [, u] = currentUnit(); if (u?.body) openDrawing({ kind:"lesson", section:+$("visualSection")?.value || 0 }); },
  "draw-memory":() => { const [, u] = currentUnit(); if (u?.body) openDrawing({ kind:"library" }, null, plainMath(u.body.title || u.name)); },
  "draw-new":() => openDrawing({ kind:"library" }),
  "draw-saved":() => { const m = mediaShown?.saved, d = m?.figure && drawFrom(m.figure); if (d) openDrawing({ kind:"library", id:m.id }, d); }
});
$("drawDlg").addEventListener("input", e => { if (e.target.id !== "drawTitle") return; drawing.d.title = e.target.value; drawing.dirty = true; });
$("drawDlg").addEventListener("close", () => { if (!drawing) return; if (drawing.to.raw || drawing.to.id || drawing.to.old) drop(DRAW_DRAFT); else drawKeep(); drawing = null; });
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
