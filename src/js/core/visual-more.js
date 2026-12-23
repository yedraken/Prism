/* More general kinds, for shapes the first set couldn't show: who does what to whom, spans, weighing up, what changed, where an amount
   goes, chances, analogies, rises and falls, and reading something piece by piece. Same rules as core/visual-forms.js. */
/* A year or an amount: "500 BC", "44 BCE", "1914", "3.5 million". */
const vYear = x => { const s = String(x ?? "").trim(), n = vNumber(s.replace(/^(?:AD|CE|c\.|ca\.?|about|~)\s*/i, "")), by = /\d\s*(trillion|billion|bn|million|m\b|thousand|k\b)/i.exec(s)?.[1].toLowerCase(); return /\d\s*BC(E)?\b/i.test(s) ? -n : by ? n * { t:1e12, b:1e9, m:1e6, k:1e3 }[by === "thousand" ? "k" : by[0]] : n; };
const vYears = list => list.every(n => Number.isInteger(n) && Math.abs(n) >= 1000 && Math.abs(n) <= 2200);
const vShown = (n, years) => years || n < 0 && n > -5000 && Number.isInteger(n) && years !== false ? (n < 0 ? `${-n} BC` : String(n)) : niceNumber(n);
const vKeyed = (lines, map, max) => lines.map(l => { const m = /^\s*([A-Za-z+\-−][A-Za-z]*)\s*:?\s+?(.+)$/.exec(l.replace(/^(\s*[+\-−])(?=\S)/, "$1 ")), k = map[m?.[1]?.toLowerCase()]; if (!k) return null; const c = vCells(m[2]); return c[0] ? { side:k, label:vClean(c[0], 200), note:vClean(c.slice(1).join(" · "), 240) } : null; }).filter(Boolean).slice(0, max);

