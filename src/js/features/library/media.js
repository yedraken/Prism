/* ---------- Saved pictures and videos ----------
   Anything shown beside a lesson or question can be saved, with your own note. Pictures keep a copy on this device for when you're offline,
   and come back in review as "what does this show?". Only the details sync, not the picture files, which keeps syncing quick. */
const MEDIA_KEY = "prism_media", MEDIA_ASK_DAYS = 3;
const savedMedia = () => load(MEDIA_KEY, []);
const mediaKey = x => x.figure ? "fig:" + hashText(x.figure) : x.own ? "own:" + x.own : x.full || x.url;
const savedAs = x => savedMedia().find(m => m.key === mediaKey(x));
/* "pic", "vid" or "fig". A diagram is kept as its text, so it needs no file, works offline and syncs. */
const mediaIs = x => x.figure ? "fig" : !x.type || x.type === "image" ? "pic" : "vid";
let mediaShown = null, mediaFind = "", mediaKind = "";
function changeMedia(id, fn) {
  const all = savedMedia(), m = all.find(x => x.id === id); if (!m) return null;
  fn(m); m.edited = Date.now(); m.rev = (m.rev || 0) + 1; save(MEDIA_KEY, all); syncSoon(); return m;
}
/* The bytes say what kind of picture it is, because the Android app's downloads arrive without a type. */
function imageType(b) {
  const h = [...b.slice(0, 12)], t = String.fromCharCode(...b.slice(0, 300));
  return h[0] === 137 && h[1] === 80 ? "image/png" : h[0] === 255 && h[1] === 216 ? "image/jpeg" : t.startsWith("GIF8") ? "image/gif" : t.startsWith("RIFF") && t.slice(8, 12) === "WEBP" ? "image/webp" : /<svg[\s>]/i.test(t) || /^\s*<\?xml/.test(t) && /svg/i.test(t) ? "image/svg+xml" : "";
}
async function pictureData(url, max = 4e6) {
  const r = await fetchT(wikiThumb(url), 15000); if (!r.ok) throw new Error("The picture didn't load.");
  const b = new Uint8Array(await r.arrayBuffer()), type = imageType(b); if (!type) throw new Error("That isn't a picture PRISM can keep."); if (b.length > max) throw new Error("That picture is too large to keep.");
  return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(new Blob([b], { type })); });
}
/* A picture, from the web if it loads and from this device's copy if not. While you're being asked what it shows, its description is kept back. */
function mediaImg(p, cls = "", blind = false) {
  const id = p.own || p.id || savedAs(p)?.id || "", src = p.own ? "data:," : safeUrl(wikiThumb(p.url));
  return `<img class="${cls}" src="${esc(src)}" data-media="${esc(id)}" alt="${esc(blind ? "The picture you're being asked about" : p.caption || p.title || "")}" loading="lazy"${p.w && p.h ? ` width="${+p.w}" height="${+p.h}"` : ""}>`;
}
async function keptPicture(id) { return id ? (await kv.get("media:" + id))?.url || "" : ""; }

