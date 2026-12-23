/* ---------- See it: pictures and videos beside what you're reading ----------
   A lesson or answer comes with a list of things worth seeing. The free libraries are searched for each one, the best matches are
   kept by their titles and captions, and one short AI call chooses from those, or chooses none. */
const seeJobs = new Map(), seeFailed = new Map(), articleCache = new Map();
const seeOn = () => S.ai.visuals !== false && isReady(provCfg(S.ai.active));
/* YouTube refuses to play inside a page opened from a file, and the Android app sends you to YouTube, so both get a link. */
const canEmbed = () => !NATIVE && /^https?:$/.test(location.protocol);

/* ---------- Finding ---------- */
async function figuresFor(find) {
  const j = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=4&srsearch=${encodeURIComponent(plainFind(find) || find)}&format=json&origin=*`, 7000)).json();
  const titles = (j.query?.search || []).map(x => x.title).filter(t => !/disambiguation|^List of/i.test(t)).slice(0, 2);
  const all = await Promise.allSettled(titles.map(t => { if (!articleCache.has(t)) articleCache.set(t, articlePage(t).then(p => p ? articleFigures(p.text["*"], p.title) : []).catch(e => { articleCache.delete(t); throw e; })); return articleCache.get(t); }));
  if (titles.length && all.every(r => r.status === "rejected")) throw all[0].reason;
  return all.flatMap(r => r.value || []);
}
const bestFirst = (list, find, topic) => { list.forEach(x => { x.score = seeScore(x, find, topic); }); return list.filter(x => x.score > 0).sort((a, b) => b.score - a.score); };
async function picturesFor(look, topic) {
  const short = plainFind(look.find), missed = [], safe = (name, p) => p.catch(() => { missed.push(name); return []; });
  const [figs, commons] = await Promise.all([
    safe("Wikipedia", figuresFor(look.find).then(f => withFiles(bestFirst(f.map(x => ({ ...x })), look.find, topic).slice(0, 8)))),
    safe("Wikimedia Commons", commonsImages(look.find, 0, look.find).then(async a => a.length >= 5 || !short || norm(short) === norm(look.find) ? a : [...a, ...await commonsImages(short, 0, look.find)]))
  ]);
  let found = bestFirst([...figs, ...commons], look.find, topic);
  if (found.length < 4) found = bestFirst([...found, ...await safe("Openverse", openverseImages(short || look.find, 1, look.find))], look.find, topic);
  return { found:found.slice(0, 6), missed };
}
async function videosFor(look, topic, disc) {
  const key = S.ai.p.youtube?.key, missed = []; let found = [];
  try { found = key ? await youtubeApi(look.find, key, look.find, disc) : await youtubePage(look.find, look.find, disc); } catch { missed.push("YouTube"); }
  found = found.filter(v => v.score > 0 && !(v.secs && (v.secs < 60 || v.secs > 7200))).sort((a, b) => b.score - a.score).slice(0, 7);
  if (!found.length) try { found = bestFirst(await commonsVideos(look.find, look.find), look.find, topic).slice(0, 3); } catch { missed.push("Wikimedia Commons"); }
  return { found, missed };
}
async function gatherSeen(x, looks, skip) {
  const gone = new Set(skip), all = await Promise.all(looks.map(l => l.kind === "video" ? videosFor(l, x.subject, x.discipline) : picturesFor(l, x.subject)));
  const spread = kind => { // Takes turns between searches, so one good search can't crowd out the others.
    const lists = all.filter((_, i) => looks[i].kind === kind).map(r => [...r.found]), out = [], seen = new Set(), names = new Set();
    while (lists.some(l => l.length)) lists.forEach(l => { const it = l.shift(); if (!it) return; const u = it.full || it.url, n = norm(it.title); if (gone.has(u) || seen.has(u) || names.has(n)) return; seen.add(u); names.add(n); out.push(it); });
    return out.slice(0, 14);
  };
  return { pics:spread("image").map((p, i) => ({ ...p, id:`P${i + 1}` })), vids:spread("video").map((v, i) => ({ ...v, id:`V${i + 1}` })), missed:[...new Set(all.flatMap(r => r.missed))] };
}

/* ---------- Choosing ---------- */
const keepPic = (p, note, section) => ({ url:p.url, full:p.full || p.url, title:p.title, caption:p.caption || "", w:p.w || 0, h:p.h || 0, by:p.by || "", from:p.from, license:p.license || "", link:p.link || "", section, note });
const keepVid = (v, note) => ({ type:v.type, url:v.url, embedUrl:v.embedUrl || "", thumb:v.thumb || "", title:v.title, by:v.by || "", from:v.from, link:v.link || "", secs:v.secs || 0, note });
/* x describes what's being read. Returns what to show beside it, which may be nothing. */
async function findSeen(x, { looks = [], tried = [], skip = [], signal, fresh = false } = {}) {
  const opt = { job:"judge", signal, fresh };
  if (!looks.length) looks = readLooks((await ai(lookPrompt(x, tried), opt))?.look);
  if (x.short) looks = [...looks.filter(l => l.kind === "image").slice(0, 2), ...looks.filter(l => l.kind === "video").slice(0, 1)];
  const done = { at:Date.now(), looks, skip, pics:[], vids:[] }; if (!looks.length) return done;
  const { pics, vids, missed } = await gatherSeen(x, looks, skip); if (signal?.aborted) throw aborted();
  if (!pics.length && !vids.length) { if (missed.length) throw new AIError(`${missed.join(" and ")} didn't respond.`); return done; }
  let got = null;
  try { got = readPicks(await ai(pickPrompt(x, looks, pics, vids), opt), pics, vids, x.sections.length); }
  catch (e) {
    if (e.name === "AbortError") throw e;
    // Without the check, only matches that mention every word searched for are shown, and they're marked as unchecked.
    done.unchecked = true; got = { pics:pics.filter(p => p.fit >= .85).slice(0, 1).map(it => ({ it, note:"", section:1 })), vids:vids.filter(v => v.trusted && v.fit >= .85).slice(0, 1).map(it => ({ it, note:"" })) };
    if (!got.pics.length && !got.vids.length) throw e;
  }
  done.pics = got.pics.map(({ it, note, section }) => keepPic(it, note, section)).slice(0, x.short ? 1 : 3); done.vids = got.vids.map(({ it, note }) => keepVid(it, note)).slice(0, x.short ? 1 : 2);
  return done;
}

