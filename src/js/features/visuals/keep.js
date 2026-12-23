/* What you can do with a diagram once it's there: put it back in order from memory, keep it, be asked to rebuild it in review, ask about
   it, and save it as a picture. It joins the pictures and videos you save (features/library/media.js), so it syncs and searches like them. */
const figureRead = source => { const b = splitBlocks(source).find(x => x.type === "fence"), v = b && readVisual(b.form, b.title, b.body); if (v) v.fence = source; return { b, v }; };
function figureShown(source, opt) { const { b, v } = figureRead(source); return v ? visualHtml(v, opt) : b ? visualFallback(b) : ""; }

/* ---------- Putting it back in order ---------- */
const orderShuffle = list => { const at = list.map((_, i) => i); do { for (let i = at.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [at[i], at[j]] = [at[j], at[i]]; } } while (at.every((x, i) => x === i)); return at; };
function orderHtml(v) {
  const s = v.build, all = visualOrder(v), over = s.done === all.length;
  return `<div class="vz-made"><ol>${all.slice(0, s.done).map(x => `<li>${typeset(x)}</li>`).join("")}</ol>${over ? `<p class="vz-breaks" role="status">${s.slips ? `All in order, with ${s.slips} ${s.slips === 1 ? "slip" : "slips"}.` : "All in order, first time."}</p>` : `<p class="small muted" role="status">${s.wrong ? "Not that one yet. What comes " : "Tap what comes "}${s.done ? "next" : "first"}.</p><div class="vz-pool">${s.pool.filter(i => i >= s.done).map(i => `<button class="btn" data-act="vz-pick" data-i="${i}">${typeset(all[i])}</button>`).join("")}</div>`}</div>`;
}
function orderStart(box) {
  const v = liveVisuals.get(box.dataset.vz), all = v && visualOrder(v); if (!all) return; v.build = { done:0, slips:0, wrong:false, pool:orderShuffle(all) };
  box.classList.remove("quiz"); box.classList.add("building"); box.querySelector(".vz-body").innerHTML = orderHtml(v);
}
function orderStop(box) { const v = liveVisuals.get(box.dataset.vz); if (!v) return; delete v.build; box.classList.remove("building"); box.querySelector(".vz-body").innerHTML = visualDraw[v.form](v, box.dataset.vz); const b = box.querySelector("[data-act=vz-build]"); if (b) { b.textContent = "Put in order"; b.setAttribute("aria-pressed", "false"); } }

/* ---------- Keeping it ---------- */
const savedFigure = source => savedMedia().find(m => m.key === mediaKey({ figure:source }));
const saveFigureLink = source => `<button class="link" data-act="vz-save">${savedFigure(source) ? "Saved" : "Save"}</button>`;
/* Which lesson or question a diagram is in, found from where it sits on the page. */
function figureFrom(el) {
  for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const s = x.querySelector("[data-see],[data-see-panel]"); if (s) return mediaFrom(s.dataset.see || s.dataset.seePanel); }
  const [c, u] = S.tab === "guided" ? currentUnit() : []; return c && u ? mediaFrom(lessonSee(c, u)) : { course:"", topic:"", discipline:"" };
}
/* A picture or diagram on a review card. Before you answer, the diagram is in pieces or its labels are hidden. */
function cardShows(c, blind) {
  if (c.pic) return mediaImg(c.pic, "recall-pic", blind); if (!c.figure) return "";
  const { b, v } = figureRead(c.figure); if (!v) return b ? visualFallback(b) : ""; if (!blind) return visualHtml(v, { bare:true });
  const order = visualOrder(v), html = visualHtml(v, { bare:true }), id = /data-vz="([^"]+)"/.exec(html)?.[1]; if (!id) return html;
  if (!order) return html.replace('class="vz"', 'class="vz quiz" data-blind'); v.build = { done:0, slips:0, wrong:false, pool:orderShuffle(order) };
  const box = document.createElement("div"); box.innerHTML = html; const fig = box.firstElementChild; fig.classList.add("building"); fig.dataset.blind = ""; fig.querySelector(".vz-body").innerHTML = orderHtml(v); return box.innerHTML;
}
/* The answer has been shown, so the diagram is too. */
function figureReveal(root) { root?.querySelectorAll("[data-blind]").forEach(box => { delete box.dataset.blind; if (box.classList.contains("building")) orderStop(box); box.classList.remove("quiz"); }); }