/* ---------- Saving ---------- */
function pictureCard(m) {
  const all = queue(); if (all.some(c => c.mediaId === m.id)) return;
  const base = m.kind === "fig" ? `Rebuild the diagram “${m.title}”.` : m.kind === "pic" ? `What does this picture show, and what does it help explain?` : `What did you take from the video “${m.title}”?`, where = m.topic ? ` (${m.topic})` : ""; let scenario = base + where, n = 1;
  while (all.some(c => recallKey(c.scenario) === recallKey(scenario))) scenario = `${base}${where} · ${++n}`;
  const expertKey = mediaAnswer(m); if (!expertKey) return;
  addCards([{ mediaId:m.id, kind:"card", topic:m.course || m.topic || "Saved pictures", discipline:m.discipline || "", scenario, expertKey, dueAt:Date.now() + MEDIA_ASK_DAYS * DAY, ...(m.kind === "fig" ? { figure:m.figure } : m.kind === "pic" ? { pic:{ id:m.id, own:m.own || "", url:m.url, caption:m.caption, title:m.title, w:m.w, h:m.h } } : {}) }]);
}
const mediaAnswer = m => (m.kind === "fig" ? [visualWords(m.figure), m.mine && `Your note: ${m.mine}`] : m.kind === "pic" ? [m.caption || m.title, m.note, m.mine && `Your note: ${m.mine}`] : [m.mine]).filter(Boolean).join("\n\n");
const dropMediaCard = id => { const all = queue(), c = all.find(x => x.mediaId === id); if (!c) return; remember(idOf(c)); save("prism_spaced_queue", all.filter(x => x !== c)); counts(); };
async function saveMedia(x, from) {
  const had = savedAs(x); if (had) return had;
  const kind = mediaIs(x), isPic = kind === "pic", m = { id:x.own || uid(), key:mediaKey(x), kind, at:Date.now(), edited:Date.now(), rev:1, mine:"", ...from };
  ["url", "full", "title", "caption", "by", "from", "license", "link", "note", "w", "h", "own", "type", "embedUrl", "thumb", "secs", "moments", "figure"].forEach(k => { if (x[k]) m[k] = x[k]; });
  if (!save(MEDIA_KEY, [m, ...savedMedia()])) { toast("Couldn't save it. Your storage may be full.", true); return null; }
  revive(m.id); syncSoon(); if (kind !== "vid") pictureCard(m);
  if (isPic && !m.own) pictureData(m.url).then(url => kv.set("media:" + m.id, { url })).catch(() => {}); // It still shows online without a copy.
  return m;
}
async function removeMedia(id) { const m = savedMedia().find(x => x.id === id); if (!m) return; forget([m]); save(MEDIA_KEY, savedMedia().filter(x => x.id !== id)); dropMediaCard(id); if (!m.own) kv.del("media:" + id); syncSoon(); }
function mediaFrom(id) {
  const [kind, a, b] = String(id).split("|");
  if (kind === "ask") { const q = questions().find(x => x.id === a), s = q?.steps.find(x => x.id === b); return { question:a, step:b, course:"", topic:s?.question || q?.title || "", discipline:q?.discipline || "" }; }
  const { c, u } = findUnit(a, b); return { cid:a, lesson:b, course:c?.title || "", topic:u?.name || "", discipline:c?.discipline || "" };
}
const saveLink = x => savedAs(x) ? `<button class="link" data-act="media-open" data-key="${esc(mediaKey(x))}">Saved. Open</button>` : `<button class="link" data-act="media-save" data-key="${esc(mediaKey(x))}">Save</button>`;

