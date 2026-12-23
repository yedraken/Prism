/* Draws lesson text: words, lists, tables, formulas and diagrams (core/blocks.js splits it, core/visual-forms.js reads the diagrams).
   Diagrams are ordinary page elements wherever words matter, so labels wrap, follow the theme and stay readable on a phone. */
const visualDraw = {}, liveVisuals = new Map(); // The second holds each drawing's data while it is on screen, for its sliders.
const vLabel = (s, tag = "b") => `<${tag} class="vz-l">${typeset(s)}</${tag}>`, vNote = s => s ? `<span class="vz-n">${typeset(s)}</span>` : "";
const vNumbered = items => `<ol class="vz-key">${items.map(x => `<li><span><b class="vz-l">${typeset(x.label)}</b>${x.side ? ` <small>${typeset(x.side)}</small>` : ""}${x.note ? vNote(x.note) : ""}</span></li>`).join("")}</ol>`;
function tableHtml(t, title = "") {
  const side = i => t.sides?.[i] ? ` style="text-align:${t.sides[i]}"` : "";
  return `<div class="lessonTable" role="region" tabindex="0" aria-label="${esc(title || "Table")}"><table><thead><tr>${t.head.map((h, i) => `<th scope="col"${side(i)}>${typeset(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map((x, i) => i ? `<td${side(i)}>${typeset(x)}</td>` : `<th scope="row"${side(i)}>${typeset(x)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
/* Forgets drawings that have left the page. The newest may not have reached it yet. */
let liveMost = 160;
function liveTidy() { const here = new Set([...document.querySelectorAll("[data-vz]")].map(x => x.dataset.vz)); [...liveVisuals.keys()].slice(0, -80).forEach(k => { if (!here.has(k)) liveVisuals.delete(k); }); liveMost = liveVisuals.size + 80; }
/* opt.bare draws only the diagram. opt.save:false leaves out saving, for one that is already saved. */
function visualHtml(v, opt = {}) {
  const id = "vz" + uid(); liveVisuals.set(id, v); if (liveVisuals.size > liveMost) liveTidy();
  let inner = ""; try { inner = visualDraw[v.form]?.(v, id) || ""; } catch (e) { console.warn("Diagram not drawn", v.form, e); }
  if (!inner) return "";
  const hides = (inner.match(/class="(?:[\w -]*\s)?vz-l\b/g) || []).length >= 3 && !["graph", "compare"].includes(v.form), order = !!visualOrder(v), source = v.fence && !opt.bare;
  const tools = opt.bare ? "" : [hides && `<button class="link" data-act="vz-quiz" aria-pressed="false">Hide labels</button>`, order && `<button class="link" data-act="vz-build" aria-pressed="false">Put in order</button>`, source && opt.save !== false && saveFigureLink(v.fence), source && opt.save !== false && `<button class="link vz-ask" data-act="vz-ask">Ask</button>`].filter(Boolean).join("");
  return `<figure class="vz" data-vz="${id}" data-form="${v.form}">${v.title ? `<figcaption>${typeset(v.title)}</figcaption>` : ""}<div class="vz-body">${inner}</div>${v.caption ? `<p class="vz-cap">${typeset(v.caption)}</p>` : ""}${tools ? `<div class="vz-tools">${tools}</div>` : ""}</figure>`;
}
/* A diagram that can't be read is still shown, as the lines it was written in. */
const visualFallback = b => { const rows = b.body.split("\n").map(vCells).filter(c => c[0]); return `<figure class="vz">${b.title ? `<figcaption>${typeset(b.title)}</figcaption>` : ""}<ul class="vz-plain">${rows.slice(0, 20).map(c => `<li>${vLabel(c[0])}${vNote(c.slice(1).join(" · "))}</li>`).join("")}</ul></figure>`; };
function blockHtml(b) {
  switch (b.type) {
    case "fence": {
      const known = visualName(b.form);
      if (b.open && known) return `<figure class="vz vz-wait" role="status">${b.title ? `Drawing “${esc(plainMath(b.title))}”…` : "Drawing a diagram…"}</figure>`;
      const v = known && readVisual(b.form, b.title, b.body);
      if (v) v.fence = visualFence(known, b.title, b.body);
      return v ? visualHtml(v) || visualFallback(b) : known ? visualFallback(b) : b.body.trim() ? `<pre class="lessonCode"><code>${esc(b.body)}</code></pre>` : "";
    }
    case "table": return tableHtml(b);
    case "head": return `<h4 class="lessonHead">${typeset(b.text)}</h4>`;
    case "list": { const tag = b.numbered ? "ol" : "ul"; return `<${tag} class="lessonList"${b.numbered && b.start > 1 ? ` start="${b.start}"` : ""}>${b.items.map(x => `<li${x.deep ? ` class="deep"` : ""}>${typeset(x.text)}</li>`).join("")}</${tag}>`; }
    case "quote": return `<blockquote class="lessonQuote">${typeset(b.text)}</blockquote>`;
    default: return `<p class="lessonCopy${/^[∀∃¬(]|^[A-Z]\([a-z]/.test(b.text) && b.text.length < 125 ? " expression" : ""}">${typeset(b.text)}</p>`;
  }
}
function lessonText(t) { return splitBlocks(String(t ?? "").replace(/(?<=\.)[ \t]+(?=Step \d)/g, "\n")).map(blockHtml).join(""); }

/* A question in one paragraph is a heading. One with a table or a list keeps its layout. */
const questionHtml = q => /\n|```/.test(String(q ?? "").trim()) ? `<div class="question">${lessonText(q)}</div>` : `<p class="question"><strong>${typeset(q)}</strong></p>`;

/* ---------- the forms drawn with page elements ---------- */
Object.assign(visualDraw, {
  flow:v => `<ol class="vz-flow">${v.steps.map(s => `<li${s.ways.length ? ` class="ask"` : ""}><div class="vz-box">${vLabel(s.label)}${vNote(s.note)}</div>${s.ways.length ? `<div class="vz-ways">${s.ways.map(w => `<div><small>${typeset(w.when)}</small>${vLabel(w.label)}${vNote(w.note)}</div>`).join("")}</div>` : ""}</li>`).join("")}</ol>`,
  // Down one side and back up the other, so any number of steps closes into a loop with room for its words.
  cycle(v) {
    const n = v.items.length, right = Math.ceil(n / 2), left = n - right, at = i => i === 0 ? [1, 1] : i <= right ? [2, i] : [1, n - i + 1];
    return `<ol class="vz-cycle" style="--rows:${right}">${v.items.map((x, i) => { const [col, row] = at(i), way = i === 0 ? "right" : i < right ? "down" : i === right ? "left" : "up", last = col === 1 && row === left, tall = last && left < right ? ` / span ${right - left + 1}` : ""; return `<li data-way="${n === 3 && i === 2 ? "left" : way}" style="grid-column:${col};grid-row:${row}${tall}"><span class="vz-num">${i + 1}</span>${vLabel(x.label)}${vNote(x.note)}</li>`; }).join("")}</ol>`;
  },
  tree:v => { const list = (nodes, deep) => `<ul class="vz-tree${deep ? "" : " vz-root"}">${nodes.map(n => `<li><div>${vLabel(n.label)}${vNote(n.note)}</div>${n.kids.length ? list(n.kids, deep + 1) : ""}</li>`).join("")}</ul>`; return list(v.roots, 0); },
  nested:v => { const box = (n, deep) => `<div class="vz-in" style="--deep:${deep}"><div>${vLabel(n.label)}${vNote(n.note)}</div>${n.kids.length ? `<div class="vz-kids">${n.kids.map(k => box(k, deep + 1)).join("")}</div>` : ""}</div>`; return v.roots.map(r => box(r, 0)).join(""); },
  timeline(v) {
    const at = v.items.map(x => x.at), dated = at.every(Number.isFinite) && at.every((x, i) => !i || x >= at[i - 1]), gaps = at.map((x, i) => i ? x - at[i - 1] : 0), most = Math.max(...gaps, 1);
    return `<ol class="vz-time">${v.items.map((x, i) => `<li style="--gap:${dated && i ? Math.round(6 + 34 * Math.sqrt(gaps[i] / most)) : 12}px"><time>${typeset(x.when)}</time><div>${vLabel(x.label)}${vNote(x.note)}</div></li>`).join("")}</ol>`;
  },
  layers:v => `<ol class="vz-layers">${v.items.map((x, i) => `<li style="--mix:${Math.round(10 + 26 * i / Math.max(1, v.items.length - 1))}%">${vLabel(x.label)}${vNote(x.note)}</li>`).join("")}</ol>`,
  spectrum(v) {
    const rows = []; const dots = v.items.map((x, i) => { let r = 0; while (rows[r] !== undefined && x.pos - rows[r] < 9) r++; rows[r] = x.pos; return `<i style="left:${x.pos.toFixed(2)}%;--row:${r}">${i + 1}</i>`; }).join("");
    return `<div class="vz-ends"><span>${typeset(v.left || (v.real ? niceNumber(v.lo) + (v.unit ? " " + v.unit : "") : ""))}</span><span>${typeset(v.right || (v.real ? niceNumber(v.hi) + (v.unit ? " " + v.unit : "") : ""))}</span></div><div class="vz-scale" style="--rows:${rows.length}">${dots}</div>${v.log ? `<p class="vz-cap">Each equal step along the line multiplies the amount.</p>` : ""}${vNumbered(v.items.map(x => ({ label:x.label, side:v.real ? (/\de[+-]?\d/i.test(x.shown) ? niceNumber(x.at) : x.shown) + (v.unit && !x.shown.includes(v.unit) ? " " + v.unit : "") : "", note:x.note })))}`;
  },
  quadrant(v) {
    const cell = (c, k) => `<div data-k="${k}">${c.label ? vLabel(c.label) + (v.items.length ? "" : vNote(c.note)) : ""}</div>`;
    return `<div class="vz-quad"><span class="y1">${typeset(v.y[1])}</span><div class="vz-cells${v.items.length ? " dots" : ""}">${v.cells.map((c, i) => cell(c, i)).join("")}${v.items.map((x, i) => `<i style="left:${x.x}%;bottom:${x.y}%">${i + 1}</i>`).join("")}</div><span class="y0">${typeset(v.y[0])}</span><span class="x"><span>${typeset(v.x[0])}</span><span>${typeset(v.x[1])}</span></span></div>${v.items.length ? vNumbered(v.items) : ""}`;
  },
  share:v => `<div class="vz-share">${v.items.map((x, i) => `<i style="flex:${x.part.toFixed(3)} 0 0;--c:var(--vz${i % 6})"></i>`).join("")}</div><ul class="vz-legend">${v.items.map((x, i) => `<li style="--c:var(--vz${i % 6})"><b class="vz-l">${typeset(x.label)}</b><span>${/%/.test(x.shown) ? typeset(x.shown) : `${typeset(x.shown)} · ${Math.round(x.part)}%`}</span></li>`).join("")}</ul>`,
  bars(v) {
    const all = v.rows.flatMap(r => r.values), hi = Math.max(0, ...all), lo = Math.min(0, ...all), span = hi - lo || 1, zero = -lo / span * 100;
    return `${vKeys(v.names)}<div class="vz-bars">${v.rows.map(r => `<div><b class="vz-l">${typeset(r.label)}</b>${r.values.map((x, i) => `<span class="vz-bar"><span><i${x < 0 ? ` class="under"` : ""} style="left:${(x < 0 ? zero + x / span * 100 : zero).toFixed(2)}%;width:${Math.max(.6, Math.abs(x) / span * 100).toFixed(2)}%;--c:var(--vz${i})"></i></span><small>${typeset(r.shown[i])}</small></span>`).join("")}</div>`).join("")}</div>${v.axis ? `<p class="vz-cap">${typeset(v.axis)}</p>` : ""}`;
  },
  argument:v => `<ol class="vz-arg">${v.items.map(x => `<li data-kind="${x.kind}"><small>${x.says}</small><span class="vz-l">${typeset(x.text)}</span></li>`).join("")}</ol>`,
  worked:v => `<ol class="vz-work">${v.rows.map(r => `<li><span class="vz-l vz-line">${typeset(r.line)}</span>${vNote(r.why)}</li>`).join("")}</ol>`,
  annotate:v => `<p class="vz-text">${v.parts.map(p => p.n ? `<mark>${typeset(p.text)}<sup>${p.n}</sup></mark>` : typeset(p.text)).join("")}</p>${vNumbered(v.notes.map(x => ({ label:x.key, note:x.note })))}`,
  compare:v => tableHtml(v, v.title)
});
const vKeys = (names, show = typeset) => names.length ? `<ul class="vz-keys">${names.map((x, i) => `<li style="--c:var(--vz${i})"><span>${show(x)}</span></li>`).join("")}</ul>` : "";

actions["vz-quiz"] = el => { const box = el.closest(".vz"); if (box.classList.contains("building")) orderStop(box); const on = box.classList.toggle("quiz"); box.querySelectorAll(".vz-l.seen").forEach(x => x.classList.remove("seen")); el.setAttribute("aria-pressed", on); el.textContent = on ? "Show labels" : "Hide labels"; };
document.addEventListener("click", e => { const l = e.target.closest?.(".vz.quiz .vz-l"); if (l) l.classList.toggle("seen"); });
