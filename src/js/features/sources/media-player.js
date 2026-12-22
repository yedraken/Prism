function playVideo(v) {
  const b = $("video"); b.hidden = false; S.playing = v;
  if (v.type === "clip") { b.innerHTML = `<div class="spread small"><span>${esc(v.title)}</span><button class="link" data-act="close-video">Close video</button></div><video controls src="${esc(safeUrl(v.url))}"></video>`; return; }
  const paste = `<details><summary>Add a transcript yourself</summary><p class="small muted">On YouTube, open the description, tap Show transcript, then copy it here.</p><textarea id="trIn" rows="4" aria-label="Transcript"></textarea><button class="btn" data-act="tr-add">Add to sources</button></details>`;
  if (!canEmbed()) { b.innerHTML = `<a class="btn" href="${esc(v.url)}" target="_blank" rel="noopener">Watch on YouTube</a>${paste}`; return; }
  b.innerHTML = `<div class="spread small"><a href="${esc(v.url)}" target="_blank" rel="noopener">Open on YouTube</a><button class="link" data-act="close-video">Close video</button></div><iframe src="${esc(v.embedUrl)}" title="${esc(v.title)}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>${paste}`;
}
async function addMedia(url) {
  if (!safeUrl(url)) return toast("That link doesn't look right. Use a full https:// address.", true);
  const m = url.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/(?:embed|shorts)\/)([\w-]{11})/);
  if (!m) { S.visuals.unshift({ type:"image", url, title:"Added image", pins:[], mine:true, sel:true }); return renderGallery(); }
  const id = m[1], v = { type:"youtube", url, embedUrl:`https://www.youtube-nocookie.com/embed/${id}`, title:`YouTube ${id}`, pins:[], mine:true, sel:true };
  S.visuals.unshift(v); playVideo(v); renderGallery(); videoContext(v);
}
/* Adds what's known about a chosen video as a source. Takes no AI call. */
async function videoContext(v) {
  if (v.ctx) return; v.ctx = true;
  if (!v.by) try { const n = await (await fetchT("https://noembed.com/embed?url=" + encodeURIComponent(v.url), 4000)).json(); if (n.title) { v.title = n.title; v.by = n.author_name || ""; renderGallery(); } } catch {}
  const addCard = text => { S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"YOUTUBE PAGE TEXT", title:v.title, text:text.slice(0, 4000) }); renderCards(); };
  const tr = await fetchTranscript(v);
  if (tr.length > 200) { S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"VIDEO TRANSCRIPT", title:v.title, text:tr.slice(0, MAX_NOTE) }); renderCards(); log("Added the video's transcript as a source"); return; }
  if (!S.ai.reader || NATIVE) { if (v.about) addCard(v.about); return; }
  log(`Reading video page: ${v.title}`);
  try {
    const r = await fetchT("https://r.jina.ai/" + v.url, 9000);
    if (!r.ok) throw 0;
    addCard(await r.text()); log("Added the video's page text as a source");
  } catch { if (v.about) addCard(v.about); log("Couldn't read the video page. Paste the transcript into your notes.", false); }
}
