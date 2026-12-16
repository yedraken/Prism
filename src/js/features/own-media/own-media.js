/* Your text, asked for in the same dialog as ask(). */
function askText(text, yes, placeholder = "") {
  return new Promise(res => {
    const d = $("askDlg"), box = $("askText"); box.textContent = text;
    const inp = document.createElement("input"); inp.type = "text"; inp.placeholder = placeholder; inp.style.marginTop = "10px"; inp.style.width = "100%"; box.append(inp);
    $("askYes").textContent = yes;
    const done = v => { d.close(); res(v); };
    $("askYes").onclick = () => done(inp.value.trim()); $("askNo").onclick = () => done(null); d.oncancel = () => res(null);
    inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); done(inp.value.trim()); } };
    d.showModal(); setTimeout(() => inp.focus(), 50);
  });
}
/* Shrinks a photo so a lecture that carries it stays small: at most 1400 px wide, as JPEG. */
function shrinkImage(dataUrl, max = 1400) {
  return new Promise(ok => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); if (k >= 1 && dataUrl.length < 400000) return ok(dataUrl); const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .82)); }; img.onerror = () => ok(dataUrl); img.src = dataUrl; });
}
/* After a build: what the lecture placed is checked, and anything of yours it left out goes beside the section it matches best. */
function placeOwn(l, items) {
  const own = items.filter(i => i.figure || i.table); if (!own.length) return;
  const secs = l.sections || [], ids = new Set(own.map(i => i.id));
  secs.forEach(x => { if (x.show && !ids.has(x.show)) delete x.show; const it = own.find(i => i.id === x.show); if (!it?.table) delete x.chart; });
  own.filter(i => !secs.some(x => x.show === i.id)).forEach(i => {
    const w = new Set(stemsOf([i.label, i.text.slice(0, 600)])); let best = -1, top = -1;
    secs.forEach((x, k) => { if (x.show) return; const n = stemsOf([x.heading, x.teaching]).filter(s => w.has(s)).length; if (n > top) { top = n; best = k; } });
    if (best >= 0) { secs[best].show = i.id; secs[best].showPlaced = true; }
  });
  l.own = Object.fromEntries(own.map(i => [i.id, i.figure ? { kind:"figure", url:i.figure, caption:i.caption || i.label } : { kind:"table", name:i.title, table:i.table }]));
}
const tablePreview = tb => `<div class="tbl-wrap"><table class="tbl"><thead><tr>${tb.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${tb.rows.slice(0, 8).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>${tb.rows.length > 8 ? `<p class="small muted">${tb.rows.length - 8} more rows</p>` : ""}</div>`;
function ownHtml(l, x) {
  const o = l?.own?.[x.show]; if (!o) return "";
  if (o.kind === "figure") return `<figure class="lec-fig own"><img src="${esc(safeUrl(o.url))}" alt="${esc(o.caption)}" loading="lazy"><figcaption class="small muted"><b>Your figure</b> · ${esc(o.caption)}</figcaption></figure>`;
  const chart = x.chart ? chartSvg(o.table, x.chart) : "";
  return `<figure class="lec-fig own data"><figcaption class="small"><b>Your data</b> · <span class="muted">${esc(o.name)}</span></figcaption>${chart || tablePreview(o.table)}${chart ? `<details class="small"><summary>See the table</summary>${tablePreview(o.table)}</details>` : ""}</figure>`;
}