visualForm("exchange", { name:"Who does what to whom", group:"happens", for:"messages, moves or goods passing between people, organs, countries or machines, in order", read(lines) {
  const who = [], acts = [], id = x => { const n = vClean(x, 30); let i = who.findIndex(w => norm(w) === norm(n)); if (i < 0 && who.length < 5 && n) i = who.push(n) - 1; return i; };
  for (const l of lines) { const c = vCells(l), m = /^(.+?)\s*(?:->|→|=>)\s*(.+)$/.exec(c[0]); if (!m || acts.length >= 12) continue; const a = id(m[1]), b = id(m[2]); if (a >= 0 && b >= 0) acts.push({ a, b, label:vClean(c[1] || "", 120), note:vClean(c.slice(2).join(" · "), 200) }); }
  return who.length >= 2 && acts.length >= 2 ? { who, acts } : null;
} });
visualForm("ranges", { name:"How long or how far each one runs", group:"happens", for:"overlapping lives, reigns, wars or eras, or the range each thing covers", read(lines) {
  const { set, rest } = vSettings(lines, ["unit", "scale", "x"]), log = /log/i.test(set.scale?.[0] || "");
  const items = rest.map(vCells).filter(c => c[0] && c[1]).slice(0, 12).map(c => { const p = c[1].split(/\s*(?:\bto\b|–|—|\.\.+|→|->)\s*|(?<=\d)\s*-\s*(?=\d)/), b = vYear(p[1] ?? p[0]); let a = vYear(p[0]); if (p[1] && /BC/i.test(p[1]) && !/BC|AD|CE/i.test(p[0])) a = -Math.abs(a); return { label:vClean(c[0], 60), shown:vClean(c[1], 40), lo:Math.min(a, b), hi:Math.max(a, b), note:vClean(c.slice(2).join(" · "), 200) }; }).filter(x => Number.isFinite(x.lo) && Number.isFinite(x.hi));
  if (items.length < 2) return null; const lo = Math.min(...items.map(x => x.lo)), hi = Math.max(...items.map(x => x.hi)); if (!(hi > lo) || log && lo <= 0) return null;
  return { items, lo, hi, log, unit:vClean(set.unit?.[0] || set.x?.[0], 40) };
} });
visualForm("change", { name:"Before and after", group:"happens", for:"what one event, idea or process changed", read(lines) {
  const { set, rest } = vSettings(lines, ["before", "after", "because", "cause"]), rows = rest.map(vCells).filter(c => c[0] && c[1] && c[2]).slice(0, 8).map(c => ({ label:vClean(c[0], 60), from:vClean(c[1], 140), to:vClean(c[2], 140) }));
  return rows.length ? { rows, before:vClean(set.before?.[0] || "Before", 50), after:vClean(set.after?.[0] || "After", 50), because:vClean(set.because?.[0] || set.cause?.[0], 200) } : null;
} });
visualForm("arc", { name:"A rise and fall", group:"happens", for:"the shape of a story, a crisis, an illness or a career, where the ups and downs matter more than exact figures", read(lines) {
  const { set, rest } = vSettings(lines, ["x", "y"]), items = rest.map(vCells).filter(c => c[0] && Number.isFinite(vNumber(c[1]))).slice(0, 9).map(c => ({ label:vClean(c[0], 70), at:Math.min(100, Math.max(0, vNumber(c[1]))), note:vClean(c.slice(2).join(" · "), 220) }));
  return items.length >= 3 ? { items, x:vClean(set.x?.[0], 50), y:vClean(set.y?.[0], 50) } : null;
} });
visualForm("pyramid", { name:"A pyramid", group:"made", for:"levels where few sit at the top and many at the base, or each rests on the one below", read:lines => { const items = vItems(lines, 7, 3); return items && { items }; } });
visualForm("hub", { name:"One thing, several sides", group:"made", for:"the themes, causes, uses or viewpoints around one subject, when they have no order", read(lines) { const { set, rest } = vSettings(lines, ["centre", "center", "middle"]), items = vItems(rest, 8, 3), centre = vClean(set.centre?.[0] || set.center?.[0] || set.middle?.[0], 60); return items && centre ? { centre, items } : null; } });
visualForm("gloss", { name:"Piece by piece", group:"made", for:"a sentence in another language, a word's parts, or a line of notation, with the meaning under each piece", read(lines) {
  const free = lines.findIndex(l => /^\s*(?:=|meaning\s*:|means\s*:)/i.test(l)), means = free >= 0 ? vClean(lines.splice(free, 1)[0].replace(/^\s*(?:=|\w+\s*:)\s*/, ""), 300) : "";
  const rows = lines.map(vCells).filter(c => c.length > 1).slice(0, 4), n = Math.min(16, rows[0]?.length || 0); return rows.length >= 2 && n >= 2 && rows.every(r => r.length >= n) ? { parts:Array.from({ length:n }, (_, i) => rows.map(r => vClean(r[i], 60))), means } : null;
} });
visualForm("formula", { name:"What each symbol means", group:"made", for:"a formula, law or piece of notation the reader has to be able to read", read(lines) {
  const at = lines.findIndex(l => /\$|\\/.test(l) || /=/.test(l)); if (at < 0) return null; const first = vCells(lines[at]), source = first[0].replace(/^\$+|\$+$/g, "").trim();
  const keys = lines.filter((_, i) => i !== at).map(vCells).filter(c => c[0] && c[1]).slice(0, 9).map(c => ({ key:c[0].replace(/\$/g, "").trim().slice(0, 40), label:vClean(c[1], 140), unit:vClean(c[2], 60) }));
  return source.length < 400 && keys.length >= 2 ? { source, keys } : null;
} });
const splitTotal = (edges, i) => Math.max(edges.filter(e => e.b === i).reduce((s, e) => s + e.v, 0), edges.filter(e => e.a === i).reduce((s, e) => s + e.v, 0));
visualForm("split", { name:"Where it goes", group:"relate", for:"an amount dividing as it moves: energy, money, water, votes, people", read(lines) {
  const { set, rest } = vSettings(lines, ["unit"]), nodes = [], edges = [], id = x => { const n = vClean(x, 44); let i = nodes.findIndex(w => norm(w) === norm(n)); if (i < 0 && nodes.length < 12 && n) i = nodes.push(n) - 1; return i; };
  for (const l of rest) { const c = vCells(l), m = /^(.+?)\s*(?:->|→|=>)\s*(.+)$/.exec(c[0]), v = vNumber(c[1]); if (!m || !(v > 0) || edges.length >= 16) continue; const a = id(m[1]), b = id(m[2]); if (a >= 0 && b >= 0 && a !== b) edges.push({ a, b, v }); }
  if (edges.length < 2) return null;
  const deep = nodes.map(() => 0); for (let k = 0; k <= nodes.length; k++) { let moved = false; edges.forEach(e => { if (deep[e.b] < deep[e.a] + 1) { deep[e.b] = deep[e.a] + 1; moved = true; } }); if (!moved) break; if (k === nodes.length) return null; } // It goes round in a circle, so it isn't a split.
  return Math.max(...deep) <= 3 ? { nodes:nodes.map((label, i) => ({ label, deep:deep[i], value:splitTotal(edges, i) })), edges, unit:vClean(set.unit?.[0], 20) } : null;
} });
visualForm("funnel", { name:"What's left at each stage", group:"relate", for:"numbers that shrink step by step: energy up a food chain, applicants, survivors, evidence", read(lines) { const items = lines.map(vCells).filter(c => c[0] && vYear(c[1]) > 0).slice(0, 8).map(c => ({ label:vClean(c[0], 70), value:vYear(c[1]), shown:vClean(c[1], 30), note:vClean(c.slice(2).join(" · "), 200) })); return items.length >= 3 ? { items } : null; } });
visualForm("analogy", { name:"What stands for what", group:"relate", for:"explaining something strange by something familiar, and saying where the likeness ends", read(lines) {
  const { set, rest } = vSettings(lines, ["heads", "breaks", "limit"]), heads = vCells(set.heads?.[0] || "").slice(0, 2).map(x => vClean(x, 50)), pairs = rest.map(l => { const c = vCells(l), m = /^(.+?)\s*(?:<->|↔|=|~|≈)\s*(.+)$/.exec(c[0]); return m ? { a:vClean(m[1], 80), b:vClean(m[2], 80), note:vClean(c.slice(1).join(" · "), 200) } : c[1] ? { a:vClean(c[0], 80), b:vClean(c[1], 80), note:vClean(c.slice(2).join(" · "), 200) } : null; }).filter(Boolean).slice(0, 8);
  return heads.length === 2 && pairs.length >= 2 ? { heads, pairs, breaks:vClean(set.breaks?.[0] || set.limit?.[0], 300) } : null;
} });
visualForm("grid", { name:"A grid of cases", group:"relate", for:"every combination of two things: crosses, payoffs, right and wrong calls, strengths by row and column", read(lines) {
  const { set, rest } = vSettings(lines, ["rows", "columns"]), t = readTable(rest.map(l => l.includes("|") ? l : l.trim().split(/\s{2,}|\t/).join(" | "))); if (!t || t.head.length > 8) return null;
  const nums = t.rows.map(r => r.slice(1).map(x => vNumber(x.replace(/\*/g, "")))), flat = nums.flat(), all = flat.length > 1 && flat.every(Number.isFinite);
  return { head:t.head, rows:t.rows.slice(0, 10).map((r, i) => ({ label:vClean(r[0], 60), cells:r.slice(1).map((x, k) => ({ text:vClean(x.replace(/^\*+|\*+$/g, ""), 60), mark:/^\*+[^*]/.test(x), n:all ? nums[i][k] : null })) })), lo:all ? Math.min(...flat) : 0, hi:all ? Math.max(...flat) : 0, shaded:all, down:vClean(set.rows?.[0], 40), across:vClean(set.columns?.[0], 40) };
} });
visualForm("balance", { name:"Weighing it up", group:"stand", for:"reasons, evidence or forces on two sides of a question", read(lines) {
  const { set, rest } = vSettings(lines, ["sides", "verdict", "so"]), items = vKeyed(rest, { for:"a", pro:"a", "+":"a", yes:"a", against:"b", con:"b", "-":"b", "−":"b", no:"b" }, 12), heads = vCells(set.sides?.[0] || "").slice(0, 2).map(x => vClean(x, 40));
  return items.some(x => x.side === "a") && items.some(x => x.side === "b") ? { heads:heads.length === 2 ? heads : ["For", "Against"], items, verdict:vClean(set.verdict?.[0] || set.so?.[0], 300) } : null;
} });
visualForm("voices", { name:"Who says what", group:"know", for:"how different people, schools or traditions answer the same question, in their own terms", read(lines) { const items = lines.map(l => { const c = vCells(l), m = c.length > 1 ? null : /^\s*([^:]{2,50}):\s*(.+)$/.exec(l); return m ? { who:vClean(m[1], 50), text:vClean(m[2], 320), note:"" } : c[1] ? { who:vClean(c[0], 50), text:vClean(c[1], 320), note:vClean(c.slice(2).join(" · "), 160) } : null; }).filter(Boolean).slice(0, 7); return items.length >= 2 ? { items } : null; } });
visualForm("outof", { name:"Out of a hundred", group:"much", for:"making a chance, a rate or a share of people easy to picture", read(lines) {
  const { set, rest } = vSettings(lines, ["total", "rest", "each"]), total = Math.round(vYear(set.total?.[0]) || 100), items = rest.map(vCells).filter(c => c[0] && vNumber(c[1]) >= 0).slice(0, 5).map(c => ({ label:vClean(c[0], 80), value:vNumber(c[1]), note:vClean(c.slice(2).join(" · "), 200) })), sum = items.reduce((s, x) => s + x.value, 0);
  if (!items.length || total < 5 || sum > total + 1e-9) return null; if (total - sum > 1e-9) items.push({ label:vClean(set.rest?.[0] || "Everyone else", 80), value:total - sum, note:"", rest:true });
  const dots = total <= 200 ? total : 100, raw = items.map(x => x.value / total * dots), out = raw.map(Math.floor); raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, dots - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => out[i]++);
  return { items:items.map((x, i) => ({ ...x, dots:out[i] })), total, dots };
} });
/* Median and quartiles worked out from the values themselves, so they can't be written wrongly. */
const vQuart = (sorted, q) => { const p = (sorted.length - 1) * q, i = Math.floor(p); return sorted[i] + ((sorted[i + 1] ?? sorted[i]) - sorted[i]) * (p - i); };
visualForm("spread", { name:"How spread out", group:"much", for:"comparing whole groups of values, not just their averages", read(lines) {
  const { set, rest } = vSettings(lines, ["x", "unit"]), rows = rest.map(vCells).filter(c => c[0] && c[1]).slice(0, 6).map(c => { const v = c[1].split(/[,;\s]+/).map(vNumber).filter(Number.isFinite).slice(0, 60).sort((a, b) => a - b); return { label:vClean(c[0], 60), values:v, low:v[0], q1:vQuart(v, .25), mid:vQuart(v, .5), q3:vQuart(v, .75), high:v[v.length - 1] }; }).filter(r => r.values.length >= 4);
  const lo = Math.min(...rows.map(r => r.low)), hi = Math.max(...rows.map(r => r.high)); return rows.length && hi > lo ? { rows, lo, hi, x:vClean(set.x?.[0] || set.unit?.[0], 60) } : null;
} });
/* The general kinds, by the question each group answers. Used to lay out the choices for you and for the writer. */
const VISUAL_GROUPS = { happens:"What happens", made:"What it's made of", relate:"How things relate", stand:"Where things stand", know:"How we know", much:"How much" };
Object.entries({ happens:"flow cycle timeline", made:"tree nested layers share", relate:"network sets", stand:"spectrum quadrant compare", know:"argument worked annotate", much:"bars line scatter graph sketch" }).forEach(([g, list]) => list.split(" ").forEach(f => { visualForms.get(f).group = g; }));
Object.assign(VISUAL_ALIAS, { sequence:"exchange", messages:"exchange", swimlane:"exchange", interaction:"exchange", spans:"ranges", gantt:"ranges", periods:"ranges", eras:"ranges", intervals:"ranges", beforeafter:"change", "before-after":"change", transformation:"change", plotline:"arc", story:"arc", mindmap:"hub", facets:"hub", themes:"hub", wheel:"hub", radial:"hub", pyramid:"pyramid", interlinear:"gloss", morphemes:"gloss", parse:"gloss", equation:"formula", symbols:"formula", sankey:"split", flows:"split", budget:"split", narrowing:"funnel", metaphor:"analogy", mapping:"analogy", heatmap:"grid", grid:"grid", punnett:"grid", confusion:"grid", matrix:"grid", crosstab:"grid", proscons:"balance", "pros-cons":"balance", weigh:"balance", forces:"balance", scales:"balance", dialogue:"voices", views:"voices", positions:"voices", perspectives:"voices", icons:"outof", waffle:"outof", frequency:"outof", chance:"outof", box:"spread", boxplot:"spread", distribution:"spread", states:"flowchart", workflow:"flowchart", algorithm:"flowchart", diagram:"flowchart", boxes:"flowchart", lifecycle:"cycle", ladder:"layers", stairs:"layers", syntax:"tree", fishbone:"tree", causes:"tree", radar:"bars" });