/* ---------- One picture or video, up close ---------- */
function mediaHtml() {
  const { x, saved:m, id } = mediaShown, kind = m ? m.kind : mediaIs(x), isPic = kind === "pic", isFig = kind === "fig", p = m || x, card = m && queue().some(c => c.mediaId === m.id), text = seeContext(id, m);
  return `${isFig ? figureShown(p.figure, { save:false }) : isPic ? `<button class="media-big" data-act="media-zoom" aria-label="Zoom the picture">${mediaImg(p)}</button>` : seeVidHtml({ ...p, type:p.type || "youtube" }, true)}
    ${p.note ? `<p><b>What to look for.</b> ${typeset(p.note)}</p>` : ""}${isPic && p.caption ? `<p class="small">${esc(p.caption)}</p>` : ""}
    ${isFig ? `<p class="small muted">${esc([p.topic, p.course].filter(Boolean).join(" · "))}</p>` : ""}<p class="small muted"${isFig ? " hidden" : ""}>${p.link || p.full ? `<a href="${esc(safeUrl(p.link) || safeUrl(p.full))}" target="_blank" rel="noopener">${esc(seeCredit(p) || "Source")}</a>` : esc(p.own ? "Added by you. The picture itself stays on the device you added it on." : seeCredit(p))}${p.topic ? ` · ${esc(p.topic)}` : ""}</p>
    ${m ? `<label class="field"><span>Your note</span><textarea id="mediaNote" rows="3" maxlength="2000" placeholder="${isPic || isFig ? "What does it make clearer?" : "What did you take from it?"}">${esc(m.mine || "")}</textarea></label>
      <label class="check"><input type="checkbox" id="mediaRemind"${card ? " checked" : ""}><span>${isFig ? "Ask me to rebuild it, in review" : isPic ? "Ask me what this shows, in review" : "Ask me what I took from it, in review. Write a note first"}</span></label>` : ""}
    ${(m?.asks || x?.asks || []).map(a => `<div><p><b>${esc(a.q)}</b></p>${lessonText(a.a)}</div>`).join("")}
    ${text ? `<form id="mediaAsk" class="ask-own"><input id="mediaQ" type="text" maxlength="400" autocomplete="off" aria-label="Your question about this" placeholder="Ask about this"><button class="btn" type="submit">Ask</button></form>` : ""}`;
}
function mediaFoot() {
  const { x, saved:m } = mediaShown, isPic = (m ? m.kind : mediaIs(x)) !== "vid", there = m && (m.cid && findUnit(m.cid, m.lesson).u || m.question && questions().some(q => q.id === m.question));
  return `${m ? "" : `<button class="btn primary" data-act="media-keep">Save to Library</button>`}${isPic ? `<button class="btn" data-act="media-file">Save to device</button>` : ""}${m?.figure && drawFrom(m.figure) ? `<button class="btn" data-act="draw-saved">Change the drawing</button>` : ""}${there && mediaShown.library ? `<button class="btn" data-act="media-go">Open where it's from</button>` : ""}${m ? `<button class="link" data-act="media-remove">Remove from Library</button>` : ""}`;
}
function mediaDraw() { $("mediaTitle").textContent = (mediaShown.saved || mediaShown.x).title || "Picture"; $("mediaBody").innerHTML = mediaHtml(); $("mediaFoot").innerHTML = mediaFoot(); }
function openMedia(x, id, library = false) { mediaShown = { x, id, library, saved:x ? savedAs(x) : null }; if (library) mediaShown.saved = savedMedia().find(m => m.id === id) || null; if (!mediaShown.x && !mediaShown.saved) return; if (library) mediaShown.id = mediaShown.saved.cid ? `lesson|${mediaShown.saved.cid}|${mediaShown.saved.lesson}` : mediaShown.saved.question ? `ask|${mediaShown.saved.question}|${mediaShown.saved.step}` : ""; mediaDraw(); $("mediaDlg").showModal(); }
const seeItem = (id, key) => { const s = seeTarget(id)?.see; return [...(s?.pics || []), ...(s?.vids || [])].find(x => mediaKey(x) === key); };
const seeContext = (id, m) => seeTarget(id || "")?.x || (m?.caption || m?.note ? { title:m.topic || m.title, idea:"", sections:[] } : null);
async function askMedia(question) {
  const shown = mediaShown, p = shown.saved || shown.x, x = seeContext(shown.id, shown.saved);
  const r = await ai(`Answer one question about a picture or video that sits beside something the reader is learning. ${SOURCE_RULE} ${p.figure ? "It is a diagram, and you have the lines it is drawn from." : "You can't see it. You only have its title, caption and description, so say so plainly if the answer depends on a detail they don't give, and tell the reader where to look for it."} Answer in 2 to 5 sentences, and tie it to the idea they're learning. Return JSON {"answer":""}
${JSON.stringify({ title:p.title, ...(p.figure ? { diagram:p.figure } : { caption:p.caption }), whatToLookFor:p.note, learning:{ about:x.title, idea:x.idea, text:x.sections.map(s => s.text).join("\n").slice(0, 3500) }, earlier:(p.asks || []).slice(-2), question })}`, { job:"judge", fresh:true });
  const a = asText(r?.answer); if (!a) throw new AIError("No answer came back. Try again.");
  const add = m => { m.asks = [...(m.asks || []), { q:question, a }].slice(-8); };
  if (shown.saved) shown.saved = changeMedia(shown.saved.id, add) || shown.saved; else add(shown.x);
  if (mediaShown === shown && $("mediaDlg").open) mediaDraw();
}
async function saveToDevice() {
  const p = mediaShown.saved || mediaShown.x, url = p.figure ? await figurePicture(p.figure) : p.own ? await keptPicture(p.own) : await pictureData(p.url).catch(() => keptPicture(p.id)); if (!url) throw new Error("The picture isn't on this device.");
  const type = /^data:([^;]+)/.exec(url)[1], name = `${(p.title || "picture").replace(/[^\p{L}\p{N} ._-]+/gu, "").trim().slice(0, 60) || "picture"}.${{ "image/png":"png", "image/jpeg":"jpg", "image/gif":"gif", "image/webp":"webp", "image/svg+xml":"svg" }[type] || "img"}`;
  if (NATIVE) return NATIVE.saveFile(name, type, url); // The app writes the picture itself, not the text.
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); toast("Picture saved to your downloads");
}

