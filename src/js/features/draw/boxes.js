/* Boxes and arrows. Tap to add a box, drag a box to move it, drag from one of its dots to join it to another. */
const boxOf = id => drawing.d.boxes.nodes.find(n => n.id === id), boxAt = n => ({ ...flowSize(n), x:n.x, y:n.y });
const boxFree = (g, x, y, skip) => !g.nodes.some(n => n.id !== skip && Math.abs(n.x - x) < 92 && Math.abs(n.y - y) < 50);
function boxAdd(g, x, y, extra = {}) { const n = { id:"n" + uid(), label:"", shape:"box", color:"", x:Math.max(50, Math.round(x / 5) * 5), y:Math.max(28, Math.round(y / 5) * 5), ...extra }; g.nodes.push(n); return n; }
/* Where a new box goes when it grows out of another: that way if there is room, beside it if not. */
function boxBeside(g, n, way) { const [dx, dy] = { down:[0, 88], up:[0, -88], right:[148, 0], left:[-148, 0] }[way]; let x = n.x + dx, y = n.y + dy; if (x < 50) x = n.x + 148; if (y < 28) y = n.y + 88; for (let k = 1; k < 9 && !boxFree(g, x, y); k++) { const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 132; if (dy) x = Math.max(50, n.x + side); else y = Math.max(28, n.y + side * .55); } return [x, y]; }
const boxFocus = () => { const f = $("drawBody").querySelector("[data-f=words]"); f?.focus({ preventScroll:true }); f?.select?.(); };
const boxPoint = e => { const r = $("drawBody").querySelector(".dw-world").getBoundingClientRect(); return { x:e.clientX - r.left, y:e.clientY - r.top }; };
const boxUnder = (g, p, skip) => g.nodes.find(n => { const b = boxAt(n); return n.id !== skip && Math.abs(p.x - n.x) < b.w / 2 + 14 && Math.abs(p.y - n.y) < b.h / 2 + 14; });
function boxEdges(g, sel) {
  const at = new Map(g.nodes.map(n => [n.id, boxAt(n)])), pair = flowPairs(g.edges);
  return g.edges.map((e, i) => { const a = at.get(e.a), b = e.a === e.b ? a : at.get(e.b); if (!a || !b) return ""; const p = flowPath(a, b, null, pair[i], g.nodes.filter(n => n.id !== e.a && n.id !== e.b).map(n => at.get(n.id))); return `<g class="dw-edge${sel === e.id ? " on" : ""}" data-edge-id="${e.id}"><path class="hit" d="${p.d}"/>${flowEdgeSvg(e, p)}${e.label ? vText(p.mid.x, p.mid.y, e.label, { size:12.5, cls:"halo flabel", w:110 }) : ""}</g>`; }).join("");
}
/* More boxes than this can't be read on a phone, or by the AI. */
const BOX_MOST = 40, boxFull = g => g.nodes.length >= BOX_MOST && (drawing.note = "That's as many boxes as one drawing can hold.", drawDraw(), true);
let boxDrag = null;
drawParts.boxes = {
  html(d, s) {
    const g = d.boxes, n = s.sel && boxOf(s.sel), e = s.sel && g.edges.find(x => x.id === s.sel);
    const bar = n ? `<label class="field"><span>Words in this box</span><input data-f="words" type="text" maxlength="90" autocomplete="off" enterkeyhint="done" value="${esc(n.label)}" placeholder="What does it say?"></label><div class="seg small" role="group" aria-label="Shape">${[["box", "Step"], ["ask", "Question"], ["round", "Start or end"], ["note", "Note"]].map(([k, t]) => `<button data-act="box-shape" data-s="${k}" aria-pressed="${n.shape === k}">${t}</button>`).join("")}</div><div class="spread">${drawColours(n.color, "box-colour")}<span class="row"><button class="btn" data-act="box-next">Add next</button><button class="link danger" data-act="box-delete">Delete</button></span></div>`
      : e ? `<label class="field"><span>Words on this arrow</span><input data-f="words" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(e.label)}" placeholder="Optional, e.g. yes"></label><div class="seg small" role="group" aria-label="Arrow">${[["arrow", "One way"], ["both", "Both ways"], ["line", "Plain line"]].map(([k, t]) => `<button data-act="edge-kind" data-k="${k}" aria-pressed="${e.kind === k}">${t}</button>`).join("")}</div><div class="spread"><button class="btn" data-act="edge-flip">Turn it round</button><button class="link danger" data-act="box-delete">Delete</button></div>`
      : `<div class="spread"><p class="small muted">${g.nodes.length ? "Tap a box or arrow to change it. Drag from a dot to join two." : "Tap anywhere to add your first box."}</p><span class="row"><button class="btn" data-act="box-add">Add a box</button>${g.nodes.length > 1 && g.edges.length ? `<button class="btn" data-act="box-tidy">Tidy up</button>` : ""}${drawClear(d)}</span></div>`;
    return `<div class="dw-area dw vz" tabindex="0" aria-label="Drawing area"><div class="dw-world"><svg class="dw-lines" aria-hidden="true"></svg>${g.nodes.map(x => { const b = boxAt(x), on = s.sel === x.id; return `<div class="dw-box ${x.shape} ${x.color}${on ? " on" : ""}" role="button" tabindex="0" data-box="${x.id}" aria-label="${esc(x.label || "Empty box")}" style="left:${x.x - b.w / 2}px;top:${x.y - b.h / 2}px;width:${b.w}px;height:${b.h}px"><span>${esc(plainMath(x.label)) || "…"}</span>${on ? ["up", "right", "down", "left"].map(w => `<i class="dw-dot ${w}" data-dot="${w}" role="button" aria-label="Join ${w}"></i>`).join("") : ""}</div>`; }).join("")}</div></div><div class="dw-bar stack">${bar}</div>`;
  },
  paint(d, s) {
    const area = $("drawBody").querySelector(".dw-area"), world = area.firstElementChild, g = d.boxes, bs = g.nodes.map(boxAt), W = Math.max(0, area.clientWidth - 2, ...bs.map(b => b.x + b.w / 2 + 70)), H = Math.max(0, area.clientHeight - 2, ...bs.map(b => b.y + b.h / 2 + 90));
    world.style.width = W + "px"; world.style.height = H + "px"; const svg = world.firstElementChild; svg.setAttribute("width", W); svg.setAttribute("height", H); svg.innerHTML = boxEdges(g, s.sel) + (boxDrag?.link ? `<path class="dw-link" d="M${boxDrag.from.x} ${boxDrag.from.y}L${boxDrag.p.x} ${boxDrag.p.y}"/>` : "");
  },
  down(e, d, s) {
    if (!e.isPrimary || e.button || !e.target.closest(".dw-world")) return; const p = boxPoint(e), dot = e.target.closest("[data-dot]"), box = e.target.closest("[data-box]"), edge = e.target.closest("[data-edge-id]");
    boxDrag = dot ? { link:true, id:box.dataset.box, way:dot.dataset.dot, from:boxOf(box.dataset.box), start:p, p } : box ? { id:box.dataset.box, start:p, p, off:{ x:boxOf(box.dataset.box).x - p.x, y:boxOf(box.dataset.box).y - p.y } } : edge ? { edge:edge.dataset.edgeId, start:p, p } : { empty:true, start:p, p, sx:e.clientX, sy:e.clientY };
    e.preventDefault(); // Otherwise the tap goes on to focus the drawing area, and the keyboard closes again.
    if (box) { drawHold(e.target.closest(".dw-box"), e); }
  },
  move(e, d, s) {
    const k = boxDrag; if (!k || !e.isPrimary) return; const p = boxPoint(e); if (k.empty) { if (Math.hypot(e.clientX - k.sx, e.clientY - k.sy) > 8) k.moved = true; return; }
    if (!k.moved && Math.hypot(p.x - k.start.x, p.y - k.start.y) < 6) return; if (k.edge) return void (k.moved = true);
    if (!k.moved) { k.moved = true; if (!k.link) drawStep(); } k.p = p;
    if (k.link) { const hit = boxUnder(d.boxes, p, k.id); $("drawBody").querySelectorAll(".dw-box").forEach(x => x.classList.toggle("target", x.dataset.box === hit?.id)); return this.paint(d, s); }
    const n = boxOf(k.id); n.x = Math.max(40, Math.round((p.x + k.off.x) / 5) * 5); n.y = Math.max(24, Math.round((p.y + k.off.y) / 5) * 5); const b = boxAt(n), el = $("drawBody").querySelector(`[data-box="${k.id}"]`); el.style.left = n.x - b.w / 2 + "px"; el.style.top = n.y - b.h / 2 + "px"; this.paint(d, s);
  },
  up(e, d, s) {
    const k = boxDrag; if (!k || !e.isPrimary) return; boxDrag = null; if (e.type === "pointercancel") return drawDraw(); const g = d.boxes;
    if (k.empty) { if (k.moved) return; if (s.sel) { s.sel = null; return drawDraw(); } if (boxFull(g)) return; drawStep(); s.sel = boxAdd(g, k.p.x, k.p.y).id; drawDraw(); return boxFocus(); }
    if (k.edge) { s.sel = k.edge; return drawDraw(); }
    if (!k.link) { if (k.moved) { drawDraw(); return; } const same = s.sel === k.id; s.sel = k.id; drawDraw(); if (same) boxFocus(); return; }
    const hit = k.moved && boxUnder(g, k.p, k.id), old = hit && g.edges.find(x => x.a === k.id && x.b === hit.id); if (old) { s.sel = old.id; return drawDraw(); } if (!hit && boxFull(g)) return; drawStep(); let to = hit;
    if (!to) { const [x, y] = k.moved ? [k.p.x, k.p.y] : boxBeside(g, k.from, k.way); to = boxAdd(g, x, y); }
    g.edges.push({ id:"e" + uid(), a:k.id, b:to.id, label:"", kind:"arrow" });
    s.sel = hit ? g.edges[g.edges.length - 1].id : to.id; drawDraw(); if (!hit) { this.show(to); boxFocus(); }
  },
  show(n) { const a = $("drawBody").querySelector(".dw-area"), b = boxAt(n); if (n.y + b.h / 2 + 30 > a.scrollTop + a.clientHeight) a.scrollTop = n.y + b.h / 2 + 40 - a.clientHeight; if (n.x + b.w / 2 + 20 > a.scrollLeft + a.clientWidth) a.scrollLeft = n.x + b.w / 2 + 30 - a.clientWidth; },
  key(e, d, s) {
    const box = e.target.closest?.("[data-box]"); if (box && ["Enter", " "].includes(e.key)) { e.preventDefault(); s.sel = box.dataset.box; drawDraw(); return boxFocus(); }
    if (!s.sel) return; if (["Delete", "Backspace"].includes(e.key)) { e.preventDefault(); return actions["box-delete"](); }
    const go = { ArrowUp:[0, -10], ArrowDown:[0, 10], ArrowLeft:[-10, 0], ArrowRight:[10, 0] }[e.key], n = boxOf(s.sel); if (go && n) { e.preventDefault(); drawStep(); n.x = Math.max(40, n.x + go[0]); n.y = Math.max(24, n.y + go[1]); drawDraw(); }
  }
};
const boxChange = fn => { const s = drawing, t = boxOf(s.sel) || s.d.boxes.edges.find(e => e.id === s.sel); if (!t) return; drawStep(); fn(t, s.d.boxes); drawDraw(); };
Object.assign(actions, {
  "box-shape":el => boxChange(n => { n.shape = el.dataset.s; }), "box-colour":el => boxChange(n => { n.color = el.dataset.c; }), "edge-kind":el => boxChange(e => { e.kind = el.dataset.k; }), "edge-flip":() => boxChange(e => { [e.a, e.b] = [e.b, e.a]; }),
  "box-delete":() => { const s = drawing, g = s.d.boxes; drawStep(); g.nodes = g.nodes.filter(n => n.id !== s.sel); g.edges = g.edges.filter(e => e.id !== s.sel && e.a !== s.sel && e.b !== s.sel); s.sel = null; drawDraw(); },
  "box-add":() => { const s = drawing, g = s.d.boxes; if (boxFull(g)) return; const a = $("drawBody").querySelector(".dw-area"); let x = a.scrollLeft + a.clientWidth / 2, y = a.scrollTop + 50; for (let k = 0; k < 14 && !boxFree(g, x, y); k++) y += 66; drawStep(); const n = boxAdd(g, x, y); s.sel = n.id; drawDraw(); drawParts.boxes.show(n); boxFocus(); },
  "box-next":() => { const s = drawing, g = s.d.boxes, n = boxOf(s.sel); if (!n || boxFull(g)) return; drawStep(); const [x, y] = boxBeside(g, n, "down"), to = boxAdd(g, x, y); g.edges.push({ id:"e" + uid(), a:n.id, b:to.id, label:n.shape === "ask" ? ["yes", "no"][g.edges.filter(e => e.a === n.id).length] || "" : "", kind:"arrow" }); s.sel = to.id; drawDraw(); drawParts.boxes.show(to); boxFocus(); },
  "box-tidy":() => { const g = drawing.d.boxes; drawStep(); const at = new Map(g.nodes.map((n, i) => [n.id, i])), l = flowLayout({ nodes:g.nodes.map(({ x, y, ...n }) => n), edges:g.edges.map(e => ({ ...e, a:at.get(e.a), b:at.get(e.b) })) }), w = $("drawBody").querySelector(".dw-area").clientWidth, dx = Math.max(6, (w - l.W) / 2 - (l.routes?.some(r => r.lane) ? 14 : 0)); g.nodes.forEach((n, i) => { n.x = Math.round(l.at[i].x + dx); n.y = Math.round(l.at[i].y + 6); }); drawDraw(); }
});
let boxTyping = null;
$("drawDlg").addEventListener("input", e => {
  if (e.target.dataset.f !== "words" || drawing?.d.mode !== "boxes") return; const s = drawing, t = boxOf(s.sel) || s.d.boxes.edges.find(x => x.id === s.sel); if (!t) return; if (boxTyping !== s.sel) { drawStep(); boxTyping = s.sel; }
  t.label = e.target.value; if (boxOf(s.sel) && t.shape === "box" && /\?\s*$/.test(t.label)) t.shape = "ask"; // Ending with a question mark makes it a question.
  const el = $("drawBody").querySelector(`[data-box="${s.sel}"]`); if (el) { const b = boxAt(t); el.firstElementChild.textContent = plainMath(t.label) || "…"; Object.assign(el.style, { left:t.x - b.w / 2 + "px", top:t.y - b.h / 2 + "px", width:b.w + "px", height:b.h + "px" }); el.classList.toggle("ask", t.shape === "ask"); el.classList.toggle("box", t.shape === "box"); } drawParts.boxes.paint(s.d, s);
});
$("drawDlg").addEventListener("focusout", e => { if (e.target.dataset.f === "words") boxTyping = null; });
$("drawDlg").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset.f === "words" && drawing) { e.preventDefault(); drawing.sel = null; boxTyping = null; e.target.blur(); drawDraw(); } });
