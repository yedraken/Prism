/* The general diagrams. Each is a shape knowledge comes in (a sequence, a loop, a hierarchy, a scale) and not a subject, so a dozen of
   them cover most topics. A form turns its lines of text into plain data here, and features/visuals/ draws it.
   To add another: visualForm("name", { name:"What people see", read:lines => data or null }) here or in features/visuals/special.js,
   and a drawing in visualDraw. A form that only suits some topics adds when:/regex/ and is only offered there. */
const visualForms = new Map();
const visualForm = (form, x) => visualForms.set(form, x);
const VISUAL_ALIAS = { process:"flow", steps:"flow", causal:"flow", chain:"flow", decision:"flow", loop:"cycle", hierarchy:"tree", taxonomy:"tree", classification:"tree", outline:"tree", history:"timeline", stack:"layers", levels:"layers", parts:"nested", containment:"nested", structure:"nested", map:"network", web:"network", concept:"network", system:"network", feedback:"network", scale:"spectrum", axis:"spectrum", composition:"share", pie:"share", proportion:"share", bar:"bars", histogram:"bars", chart:"bars", plot:"graph", function:"graph", curve:"graph", model:"graph", simulation:"graph", venn:"sets", overlap:"sets", reasoning:"argument", debate:"argument", derivation:"worked", proof:"worked", solution:"worked", annotated:"annotate", passage:"annotate", drawing:"sketch", comparison:"compare", table:"compare" };
const visualName = form => { const f = String(form || "").toLowerCase().replace(/_/g, "-"), a = Object.hasOwn(VISUAL_ALIAS, f) ? VISUAL_ALIAS[f] : ""; return visualForms.has(f) ? f : visualForms.has(a) ? a : ""; };

/* ---------- reading the lines ---------- */
const vClean = (x, n = 160) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const vCells = line => keepBars(line.trim()).replace(/^[-*•]\s+/, "").split(/(?<!\\)\|/).map(x => x.trim().replace(/\\\|/g, "|"));
const vNumber = x => { const m = /^[^\d+\-−.]{0,4}([+\-−]?[\d,]*\.?\d+(?:e[+-]?\d+)?)/i.exec(String(x ?? "").trim()); return m ? Number(m[1].replace(/,/g, "").replace("−", "-")) : NaN; };
const vRange = x => { const m = /^(.+?)\s*(?:\bto\b|\.\.+|…|–|→|->)\s*(.+)$/.exec(String(x ?? "").trim()); if (!m) return null; const get = s => { const f = readFormula(s); return f ? f.run({}) : vNumber(s); }, a = get(m[1]), b = get(m[2]); return Number.isFinite(a) && Number.isFinite(b) && b > a ? [a, b] : null; };
/* "key: value" lines whose key is one of these are settings. Everything else is content. */
function vSettings(lines, keys) {
  const set = {}, rest = [];
  for (const l of lines) { const m = /^\s*([A-Za-z][\w ]{0,18}?)\s*:\s*(.+)$/.exec(l), k = m?.[1].toLowerCase(); if (k && keys.includes(k)) (set[k] ||= []).push(m[2].trim()); else rest.push(l); }
  return { set, rest };
}
/* The formula that starts a line, and the cells after it. The bars in |x| are also how cells are divided, so it takes as many cells as it needs to make sense. */
function vFormula(line, names) {
  const c = vCells(line); for (let k = 1; k <= c.length; k++) { const source = c.slice(0, k).join("|"), m = /^(?:([A-Za-zα-ωΑ-Ω][\wα-ωΑ-Ω₀-₉ ]{0,40}?)\s*(?:\(\s*x\s*\))?\s*=(?!=))?\s*(.+)$/.exec(plainMath(source, false)), f = m && readFormula(m[2], names); if (f) return { f, key:m[1] || "", source:vClean(source, 120), rest:c.slice(k) }; } return null;
}
const vItems = (lines, max, min = 2) => { const out = lines.map(vCells).filter(c => c[0]).slice(0, max).map(c => ({ label:vClean(c[0]), note:vClean(c.slice(1).join(" · "), 280) })); return out.length >= min ? out : null; };
/* Indentation is nesting. */
function vTree(lines, max, deepest) {
  const roots = [], open = []; let n = 0;
  for (const l of lines) {
    if (n >= max) break;
    const at = /^\s*/.exec(l.replace(/\t/g, "  "))[0].length, c = vCells(l.replace(/^\s*[├└│─\s]+/, "")); if (!c[0]) continue;
    while (open.length && open[open.length - 1].at >= at) open.pop();
    const node = { label:vClean(c[0]), note:vClean(c.slice(1).join(" · "), 220), kids:[] };
    (open.length && open.length < deepest ? open[open.length - 1].node.kids : open.length ? open[deepest - 1].node.kids : roots).push(node); open.push({ at, node }); n++;
  }
  return n >= 2 ? roots : null;
}