/* ---------- Lessons and questions, treated alike ---------- */
function seeTarget(id) {
  const [kind, a, b] = id.split("|");
  if (kind === "ask") {
    const q = questions().find(x => x.id === a), s = q?.steps.find(x => x.id === b); if (!s?.answer) return null;
    return { id, see:s.see, look:s.look, x:{ short:true, subject:q.title, discipline:q.discipline, title:s.question, idea:s.key, sections:[{ title:s.question, text:s.answer }] }, save:fn => changeStep(a, b, y => { y.see = fn(y.see); }) };
  }
  const { c, u } = findUnit(a, b); if (!u?.body?.sections?.length) return null;
  const gen = u.body.generation;
  return { id, see:u.body.see, look:u.body.look, x:{ subject:c.title, discipline:c.discipline, title:u.name, idea:u.goal, sections:u.body.sections },
    save:fn => changeLesson(a, b, y => { if (y.body?.generation === gen) y.body.see = fn(y.body.see); }) }; // A rewritten lecture looks for its own.
}
const lessonSee = (c, u) => `lesson|${c.id}|${lessonKey(u)}`, askSee = (q, s) => `ask|${q.id}|${s.id}`;
async function seeRun(id, again = false) {
  if (seeJobs.has(id)) return; const t = seeTarget(id); if (!t) return;
  const ctrl = new AbortController(); seeJobs.set(id, ctrl); seeFailed.delete(id); seeDraw(id);
  const old = t.see, tried = again ? [...(old?.tried || []), ...(old?.looks || t.look || []).map(l => l.find)].slice(-15) : [], skip = again ? [...(old?.skip || []), ...(old?.pics || []).map(p => p.full), ...(old?.vids || []).map(v => v.url)].slice(-60) : [];
  try {
    const see = await findSeen(t.x, { looks:again ? [] : t.look || [], tried, skip, signal:ctrl.signal, fresh:again });
    if (ctrl.signal.aborted) return;
    // A new search that finds nothing leaves what you had.
    t.save(was => again && !see.pics.length && !see.vids.length && (was?.pics.length || was?.vids.length) ? { ...was, looks:see.looks, tried:[...tried, ...see.looks.map(l => l.find)].slice(-15), same:true } : { ...see, tried, pics:[...(was?.pics || []).filter(p => p.own || p.mine), ...see.pics], vids:[...(was?.vids || []).filter(p => p.mine), ...see.vids] });
  } catch (e) { if (e.name !== "AbortError") seeFailed.set(id, e.quiet ? "" : e.message || "The search didn't finish."); }
  finally { seeJobs.delete(id); seeDraw(id); }
}
/* Starts by itself once for something newly written. Older lessons wait to be asked. */
function seeStart(id) {
  const t = seeTarget(id); if (!t || t.see || !t.look || seeJobs.has(id) || seeFailed.has(id) || !seeOn() || navigator.onLine === false) return;
  if (!t.look.length) return; seeRun(id);
}