/* ---------- The collection in Library ---------- */
/* The older workspace is reached only from here. It keeps your earlier lectures, and is still the only place that works from your own files. */
function renderOlder() {
  const box = $("olderStudy"); if (!box) return;
  box.innerHTML = `<div class="item spread"><div class="grow"><strong>Draw something</strong><p class="small muted">A flowchart, a graph or a sketch. It's kept here and comes back in review.</p></div><button class="btn" data-act="draw-new">Start drawing</button></div><div class="item spread"><div class="grow"><strong>Your own documents, and earlier lectures</strong><p class="small muted">The older workspace. Use it to study from your own files, or to reopen lectures you made there. New topics start in Learn.</p></div>${jumpTab("workbench", S.lecture ? "Reopen" : "Open")}</div>${papersHtml()}`;
}
function renderMedia() {
  const box = $("mediaLibrary"); if (!box) return; const all = savedMedia(), q = seeWords(mediaFind).map(stem2);
  if (!all.length) { box.innerHTML = ""; return; }
  const show = all.filter(m => (!mediaKind || m.kind === mediaKind) && (!q.length || (w => q.every(t => w.has(t)))(new Set(seeWords([m.title, m.caption, m.note, m.mine, m.course, m.topic, m.figure && visualWords(m.figure)].join(" ")).map(stem2)))));
  const typing = document.activeElement?.id === "mediaQ2" ? $("mediaQ2").selectionStart : -1;
  box.innerHTML = `<div class="view-head"><div><h2>Pictures, videos and diagrams</h2><p class="muted">${all.length} saved from your lessons and questions.</p></div></div>
    <div class="row"><input id="mediaQ2" type="text" aria-label="Search what you saved" placeholder="Search" value="${esc(mediaFind)}"><div class="seg">${[["", "All"], ["pic", "Pictures"], ["vid", "Videos"], ["fig", "Diagrams"]].filter(([k]) => !k || all.some(m => m.kind === k)).map(([k, t]) => `<button data-act="media-kind" data-v="${k}" aria-pressed="${mediaKind === k}">${t}</button>`).join("")}</div></div>
    ${show.length ? `<div class="media-grid">${show.slice(0, 120).map(m => `<button class="media-tile" data-act="media-view" data-id="${esc(m.id)}">${m.kind === "fig" ? `<span class="fig-thumb" aria-hidden="true">${figureShown(m.figure, { bare:true })}</span>` : m.kind === "pic" ? mediaImg(m) : `<span class="see-thumb">${m.thumb ? `<img src="${esc(safeUrl(m.thumb))}" alt="" loading="lazy">` : ""}<span class="play" aria-hidden="true"></span></span>`}<span>${esc(m.title)}</span><span class="small muted">${esc(m.topic || m.course)}</span></button>`).join("")}</div>` : `<p class="muted">Nothing saved matches that.</p>`}`;
  if (typing >= 0) { $("mediaQ2").focus(); $("mediaQ2").setSelectionRange(typing, typing); }
}

/* ---------- Your own, beside a lesson ---------- */
async function addOwnMedia(id, { link = "", file = null, section = 1, note = "" }) {
  const t = seeTarget(id); if (!t) return; let item, pic = true;
  if (file) {
    if (!/^image\//.test(file.type)) throw new Error("Choose a picture file.");
    const raw = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(file); }), own = uid();
    await kv.set("media:" + own, { url:await shrinkImage(raw, 1200) }); item = { own, url:"", full:"", title:file.name.replace(/\.\w+$/, "").slice(0, 120) || "Your picture", caption:"", from:"You", section, note };
  } else {
    const url = safeUrl(link.trim()), yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(url || "")?.[1];
    if (yt) { pic = false; item = { type:"youtube", url:`https://www.youtube.com/watch?v=${yt}`, embedUrl:`https://www.youtube-nocookie.com/embed/${yt}`, thumb:`https://i.ytimg.com/vi/${yt}/mqdefault.jpg`, title:note || "Your video", by:"", from:"YouTube", secs:0, note, mine:true }; }
    else if (/^https:\/\/\S+\.(png|jpe?g|gif|webp|svg)(\?\S*)?$/i.test(url || "")) item = { url, full:url, title:decodeURIComponent(url.split("/").pop().split("?")[0]).replace(/\.\w+$/, "").slice(0, 120), caption:"", from:new URL(url).hostname, link:url, section, note, mine:true };
    else throw new Error("Paste a YouTube link or a link that ends in a picture file, such as .png or .jpg.");
  }
  t.save(s => { const v = s || { at:Date.now(), looks:t.look || [], pics:[], vids:[] }; return { ...v, edited:Date.now(), pics:pic ? [...v.pics, item] : v.pics, vids:pic ? v.vids : [...v.vids, item] }; });
  await saveMedia(item, mediaFrom(id)); seeDraw(id);
}

