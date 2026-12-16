/* ---------- 2.2: your own figures and data, inside the lecture ----------
   Before this, an uploaded image went to the gallery and only its pin labels reached the lecture, and there was no way to add a
   table at all. Now each of your images, with the caption you give it, and each table you add, is a numbered source like any other.
   The lecture call is told which sources are yours and places each in the section it fits ("show"), and a table can be drawn as a
   chart ("chart"). Anything the lecture didn't place is put beside the section it matches best, so nothing you added is ignored.
   Charts are drawn on your device from your numbers, never by the AI. */
const DATA_MAX_ROWS = 500, DATA_MAX_COLS = 20;
/* A CSV or TSV file as { cols, rows }. Handles quoted fields, commas inside quotes and doubled quotes. */
function parseTable(text) {
  const t = String(text).replace(/^﻿/, ""), first = t.split(/\r?\n/)[0] || "", sep = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; continue; }
    if (ch === '"' && !cell) q = true; else if (ch === sep) { row.push(cell); cell = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(cell); cell = ""; if (row.some(x => x.trim())) rows.push(row); row = []; } else cell += ch;
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  if (rows.length < 2) throw new Error("The file needs a header row and at least one row of data.");
  const cols = rows[0].map((c, i) => c.trim() || `Column ${i + 1}`).slice(0, DATA_MAX_COLS);
  return { cols, rows:rows.slice(1, DATA_MAX_ROWS + 1).map(r => cols.map((_, i) => String(r[i] ?? "").trim())) };
}
const numOf = v => { const s = String(v).replace(/[,\s£$€%]/g, ""); return s !== "" && isFinite(+s) ? +s : NaN; };
const isNumCol = (tb, j) => { const v = tb.rows.map(r => r[j]).filter(x => x !== ""); return v.length > 0 && v.filter(x => !isNaN(numOf(x))).length / v.length >= .9; };
/* What the lecture call reads about a table: its shape, each column, and the first rows. */
function tableSummary(tb, name) {
  const fmt = n => Math.abs(n) >= 1000 || Number.isInteger(n) ? String(Math.round(n * 100) / 100) : n.toPrecision(3);
  const cols = tb.cols.map((c, j) => { if (!isNumCol(tb, j)) { const u = [...new Set(tb.rows.map(r => r[j]).filter(Boolean))]; return `${c}: text, ${u.length} distinct value${u.length === 1 ? "" : "s"}${u.length <= 8 ? ` (${u.join(", ")})` : ""}`; }
    const v = tb.rows.map(r => numOf(r[j])).filter(x => !isNaN(x)), mean = v.reduce((a, b) => a + b, 0) / v.length; return `${c}: numbers from ${fmt(Math.min(...v))} to ${fmt(Math.max(...v))}, mean ${fmt(mean)}`; });
  return `A table the student added, "${name}": ${tb.rows.length} rows and ${tb.cols.length} columns.\nColumns:\n${cols.map(x => "- " + x).join("\n")}\nFirst rows:\n${[tb.cols, ...tb.rows.slice(0, 15)].map(r => r.join(", ")).join("\n")}${tb.rows.length > 15 ? `\n(${tb.rows.length - 15} more rows not shown.)` : ""}`;
}
/* ---------- Charts, drawn from your numbers ---------- */
function chartSvg(tb, spec) {
  const xi = tb.cols.indexOf(spec?.x), ys = (Array.isArray(spec?.y) ? spec.y : [spec?.y]).map(c => tb.cols.indexOf(c)).filter(j => j >= 0 && isNumCol(tb, j)).slice(0, 3);
  if (xi < 0 || !ys.length) return "";
  const kind = ["line", "bar", "scatter"].includes(spec.kind) ? spec.kind : "line", numX = isNumCol(tb, xi) && kind !== "bar";
  let rows = tb.rows.filter(r => ys.some(j => !isNaN(numOf(r[j])))); if (numX) rows = rows.filter(r => !isNaN(numOf(r[xi]))).sort((a, b) => numOf(a[xi]) - numOf(b[xi]));
  if (kind === "bar") rows = rows.slice(0, 24);
  if (rows.length < 2) return "";
  const W = 560, H = 300, L = 56, R = 16, T = 16, B = 48, xs = rows.map(r => numX ? numOf(r[xi]) : r[xi]), allY = rows.flatMap(r => ys.map(j => numOf(r[j]))).filter(v => !isNaN(v));
  let lo = Math.min(0, ...allY), hi = Math.max(...allY); if (hi === lo) hi = lo + 1;
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw); // Round steps, so the axis reads 0, 50, 100, 150.
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const xlo = numX ? Math.min(...xs) : 0, xhi = numX ? Math.max(...xs) : rows.length - 1 || 1;
  const X = (v, i) => numX ? L + (v - xlo) / ((xhi - xlo) || 1) * (W - L - R) : L + (i + .5) / rows.length * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const ticks = Array.from({ length:Math.round((hi - lo) / step) + 1 }, (_, i) => lo + step * i), fmt = v => Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : +v.toPrecision(3);
  const cls = ["c1", "c2", "c3"], bw = (W - L - R) / rows.length / (ys.length + .6);
  const marks = ys.map((j, s) => kind === "bar" ? rows.map((r, i) => { const v = numOf(r[j]); return isNaN(v) ? "" : `<rect class="${cls[s]}" x="${X(0, i) - bw * ys.length / 2 + s * bw}" y="${Math.min(Y(v), Y(0))}" width="${bw * .9}" height="${Math.abs(Y(v) - Y(0))}"><title>${esc(r[xi])}: ${esc(r[j])}</title></rect>`; }).join("")
    : kind === "scatter" ? rows.map((r, i) => { const v = numOf(r[j]); return isNaN(v) ? "" : `<circle class="${cls[s]}" cx="${X(xs[i], i)}" cy="${Y(v)}" r="3.5"><title>${esc(r[xi])}, ${esc(r[j])}</title></circle>`; }).join("")
    : `<path class="${cls[s]} ln" d="${rows.map((r, i) => [r, i]).filter(([r]) => !isNaN(numOf(r[j]))).map(([r, i], n) => `${n ? "L" : "M"}${X(xs[i], i)},${Y(numOf(r[j]))}`).join("")}"/>`).join("");
  const xlab = numX ? Array.from({ length:5 }, (_, i) => xlo + (xhi - xlo) * i / 4).map(v => `<text x="${X(v)}" y="${H - B + 16}">${fmt(v)}</text>`).join("") : rows.map((r, i) => rows.length <= 12 || i % Math.ceil(rows.length / 12) === 0 ? `<text x="${X(0, i)}" y="${H - B + 16}">${esc(String(r[xi]).slice(0, 10))}</text>` : "").join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(`${ys.map(j => tb.cols[j]).join(", ")} by ${tb.cols[xi]}`)}">
    ${ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="yl" x="${L - 6}" y="${Y(v) + 4}">${fmt(v)}</text>`).join("")}
    <line class="axis" x1="${L}" x2="${W - R}" y1="${Y(Math.max(lo, 0))}" y2="${Y(Math.max(lo, 0))}"/>${marks}<g class="xl">${xlab}</g><text class="an" x="${(L + W - R) / 2}" y="${H - 8}">${esc(tb.cols[xi])}</text></svg>
    ${ys.length > 1 ? `<div class="dg-legend small muted">${ys.map((j, s) => `<span><i class="sw ${cls[s]}"></i>${esc(tb.cols[j])}</span>`).join("")}</div>` : `<p class="small muted" style="margin:0">${esc(tb.cols[ys[0]])}</p>`}`;
}