/* ---------- Showing ---------- */
const seeCredit = p => [p.by, p.from, p.license].filter(Boolean).join(" · ");
function seePicHtml(p) {
  const page = safeUrl(p.link) || safeUrl(p.full);
  return `<figure class="see-pic"><button class="see-open" data-act="media-open" data-key="${esc(mediaKey(p))}" aria-label="Look closer: ${esc(p.title)}">${mediaImg(p)}</button>
    <figcaption>${p.note ? `<p>${typeset(p.note)}</p>` : `<p>${esc(p.caption || p.title)}</p>`}<p class="small muted">${page ? `<a href="${esc(page)}" target="_blank" rel="noopener">${esc(seeCredit(p) || "Source")}</a>` : "Added by you"} · ${saveLink(p)} · <button class="link" data-act="see-drop" data-url="${esc(mediaKey(p))}">${p.own || p.mine ? "Remove" : "Not useful"}</button></p></figcaption></figure>`;
}
/* A link into the video at one moment. Inside PRISM it plays there. */
const momentHtml = (v, m) => canEmbed() ? `<button class="link" data-act="see-play" data-url="${esc(v.url)}" data-at="${m.at}">${fmtLen(m.at) || "0:00"}</button>` : `<a href="${esc(safeUrl(v.url))}&t=${m.at}s" target="_blank" rel="noopener">${fmtLen(m.at) || "0:00"}</a>`;
function seeVidHtml(v, close = false) {
  const face = `<span class="see-thumb">${v.thumb ? `<img src="${esc(safeUrl(v.thumb))}" alt="" loading="lazy">` : ""}<span class="play" aria-hidden="true"></span>${v.secs ? `<span class="len">${fmtLen(v.secs)}</span>` : ""}</span><span class="grow"><strong>${esc(v.title)}</strong><span class="small muted">${esc([v.by, v.from !== "YouTube" ? v.from : canEmbed() ? "" : "opens YouTube"].filter(Boolean).join(" · "))}</span></span>`;
  const inline = v.type === "clip" || canEmbed();
  return `<div class="see-vid">${inline ? `<button class="see-play" data-act="see-play" data-url="${esc(v.url)}">${face}</button>` : `<a class="see-play" href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener">${face}</a>`}
    ${v.note && !close ? `<p>${typeset(v.note)}</p>` : ""}${v.moments?.length ? `<ul class="see-moments">${v.moments.map(m => `<li>${momentHtml(v, m)} ${esc(m.why)}</li>`).join("")}</ul>` : v.moments ? `<p class="small muted">Nothing in it adds to what you've read here.</p>` : ""}<p class="small muted">${v.type === "youtube" && !v.moments ? `<button class="link" data-act="media-moments" data-key="${esc(v.url)}">Find the parts that matter</button>${close ? "" : " · "}` : ""}${close ? "" : `${saveLink(v)} · <button class="link" data-act="see-drop" data-url="${esc(v.url)}">${v.mine ? "Remove" : "Not useful"}</button>`}</p></div>`;
}
const seeSlot = (id, see, n) => `<div class="see-slot" data-see="${esc(id)}" data-n="${n}">${(see?.pics || []).filter(p => p.section === n).map(seePicHtml).join("")}</div>`;
function seeAdd(id, short) {
  const parts = short ? [] : seeTarget(id)?.x.sections || [];
  return `<details class="small"><summary>Add your own</summary><form class="see-add stack"><label class="field"><span>A YouTube link, or a link to a picture</span><input type="url" placeholder="https://"></label><label class="field"><span>Or a picture from this device</span><input type="file" accept="image/*"></label>${parts.length > 1 ? `<label class="field"><span>Beside</span><select>${parts.map((s, i) => `<option value="${i + 1}">${esc(s.title)}</option>`).join("")}</select></label>` : ""}<label class="field"><span>What it shows (optional)</span><input name="note" type="text" maxlength="300"></label><div><button class="btn" type="button" data-act="media-add">Add</button></div></form></details>`;
}
function seePanel(id, see, short = false) {
  const btn = (act, label) => `<button class="btn" data-act="${act}">${label}</button>`, n = (see?.pics.length || 0) + (see?.vids.length || 0), why = seeFailed.get(id);
  const key = S.ai.p.youtube?.key ? "" : `<p class="small muted">Video search is far more reliable with a free YouTube key. <button class="link" data-act="see-key">Add one in Settings</button></p>`;
  let body;
  if (seeJobs.has(id)) body = `<div class="spread"><p class="muted" role="status">Looking for pictures and videos that fit…</p>${btn("see-stop", "Cancel")}</div>`;
  else if (seeFailed.has(id)) body = `<p>${esc(why || "The search didn't finish.")}</p><div>${btn("see-find", "Try again")}</div>`;
  else if (!see) body = `<div>${btn("see-find", "Find pictures and videos")}</div><p class="small muted">Searches free libraries, then uses ${seeTarget(id)?.look?.length ? "one short AI call" : "two short AI calls"} to keep only what fits.</p>`;
  else body = `${see.vids.map(seeVidHtml).join("")}${n ? "" : `<p class="muted">Nothing found was good enough to put here.</p>`}${see.unchecked ? `<p class="small sample-tag">Matched by title only. The AI check didn't finish.</p>` : ""}${see.same ? `<p class="small muted">The last search found nothing better, so these stayed.</p>` : ""}
    <div><button class="link" data-act="see-again">${n ? "Look for different ones" : "Search again another way"}</button></div>${see.vids.length ? "" : key}`;
  if (!seeJobs.has(id)) body += seeAdd(id, short);
  return `<section class="see-panel stack${short ? "" : " item"}" data-see-panel="${esc(id)}" aria-label="Pictures and videos">${short ? "" : `<h3>${see?.vids.length ? "Watch" : "Pictures and videos"}</h3>`}${body}</section>`;
}
/* Fills in only the pictures and this panel, so your place and anything you're typing stay as they are. */
function seeDraw(id) {
  const box = document.querySelector(`[data-see-panel="${CSS.escape(id)}"]`); if (!box) return;
  const t = seeTarget(id); if (!t) return;
  document.querySelectorAll(`.see-slot[data-see="${CSS.escape(id)}"]`).forEach(s => { s.outerHTML = seeSlot(id, t.see, +s.dataset.n); });
  box.outerHTML = seePanel(id, t.see, !!t.x.short);
}
const seeId = el => (el.closest("[data-see-panel]")?.dataset.seePanel) || el.closest("[data-see]")?.dataset.see || "";
Object.assign(actions, {
  "see-find":el => seeRun(seeId(el)), "see-again":el => seeRun(seeId(el), true), "see-stop":el => { const id = seeId(el); seeJobs.get(id)?.abort(); seeFailed.set(id, "Search cancelled."); },
  "see-drop":el => { const id = seeId(el), url = el.dataset.url; seeTarget(id)?.save(s => ({ ...s, edited:Date.now(), pics:s.pics.filter(p => mediaKey(p) !== url), vids:s.vids.filter(v => v.url !== url), skip:[...(s.skip || []), url].slice(-60) })); seeDraw(id); },
  "see-play":el => { const v = seeItem(seeId(el), el.dataset.url) || savedMedia().find(m => m.key === el.dataset.url), face = el.closest(".see-vid").querySelector(".see-play:not(.link), iframe, video") || el, at = +el.dataset.at || 0; if (v) face.outerHTML = v.type === "clip" ? `<video controls autoplay src="${esc(safeUrl(v.url))}"></video>` : `<iframe src="${esc(safeUrl(v.embedUrl))}?autoplay=1${at ? `&start=${at}` : ""}" title="${esc(v.title)}" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`; },
  "see-key":() => { openSettings("sources"); const k = $("ytKey"); k?.closest("details")?.setAttribute("open", ""); setTimeout(() => { k?.scrollIntoView({ block:"center" }); k?.focus(); }, 80); }
});
/* A picture that won't load gets one more try at a width Wikimedia serves. If that fails too, the picture beside a lesson is hidden. */
document.addEventListener("error", e => {
  const img = e.target; if (img?.tagName !== "IMG") return;
  const next = wikiThumb(img.src); if (next !== img.src && !img.dataset.retried) { img.dataset.retried = "1"; img.src = next; return; }
  const fig = img.closest(".see-pic, .media-tile, .media-big, .flash, .item, #dailyPanel"), id = img.dataset.media;
  if (id && !img.dataset.kept) { img.dataset.kept = "1"; keptPicture(id).then(url => { if (url) img.src = url; else if (fig?.classList.contains("see-pic")) fig.hidden = true; else img.replaceWith(Object.assign(document.createElement("span"), { className:"small muted", textContent:"This picture isn't available on this device right now." })); }).catch(() => {}); return; }
  if (fig?.classList.contains("see-pic")) fig.hidden = true;
}, true);
