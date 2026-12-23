/* Shapes and a pen. Drag to draw, tap Change to pick something up, move it, name it or recolour it. */
const SHAPE_TOOLS = { pick:["Change", "M5 3l6 16 2.5-6.5L20 10z"], pen:["Pen", "M4 20l4-1L19 8l-3-3L5 16z"], line:["Line", "M5 19 19 5"], arrow:["Arrow", "M5 19 19 5M10 5h9v9"], circle:["Circle", "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16"], rect:["Box", "M4 6h16v12H4z"], poly:["Triangle", "M12 5 20 19H4z"], text:["Words", "M5 6h14M12 6v13"] };
const shapeSnap = n => Math.round(n / 2.5) * 2.5;
const shapePoint = (e, d) => { const r = $("drawBody").querySelector(".dw-paper svg").getBoundingClientRect(), k = d.shapes.w / r.width; return [Math.max(0, Math.min(d.shapes.w, (e.clientX - r.left) * k)), Math.max(0, Math.min(d.shapes.h, (e.clientY - r.top) * k))]; };
const segNear = (p, a, b) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l)) : 0; return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])); };
const shapePairs = n => { const out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; };
/* How far a tap is from a shape, so the nearest one is picked up. */
function shapeNear(s, p) {
  const n = s.n; if (s.shape === "circle") { const d = Math.hypot(p[0] - n[0], p[1] - n[1]); return s.fill && d < n[2] ? 0 : Math.abs(d - n[2]); }
  if (s.shape === "rect") { const inside = p[0] > n[0] && p[0] < n[0] + n[2] && p[1] > n[1] && p[1] < n[1] + n[3], c = [[n[0], n[1]], [n[0] + n[2], n[1]], [n[0] + n[2], n[1] + n[3]], [n[0], n[1] + n[3]]]; return inside && (s.fill || s.label) ? 1 : Math.min(...c.map((q, i) => segNear(p, q, c[(i + 1) % 4]))); }
  if (s.shape === "line" || s.shape === "arrow") return segNear(p, n.slice(0, 2), n.slice(2)); if (s.shape === "text" || s.shape === "dot") return Math.max(0, Math.hypot((p[0] - n[0]) / Math.max(1, (s.label || "").length * .25), p[1] - n[1]) - 1.5);
  if (s.shape === "arc") return Math.abs(Math.hypot(p[0] - n[0], p[1] - n[1]) - n[2]); const q = shapePairs(n); return Math.min(...q.map((a, i) => i || s.shape === "poly" ? segNear(p, a, q[(i || q.length) - 1]) : 99));
}
function shapeMove(s, dx, dy) { if (["circle", "arc", "rect", "dot", "text"].includes(s.shape)) { s.n[0] += dx; s.n[1] += dy; } else s.n = s.n.map((v, i) => v + (i % 2 ? dy : dx)); }
/* The shape a drag makes, from where it began to where it is. */
function shapeMade(tool, a, b) {
  const [x, y] = a.map(shapeSnap), [X, Y] = b.map(shapeSnap); if (tool === "circle") return [x, y, Math.max(2.5, shapeSnap(Math.hypot(b[0] - a[0], b[1] - a[1])))]; if (tool === "rect") return [Math.min(x, X), Math.min(y, Y), Math.abs(X - x), Math.abs(Y - y)]; if (tool === "poly") return [(x + X) / 2, Math.min(y, Y), Math.max(x, X), Math.max(y, Y), Math.min(x, X), Math.max(y, Y)];
  // A line drawn nearly level or nearly upright becomes exactly so.
  return tool === "line" || tool === "arrow" ? [x, y, Math.abs(X - x) < 3 ? x : X, Math.abs(Y - y) < 3 ? y : Y] : [x, y, X, Y];
}
let shapeDrag = null;
drawParts.shapes = {
  html(d, s) {
    const one = s.tool === "pick" ? d.shapes.list[s.sel] : null, now = one ? one.shape : s.tool, fills = ["circle", "rect", "poly"].includes(now), dashes = !["pen", "text", "pick"].includes(now);
    return `<div class="dw-paper vz" data-tool="${s.tool}"></div><div class="dw-bar stack"><div class="dw-tools" role="group" aria-label="Tool">${Object.entries(SHAPE_TOOLS).map(([k, [t, i]]) => `<button data-act="shape-tool" data-t="${k}" aria-pressed="${s.tool === k}">${drawIcon(i)}<span>${t}</span></button>`).join("")}</div>
      <div class="dw-looks">${drawColours(one ? one.color : s.color, "shape-colour")}<span>${fills ? `<button data-act="shape-fill" aria-pressed="${!!(one ? one.fill : s.fill)}" aria-label="Filled">${drawIcon("M5 5h14v14H5zM8 8h8v8H8z")}</button>` : ""}${dashes ? `<button data-act="shape-dash" aria-pressed="${!!(one ? one.dash : s.dash)}" aria-label="Dashed">${drawIcon("M3 12h4M10 12h4M17 12h4")}</button>` : ""}</span></div>
      ${one ? `<label class="field"><span>${one.shape === "text" ? "Words" : "Name it"}</span><input data-f="shape" type="text" maxlength="44" autocomplete="off" value="${esc(one.label || "")}" placeholder="${one.shape === "text" ? "What does it say?" : "Optional"}"></label><div class="spread"><span class="small muted">Drag it to move it.</span><button class="link danger" data-act="shape-delete">Delete</button></div>` : `<p class="small muted">${s.tool === "pick" ? "Change. Tap something you drew to move it, name it or delete it." : s.tool === "text" ? "Words. Tap where they should go." : `${SHAPE_TOOLS[s.tool][0]}. Drag to draw${s.tool === "circle" ? ", from the middle outwards" : ""}.`}</p>`}${one ? "" : drawClear(d)}</div>`;
  },
  paint(d, s) {
    const box = $("drawBody").querySelector(".dw-paper"), list = [...d.shapes.list, ...(shapeDrag?.made ? [shapeDrag.made] : [])], svg = visualDraw.sketch({ w:d.shapes.w, h:d.shapes.h, shapes:list, title:"Drawing" }), k = 340 / d.shapes.w, one = s.tool === "pick" && d.shapes.list[s.sel];
    let ring = ""; if (one) { const n = one.n, q = one.shape === "circle" || one.shape === "arc" ? [[n[0] - n[2], n[1] - n[2]], [n[0] + n[2], n[1] + n[2]]] : one.shape === "rect" ? [[n[0], n[1]], [n[0] + n[2], n[1] + n[3]]] : one.shape === "text" || one.shape === "dot" ? [[n[0] - 6, n[1] - 4], [n[0] + 6, n[1] + 4]] : shapePairs(n), xs = q.map(p => p[0] * k), ys = q.map(p => p[1] * k); ring = `<rect class="dw-ring" x="${Math.min(...xs) - 7}" y="${Math.min(...ys) - 7}" width="${Math.max(...xs) - Math.min(...xs) + 14}" height="${Math.max(...ys) - Math.min(...ys) + 14}" rx="6"/>`; }
    const dots = d.shapes.list.length || shapeDrag ? "" : `<text class="tick" x="170" y="${(d.shapes.h * k / 2).toFixed(0)}" text-anchor="middle" font-size="13">Draw here</text>`; box.innerHTML = svg.replace("</svg>", ring + dots + "</svg>");
  },
  down(e, d, s) {
    if (!e.isPrimary || e.button || !e.target.closest(".dw-paper")) return; e.preventDefault(); e.target.closest(".dw-paper").setPointerCapture?.(e.pointerId); const p = shapePoint(e, d);
    if (s.tool === "pick") { const near = d.shapes.list.map((x, i) => [shapeNear(x, p), i]).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0], hit = near && near[0] < 5 ? near[1] : null, was = s.sel; s.sel = hit; shapeDrag = hit == null ? null : { pick:hit, last:p, start:p }; if (was !== hit) drawDraw(); return; }
    if (s.tool === "text") { shapeDrag = { text:p }; return; } if (d.shapes.list.length >= 60) { s.note = "That's as many shapes as one drawing can hold."; return drawDraw(); }
    shapeDrag = { a:p, pts:[p], made:null };
  },
  move(e, d, s) {
    const k = shapeDrag; if (!k || !e.isPrimary || k.text) return; const p = shapePoint(e, d);
    if (k.pick != null) { if (!k.moved && Math.hypot(p[0] - k.start[0], p[1] - k.start[1]) < 1.5) return; if (!k.moved) { drawStep(); k.moved = true; } shapeMove(d.shapes.list[k.pick], p[0] - k.last[0], p[1] - k.last[1]); k.last = p; return this.paint(d, s); }
    const looks = { color:s.color, dash:!!s.dash && s.tool !== "pen", fill:!!s.fill && ["circle", "rect", "poly"].includes(s.tool), label:"" };
    if (s.tool === "pen") { for (const q of e.getCoalescedEvents?.() || [e]) k.pts.push(shapePoint(q, d)); k.made = { shape:"pen", n:k.pts.flat(), ...looks }; } else if (k.made || Math.hypot(p[0] - k.a[0], p[1] - k.a[1]) > 2) k.made = { shape:s.tool, n:shapeMade(s.tool, k.a, p), ...looks }; this.paint(d, s);
  },
  up(e, d, s) {
    const k = shapeDrag; if (!k || !e.isPrimary) return; shapeDrag = null; if (e.type === "pointercancel") return drawDraw();
    if (k.pick != null) { if (k.moved) { const x = d.shapes.list[k.pick]; if (x.shape !== "pen") x.n = x.n.map(shapeSnap); } return drawDraw(); }
    if (k.text) { drawStep(); d.shapes.list.push({ shape:"text", n:k.text.map(shapeSnap), color:s.color, dash:false, fill:false, label:"" }); s.sel = d.shapes.list.length - 1; s.tool = "pick"; drawDraw(); return $("drawBody").querySelector("[data-f=shape]").focus(); }
    if (!k.made) return this.paint(d, s); if (k.made.shape === "pen") { let pts = penSimple(k.pts, .35); for (let near = .6; pts.length > 110; near *= 1.6) pts = penSimple(k.pts, near); if (pts.length < 2) return this.paint(d, s); k.made.n = pts.flat().map(drawNumber); } else if (k.made.shape === "rect" && (k.made.n[2] < 2 || k.made.n[3] < 2)) return this.paint(d, s);
    drawStep(); d.shapes.list.push(k.made); drawDraw();
  },
  key(e, d, s) { if (s.tool === "pick" && s.sel != null && ["Delete", "Backspace"].includes(e.key)) { e.preventDefault(); actions["shape-delete"](); } }
};
const shapeLook = (key, value) => { const s = drawing, one = s.tool === "pick" && s.d.shapes.list[s.sel]; if (one) { drawStep(); one[key] = value; } else s[key] = value; drawDraw(); };
Object.assign(actions, {
  "shape-tool":el => { drawing.tool = el.dataset.t; drawing.sel = null; drawDraw(); }, "shape-colour":el => shapeLook("color", el.dataset.c),
  "shape-fill":el => shapeLook("fill", el.getAttribute("aria-pressed") !== "true"), "shape-dash":el => shapeLook("dash", el.getAttribute("aria-pressed") !== "true"),
  "shape-delete":() => { const s = drawing; if (s.sel == null) return; drawStep(); s.d.shapes.list.splice(s.sel, 1); s.sel = null; drawDraw(); }
});
let shapeTyping = null;
$("drawDlg").addEventListener("input", e => { const s = drawing; if (e.target.dataset.f !== "shape" || !s) return; const one = s.d.shapes.list[s.sel]; if (!one) return; if (shapeTyping !== s.sel) { drawStep(); shapeTyping = s.sel; } one.label = e.target.value; drawParts.shapes.paint(s.d, s); });
$("drawDlg").addEventListener("focusout", e => { if (e.target.dataset.f !== "shape") return; shapeTyping = null; const s = drawing, one = s?.d.shapes.list[s.sel]; if (one?.shape === "text" && !one.label.trim()) { s.d.shapes.list.splice(s.sel, 1); s.sel = null; setTimeout(() => { if (drawing === s) drawDraw(); }, 0); } }); // Words with nothing in them would be invisible.