visualForm("flow", { name:"Steps in order", for:"a process, a method, a chain of causes, or a decision", read(lines) {
  const steps = [];
  for (const l of lines.slice(0, 24)) {
    const m = /^\s+(.*?)\s*(?:->|→|=>)\s*(.+)$/.exec(l);
    if (m && steps.length) { const c = vCells(m[2]); steps[steps.length - 1].ways.push({ when:vClean(m[1].replace(/^[-*•]\s+/, ""), 40) || "then", label:vClean(c[0]), note:vClean(c[1] || "", 160) }); continue; }
    // "A -> B -> C" on one line is a sequence too.
    const chain = /^\S/.test(l) && !l.includes("|") ? l.split(/\s*(?:->|→|=>)\s*/).filter(Boolean) : [l];
    chain.forEach(x => { const c = vCells(x); if (c[0]) steps.push({ label:vClean(c[0]), note:vClean(c.slice(1).join(" · "), 220), ways:[] }); });
  }
  return steps.length >= 2 || steps[0]?.ways.length >= 2 ? { steps:steps.slice(0, 10).map(s => ({ ...s, ways:s.ways.slice(0, 4) })) } : null;
} });
visualForm("cycle", { name:"A loop", for:"something that comes back round to its start", read:lines => { const items = vItems(lines.flatMap(l => l.includes("|") ? [l] : l.split(/\s*(?:->|→)\s*/)), 8, 3); if (!items) return null; if (norm(items[0].label) === norm(items[items.length - 1].label)) items.pop(); return items.length >= 3 ? { items } : null; } });
visualForm("tree", { name:"A family tree of ideas", for:"kinds and sub-kinds, or a whole broken into branches", read:lines => { const roots = vTree(lines, 24, 5); return roots?.some(r => r.kids.length) ? { roots } : null; } });
visualForm("nested", { name:"Boxes inside boxes", for:"what contains what", read:lines => { const roots = vTree(lines, 18, 4); return roots?.some(r => r.kids.length) ? { roots } : null; } });
visualForm("timeline", { name:"A timeline", for:"when things happened", read:lines => {
  const items = lines.map(vCells).filter(c => c[0] && c[1]).slice(0, 12).map(c => { const y = /(\d[\d,]*)\s*(BCE?|bn|billion|million|mya|kya)?/i.exec(c[0]), n = y ? Number(y[1].replace(/,/g, "")) : NaN; return { when:vClean(c[0], 40), label:vClean(c[1]), note:vClean(c.slice(2).join(" · "), 240), at:/^b/i.test(y?.[2] || "") && !/^b(n|illion)/i.test(y[2]) ? -n : n }; });
  return items.length >= 2 ? { items } : null;
} });
visualForm("layers", { name:"Layers", for:"things stacked or ranked, top to bottom or outside to inside", read:lines => { const items = vItems(lines, 9); return items && { items }; } });
visualForm("network", { name:"What affects what", for:"causes that feed each other, or how several people, things or ideas are connected", read(lines) {
  const nodes = [], edges = [], id = x => { const label = vClean(x.replace(/^\[|\]$/g, ""), 44); let i = nodes.findIndex(n => norm(n) === norm(label)); if (i < 0 && nodes.length < 9) i = nodes.push(label) - 1; return i; };
  for (const l of lines) {
    const c = vCells(l), parts = c[0].split(/\s*(<->|↔|-+>|→|=>)\s*/); if (parts.length < 3) continue;
    for (let i = 0; i + 2 < parts.length && edges.length < 14; i += 2) {
      const a = id(parts[i]), b = id(parts[i + 2]); if (a < 0 || b < 0 || a === b) continue;
      const how = c.slice(1).join(" · "), s = /^\s*([+−–-])\s*/.exec(how) || /\s*\(?([+−–-])\)?\s*$/.exec(how);
      edges.push({ a, b, both:/<->|↔/.test(parts[i + 1]), sign:s ? (s[1] === "+" ? "+" : "−") : "", how:vClean(how.replace(/^\s*[+−–-]\s*/, "").replace(/\s*\(?[+−–-]\)?\s*$/, ""), 120) });
    }
  }
  return edges.length >= 2 ? { nodes, edges } : null;
} });
visualForm("spectrum", { name:"Along a scale", for:"where things sit between two ends", read(lines) {
  const { set, rest } = vSettings(lines, ["from", "to", "scale", "unit"]), log = /log/i.test(set.scale?.[0] || "");
  const items = rest.map(vCells).filter(c => c.length > 1 && Number.isFinite(vNumber(c[0])) && c[1]).slice(0, 9).map(c => ({ at:vNumber(c[0]), shown:vClean(c[0], 24), label:vClean(c[1]), note:vClean(c.slice(2).join(" · "), 220) }));
  if (items.length < 2) return null;
  const end = (x, i) => { const c = vCells(x || ""), n = vNumber(c[0]); return c.length > 1 ? { n, label:vClean(c[1], 60) } : Number.isFinite(n) && /^[\s\d.,e+\-−]+$/i.test(c[0]) ? { n, label:"" } : { n:NaN, label:vClean(c[0], 60) }; };
  const a = end(set.from?.[0]), b = end(set.to?.[0]), all = items.map(x => x.at), real = Number.isFinite(a.n) || Number.isFinite(b.n) || log || all.some(x => x < 0 || x > 100);
  let lo = Number.isFinite(a.n) ? a.n : real ? Math.min(...all) : 0, hi = Number.isFinite(b.n) ? b.n : real ? Math.max(...all) : 100;
  lo = Math.min(lo, ...all); hi = Math.max(hi, ...all);
  if (!(hi > lo) || log && lo <= 0) return null;
  const f = x => log ? Math.log10(x) : x;
  return { left:a.label, right:b.label, unit:vClean(set.unit?.[0], 24), real, log, lo, hi, items:items.map(x => ({ ...x, pos:(f(x.at) - f(lo)) / (f(hi) - f(lo)) * 100 })).sort((x, y) => x.pos - y.pos) };
} });
visualForm("quadrant", { name:"Two scales at once", for:"sorting things by two qualities", read(lines) {
  const corners = ["top left", "top right", "bottom left", "bottom right"], { set, rest } = vSettings(lines, ["x", "y", ...corners]);
  const ends = x => { const p = String(x || "").split(/\s*(?:->|→|\bto\b|–)\s*/); return p.length > 1 ? [vClean(p[0], 40), vClean(p[1], 40)] : ["", vClean(p[0], 40)]; };
  const cells = corners.map(k => { const c = vCells(set[k]?.[0] || ""); return { label:vClean(c[0]), note:vClean(c[1], 160) }; });
  const items = rest.map(l => { const c = vCells(l), m = /^\s*([\d.]+)\s*%?\s*[,;]\s*([\d.]+)/.exec(c[0]); return m && c[1] ? { x:Math.min(96, Math.max(4, +m[1])), y:Math.min(96, Math.max(4, +m[2])), label:vClean(c[1]), note:vClean(c.slice(2).join(" · "), 200) } : null; }).filter(Boolean).slice(0, 9);
  return set.x && set.y && (items.length >= 2 || cells.filter(c => c.label).length >= 3) ? { x:ends(set.x[0]), y:ends(set.y[0]), cells, items } : null;
} });
const vSeries = (lines, keys) => {
  const { set, rest } = vSettings(lines, [...keys, "series"]);
  const names = set.series ? set.series[0].split(/\s*[|,;]\s*/).map(x => vClean(x, 30)).slice(0, 4) : [];
  const rows = rest.map(vCells).filter(c => c[0] && Number.isFinite(vNumber(c[1]))).slice(0, 40).map(c => ({ label:vClean(c[0], 60), shown:c.slice(1, 5).map(x => vClean(x, 24)), values:c.slice(1, 5).map(vNumber) }));
  const n = rows.length ? Math.min(4, Math.max(1, ...rows.map(r => r.values.findIndex(v => !Number.isFinite(v))).map((k, i) => k < 0 ? rows[i].values.length : k))) : 0;
  return { set, names, rows:rows.map(r => ({ ...r, shown:r.shown.slice(0, n), values:r.values.slice(0, n) })), n };
};
visualForm("share", { name:"Parts of a whole", for:"what something is made of, in proportion", read(lines) { const { rows } = vSeries(lines, []), items = rows.filter(r => r.values[0] > 0).slice(0, 8).map((r, i) => ({ label:r.label, value:r.values[0], shown:r.shown[0], note:"" })); const total = items.reduce((a, x) => a + x.value, 0); return items.length >= 2 ? { items:items.map(x => ({ ...x, part:x.value / total * 100 })), total } : null; } });
visualForm("bars", { name:"Bar chart", for:"comparing amounts", read(lines) { const { set, names, rows, n } = vSeries(lines, ["x", "y", "unit"]); return rows.length >= 2 && rows.every(r => r.values.every(Number.isFinite)) ? { names:n > 1 ? names : [], rows:rows.slice(0, 14), axis:vClean(set.y?.[0] || set.x?.[0] || set.unit?.[0], 60) } : null; } });
visualForm("line", { name:"Line chart", for:"change over time", read(lines) { const { set, names, rows, n } = vSeries(lines, ["x", "y"]); return rows.length >= 3 ? { names:n > 1 ? names : [], rows, x:vClean(set.x?.[0], 60), y:vClean(set.y?.[0], 60) } : null; } });
visualForm("scatter", { name:"Scatter plot", for:"whether two amounts go together", read(lines) { const { set, rest } = vSettings(lines, ["x", "y"]); const points = rest.map(vCells).map(c => ({ x:vNumber(c[0]), y:vNumber(c[1]), label:vClean(c[2], 30) })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)).slice(0, 80); return points.length >= 3 ? { points, x:vClean(set.x?.[0], 60), y:vClean(set.y?.[0], 60) } : null; } });
visualForm("graph", { name:"A model you can move", for:"a formula or a law, drawn as a curve or worked out as numbers, with sliders for what can change", read(lines) {
  const { set, rest } = vSettings(lines, ["slider", "out", "curve", "x", "y", "point", "area", "input", "output"]), sliders = [], outs = [], curves = [], points = [], known = ["x"];
  for (const l of [...(set.slider || []), ...(set.input || [])]) {
    const c = vCells(l), m = /^([A-Za-zα-ωΑ-Ω][\wα-ωΑ-Ω₀-₉]{0,11})\s*=\s*(.+)$/.exec(plainMath(c[0], false)), r = c.slice(1).map(vRange).find(Boolean); if (!m || !r || sliders.length >= 4 || m[1] === "x") continue;
    const start = readFormula(m[2])?.run({}); if (!Number.isFinite(start)) continue;
    const span = r[1] - r[0], step = 10 ** Math.floor(Math.log10(span / 40)) * ([1, 2, 5, 10].find(k => k * 10 ** Math.floor(Math.log10(span / 40)) >= span / 100) || 1);
    const whole = Number.isInteger(r[0]) && Number.isInteger(r[1]) && Number.isInteger(start) && span >= 10;
    sliders.push({ key:m[1], start:Math.min(r[1], Math.max(r[0], start)), lo:r[0], hi:r[1], step:whole ? Math.max(1, Math.round(step)) : +step.toPrecision(1), label:vClean(c.slice(1).find(x => !vRange(x)) || m[1], 70) }); known.push(m[1]);
  }
  for (const l of [...(set.out || []), ...(set.output || [])]) { const r = vFormula(l, known.filter(k => k !== "x")); if (!r?.key || outs.length >= 5) continue; outs.push({ key:r.key, f:r.f, source:r.source, label:vClean(r.rest[0] || r.key, 70), unit:vClean(r.rest[1], 24) }); known.push(r.key); }
  for (const l of [...(set.curve || []), ...rest]) { const r = curves.length < 4 && vFormula(l, known); if (r && r.key !== "x") curves.push({ f:r.f, source:r.source, label:vClean(r.rest[0] || r.source, 60) }); }
  const axis = k => { const c = vCells(set[k]?.[0] || ""), r = vRange(c[0]); return { range:r, label:vClean(r ? c[1] : c[0], 60) }; }, x = axis("x"), y = axis("y");
  if (curves.length && !x.range) x.range = [-5, 5];
  for (const l of set.point || []) { const c = vCells(l), i = c[0].replace(/^\(|\)$/g, ""), cut = i.lastIndexOf(","), a = readFormula(i.slice(0, cut), known), b = readFormula(i.slice(cut + 1), known); if (cut > 0 && a && b && points.length < 6) points.push({ a, b, label:vClean(c[1], 40) }); }
  const area = vRange(set.area?.[0]);
  return curves.length || outs.length && sliders.length ? { sliders, outs, curves, points, area, x, y } : null;
} });
visualForm("sets", { name:"What overlaps", for:"what two or three groups share and what they don't", read(lines) {
  const sets = [], rows = lines.map(vCells).filter(c => c[0]).map(c => ({ names:c[0].split(/\s*(?:\+|&|∩)\s*/).map(x => vClean(x, 40)), has:vClean(c.slice(1).join(", "), 200) }));
  rows.forEach(r => r.names.forEach(n => { if (!/^(all|both|everything|all three)$/i.test(n) && sets.length < 3 && !sets.some(s => norm(s) === norm(n))) sets.push(n); }));
  if (sets.length < 2) return null;
  const parts = rows.map(r => ({ in:/^(all|both|everything|all three)$/i.test(r.names[0]) ? sets.map((_, i) => i) : r.names.map(n => sets.findIndex(s => norm(s) === norm(n))).filter(i => i >= 0).sort(), has:r.has })).filter(p => p.in.length && p.has);
  return parts.length >= 2 ? { sets, parts } : null;
} });
visualForm("argument", { name:"An argument, laid out", for:"a claim, its reasons, an objection and a reply", read(lines) {
  const kinds = { claim:"claim", conclusion:"claim", so:"claim", therefore:"claim", reason:"reason", because:"reason", premise:"reason", evidence:"reason", assumes:"assumes", assumption:"assumes", but:"but", objection:"but", counter:"but", reply:"reply", response:"reply" };
  const said = { claim:"Claim", conclusion:"Conclusion", so:"So", therefore:"So", reason:"Because", because:"Because", premise:"Premise", evidence:"Evidence", assumes:"Assumes", assumption:"Assumes", but:"But", objection:"Objection", counter:"Objection", reply:"Reply", response:"Reply" };
  const items = lines.map(l => { const m = /^\s*([A-Za-z]+)(?:\s*\d+)?\s*:\s*(.+)$/.exec(l), k = m?.[1].toLowerCase(); return kinds[k] ? { kind:kinds[k], says:said[k], text:vClean(m[2], 300) } : null; }).filter(Boolean).slice(0, 10);
  return items.length >= 2 ? { items } : null;
} });
visualForm("worked", { name:"Line by line", for:"a calculation, a proof, a derivation or any careful method, with the reason for each line", read:lines => { const rows = lines.map(vCells).filter(c => c[0]).slice(0, 14).map(c => ({ line:vClean(c[0], 200), why:vClean(c.slice(1).join(" · "), 220) })); return rows.length >= 2 ? { rows } : null; } });
visualForm("annotate", { name:"A passage with notes", for:"reading a quotation, a sentence, a formula or some code closely", read(lines) {
  const cut = lines.findIndex((l, i) => i && l.includes("|") && !/\[/.test(l)); if (cut < 1) return null;
  const notes = lines.slice(cut).map(vCells).filter(c => c[0] && c[1]).slice(0, 8).map(c => ({ key:c[0].replace(/^\[|\]$/g, ""), note:vClean(c.slice(1).join(" · "), 260) }));
  const source = lines.slice(0, cut).join("\n").trim().slice(0, 900), parts = []; let at = 0;
  source.replace(/\[([^\][]+)\]/g, (all, x, i) => { const n = notes.findIndex((k, j) => norm(k.key) === norm(x) || k.key.trim() === x.trim()); if (n < 0) return all; parts.push({ text:source.slice(at, i) }, { text:x, n:n + 1 }); at = i + all.length; return all; });
  parts.push({ text:source.slice(at) });
  return parts.some(p => p.n) ? { parts:parts.filter(p => p.text), notes } : null;
} });
visualForm("sketch", { name:"A simple drawing", for:"where position is the point: shapes in geometry, forces, light paths, layouts", read(lines) {
  const need = { circle:3, dot:2, rect:4, line:4, arrow:4, arc:5, text:2, poly:6, pen:4 }, out = []; let w = 100, h = 70;
  for (const l of lines) {
    const c = vCells(l), size = /^size\s*:?\s*([\d.]+)\s*[x×,\s]\s*([\d.]+)/i.exec(c[0]); if (size) { w = Math.min(200, Math.max(40, +size[1])); h = Math.min(200, Math.max(20, +size[2])); continue; }
    const words = c[0].toLowerCase().split(/[\s,]+/), shape = words.shift(), nums = []; if (!Object.hasOwn(need, shape) || out.length >= 60) continue; const most = shape === "pen" ? 240 : 24;
    while (words.length && /^-?[\d.]+$/.test(words[0]) && nums.length < most) nums.push(+words.shift());
    if (nums.length < need[shape] || nums.some(n => Math.abs(n) > 400)) continue;
    out.push({ shape, n:nums, color:words.find(x => ["blue", "green", "red", "amber", "grey", "gray"].includes(x)) || "", dash:words.some(x => /^dash|dotted/.test(x)), fill:words.some(x => /^fill/.test(x)), label:vClean(c[1] || (shape === "text" ? words.join(" ") : ""), 44) });
  }
  return out.length >= 2 || out.some(s => s.shape === "pen" || s.label) ? { w, h, shapes:out } : null;
} });
visualForm("compare", { name:"A comparison", for:"the same questions asked of two or more things", read(lines) { const t = readTable(lines); return t && { ...t }; } });

/* The text of a diagram, as it is written in a lesson. */
const visualFence = (form, title, body) => "```" + form + ": " + String(title || "").replace(/\n/g, " ").trim() + "\n" + String(body || "").replace(/```/g, "").replace(/^\n+|\s+$/g, "") + "\n```";
/* One diagram from its text, or null when there isn't enough to draw. */
function readVisual(form, title, body) {
  const key = visualName(form); if (!key) return null;
  // Several settings on one line are taken apart, as models sometimes run them together.
  const lines = String(body ?? "").replace(/\t/g, "  ").replace(/\s*⏎\s?/g, "\n").replace(/(\S) {2,}(?=(?:slider|curve|out|point|area|x|y|from|to|scale|unit|series|claim|because|assumes|but|reply|caption)\s*:)/g, "$1\n").split("\n").filter(l => l.trim() && !/^\s*(?:#|\/\/)/.test(l)), cap = lines.findIndex(l => /^\s*(?:caption|notice)\s*:/i.test(l));
  const caption = cap >= 0 ? vClean(lines.splice(cap, 1)[0].replace(/^\s*\w+\s*:\s*/, ""), 300) : "";
  const named = lines.findIndex(l => /^\s*title\s*:/i.test(l)); if (named >= 0) { const t = lines.splice(named, 1)[0].replace(/^\s*title\s*:\s*/i, ""); title ||= t; }
  let data = null; try { data = visualForms.get(key).read(lines, title); } catch {}
  return data ? { form:key, title:vClean(title, 110), caption, ...data } : null;
}