/* ---------- As a picture ---------- */
/* The page draws itself into a picture: the diagram, its styles and its colours, inside an SVG. */
async function figurePicture(source, width = 460) {
  const box = document.createElement("div"); box.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px`; box.innerHTML = figureShown(source, { bare:true }); document.body.append(box);
  const fig = box.firstElementChild; if (!fig) { box.remove(); throw new Error("This diagram can't be made into a picture."); }
  fig.style.margin = "0"; const h = Math.ceil(fig.getBoundingClientRect().height), css = [], look = getComputedStyle(document.documentElement), vars = new Set();
  for (const sheet of document.styleSheets) { let rules = []; try { rules = sheet.cssRules; } catch {} for (const r of rules) { if (r.type === 5 || r.selectorText && /\.vz|lessonTable|prism-math|^\*|(^|,)\s*(b|ul|ol|table|th|td|small|code)\b/.test(r.selectorText)) css.push(r.cssText); for (const m of r.cssText.matchAll(/var\((--[\w-]+)/g)) vars.add(m[1]); } }
  const root = [...vars].map(k => [k, look.getPropertyValue(k).trim()]).filter(x => x[1]).map(x => x.join(":")).join(";"), xml = new XMLSerializer().serializeToString(fig); box.remove();
  const page = `<div xmlns="http://www.w3.org/1999/xhtml" class="figure-page"><style>${css.join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;")}.figure-page{${root};color:${look.getPropertyValue("--fg")};font-family:${look.getPropertyValue("--font").replace(/"/g, "'")};font-size:16px;line-height:1.5}</style>${xml}</div>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}"><foreignObject width="100%" height="100%">${page}</foreignObject></svg>`, img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode();
  const canvas = document.createElement("canvas"); canvas.width = width * 2; canvas.height = h * 2; const g = canvas.getContext("2d"); g.scale(2, 2); g.drawImage(img, 0, 0); return canvas.toDataURL("image/png");
}

Object.assign(actions, {
  "vz-build":el => { const box = el.closest(".vz"), on = !box.classList.contains("building"); if (!on) return orderStop(box); const q = box.querySelector("[data-act=vz-quiz]"); if (q) { q.textContent = "Hide labels"; q.setAttribute("aria-pressed", "false"); } orderStart(box); el.textContent = "Show the diagram"; el.setAttribute("aria-pressed", "true"); },
  "vz-pick":el => { const box = el.closest(".vz"), v = liveVisuals.get(box.dataset.vz); if (!v?.build) return; if (+el.dataset.i === v.build.done) { v.build.done++; v.build.wrong = false; } else { v.build.slips++; v.build.wrong = true; } box.querySelector(".vz-body").innerHTML = orderHtml(v); box.querySelector(".vz-pool .btn")?.focus({ preventScroll:true }); },
  "vz-save":async el => {
    const v = liveVisuals.get(el.closest(".vz").dataset.vz); if (!v?.fence) return; const had = savedFigure(v.fence); if (had) return openMedia(null, had.id, true);
    const m = await saveMedia({ figure:v.fence, title:plainMath(v.title || visualForms.get(v.form).name), caption:v.caption || "" }, figureFrom(el)); if (!m) return; el.textContent = "Saved"; toast("Saved in Library. In a few days you'll be asked to rebuild it"); if (S.tab === "vault") renderMedia();
  },
  "vz-ask":el => { const q = $("lectureQuery"), v = liveVisuals.get(el.closest(".vz").dataset.vz); if (!q) return; q.closest("details").open = true; if (!q.value.trim()) q.value = `In the diagram “${plainMath(v?.title || "above")}”, `; q.scrollIntoView({ block:"center" }); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
});