/* ---------- The parts of a video that matter ---------- */
async function findMoments(id, key) {
  const v = seeItem(id, key) || savedMedia().find(m => m.key === key), x = seeContext(id, savedMedia().find(m => m.key === key)); if (!v || !x) return;
  const lines = await transcriptLines(v); if (!lines.length) throw new Error("PRISM couldn't read this video's captions, so it can't find the best parts.");
  const m = readMoments(await ai(momentsPrompt(x, v, lines), { job:"judge", fresh:true }), lines); if (!m) throw new AIError("The reply came back incomplete. Try again.");
  const put = y => ({ ...y, moments:m }); seeTarget(id)?.save(s => ({ ...s, edited:Date.now(), vids:s.vids.map(y => y.url === v.url ? put(y) : y) }));
  const kept = savedMedia().find(y => y.key === key); if (kept) changeMedia(kept.id, y => { y.moments = m; }); seeDraw(id);
  if (mediaShown && $("mediaDlg").open) { mediaShown.x = seeItem(id, key) || mediaShown.x; mediaShown.saved = savedAs(v) || mediaShown.saved; mediaDraw(); }
}

/* ---------- Buttons ---------- */
const mediaRefresh = () => { const id = mediaShown?.id; if (id) seeDraw(id); if (S.tab === "vault") renderMedia(); };
Object.assign(actions, {
  "media-save":async el => { const id = seeId(el), x = seeItem(id, el.dataset.key); if (!x || !await saveMedia(x, mediaFrom(id))) return; toast(`Saved in Library${!x.type || x.type === "image" ? ". You'll be asked what it shows in a few days" : ""}`); seeDraw(id); if (el.isConnected) el.outerHTML = saveLink(x); },
  "media-open":el => { const id = seeId(el), x = seeItem(id, el.dataset.key); if (x) openMedia(x, id); }, "media-view":el => openMedia(null, el.dataset.id, true),
  "media-keep":async () => { const s = mediaShown; s.saved = await saveMedia({ ...s.x }, mediaFrom(s.id)); if (s.saved && s.x.asks) s.saved = changeMedia(s.saved.id, m => { m.asks = s.x.asks; }); mediaDraw(); mediaRefresh(); },
  "media-remove":async () => { const s = mediaShown; if (!await ask(`Remove “${s.saved.title}” from your Library? Your note goes with it.`, "Remove")) return; await removeMedia(s.saved.id); $("mediaDlg").close(); mediaRefresh(); },
  "media-file":el => busy(el, "Saving…", saveToDevice), "media-zoom":el => el.classList.toggle("zoomed"), "media-kind":el => { mediaKind = el.dataset.v; renderMedia(); },
  "media-go":() => { const m = mediaShown.saved; $("mediaDlg").close(); m.cid ? openLessonAt(m.cid, m.lesson) : openQuestion(m.question, m.step); },
  "media-moments":el => busy(el, "Reading the captions…", () => findMoments(seeId(el) || mediaShown?.id || "", el.dataset.key)),
  "media-add":el => { const id = seeId(el), box = el.closest("form"); return busy(el, "Adding…", async () => { const file = box.querySelector("[type=file]").files[0] || null, link = box.querySelector("[type=url]").value; if (!file && !link.trim()) return box.querySelector("[type=url]").focus(); await addOwnMedia(id, { file, link, section:+box.querySelector("select")?.value || 1, note:box.querySelector("[name=note]").value.trim().slice(0, 300) }); toast("Added, and saved in Library"); }); }
});
document.addEventListener("submit", e => { if (e.target.id === "mediaAsk") { e.preventDefault(); const q = $("mediaQ").value.trim(); if (q) busy(e.target.querySelector("button"), "Thinking…", () => askMedia(q)); } if (e.target.classList?.contains("see-add")) { e.preventDefault(); e.target.querySelector("[data-act=media-add]").click(); } });
document.addEventListener("input", e => {
  if (e.target.id === "mediaQ2") { mediaFind = e.target.value; renderMedia(); }
  if (e.target.id !== "mediaNote" || !mediaShown?.saved) return;
  mediaShown.saved = changeMedia(mediaShown.saved.id, m => { m.mine = e.target.value.trim(); }) || mediaShown.saved;
  const all = queue(), c = all.find(x => x.mediaId === mediaShown.saved.id); if (c) { c.expertKey = mediaAnswer(mediaShown.saved) || c.expertKey; c.rev = (c.rev || 0) + 1; save("prism_spaced_queue", all); }
});
document.addEventListener("change", e => {
  if (e.target.id !== "mediaRemind" || !mediaShown?.saved) return; const el = e.target, m = mediaShown.saved; if (!el.checked) return dropMediaCard(m.id); if (!mediaAnswer(m)) { el.checked = false; toast("Write your note first, so there's something to compare with."); return $("mediaNote").focus(); } pictureCard(m);
});