/* ---------- What a diagram can be used for ---------- */
/* The things in a diagram that have an order, so it can be shuffled and rebuilt from memory. */
function visualOrder(v) {
  const list = { flow:v => v.steps.some(s => s.ways.length) ? [] : v.steps.map(s => s.label), cycle:v => v.items.map(x => x.label), timeline:v => v.items.map(x => x.label), layers:v => v.items.map(x => x.label), pyramid:v => v.items.map(x => x.label), funnel:v => v.items.map(x => x.label), arc:v => v.items.map(x => x.label), worked:v => v.rows.map(r => r.line), exchange:v => v.acts.map(a => a.label) }[v?.form]?.(v) || [];
  const seen = new Set(list.map(norm)); return list.length >= 3 && list.length <= 10 && seen.size === list.length && list.every(Boolean) ? list : null;
}
/* Text with any diagram in it put into words, for places that hold only a line or two. */
const fenceToWords = t => String(t ?? "").replace(/```[\w-]+[^\n]*\n[\s\S]*?\n?[ \t]*```/g, m => visualWords(m));
/* A diagram in words, for the back of a review card, searching and Anki. */
function visualWords(fence) {
  const words = { flowchart:v => v.edges.map(e => `${v.nodes[e.a].label} ${{ both:"↔", line:"–" }[e.kind] || "→"} ${v.nodes[e.b].label}${e.label ? ` (${e.label})` : ""}`), sketch:v => v.shapes.map(s => s.label), graph:v => [...v.curves, ...v.outs].map(c => c.label === c.source.slice(0, 60) ? c.source : `${c.label}: ${c.source}`).concat(v.points.map(p => p.label)) };
  return splitBlocks(fence).filter(b => b.type === "fence").map(b => { const v = words[visualName(b.form)] && readVisual(b.form, b.title, b.body); if (v) return [v.title && plainMath(v.title) + ".", ...words[v.form](v).filter(Boolean).map(x => plainMath(x)), v.caption && plainMath(v.caption)].filter(Boolean).join("\n"); return [b.title && plainMath(b.title) + ".", ...b.body.split("\n").filter(l => l.trim() && !/^\s*(?:slider|x|y|scale|unit|size)\s*:/i.test(l)).map(l => plainMath(vCells(l).filter(Boolean).join(": ")))].filter(Boolean).join("\n"); }).join("\n\n");
}
