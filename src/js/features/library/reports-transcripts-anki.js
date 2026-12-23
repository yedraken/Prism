/* ---------- Report a wrong answer ---------- */
function openFlag(kind, ref, text, context) {
  S.flagging = { kind, ref, text, context }; $("flagText").textContent = text; $("flagWhy").value = ""; $("flagOut").textContent = ""; $("flagDlg").showModal();
}
function applyFlag(f, r) {
  const fixed = r?.verdict === "wrong" && r.correction, flags = load("prism_flags", []);
  flags.unshift({ at:Date.now(), kind:f.kind, text:f.text, why:$("flagWhy").value.trim(), verdict:r?.verdict || "flagged", correction:r?.correction || "", topic:f.context }); save("prism_flags", flags.slice(0, 100));
  if (f.kind === "section") { const x = S.lecture.sections[f.ref]; x.flagNote = r ? (fixed ? r.correction : r.explanation) : "You flagged this as possibly wrong."; x.flagVerdict = r?.verdict || "flagged"; $("teach-" + f.ref).innerHTML = teachHtml(x, f.ref); saveSession(); packRefresh(); }
  if (f.kind === "card") { const q = queue(), c = q.find(i => String(i.id) === String(f.ref)); if (c) { if (fixed) c.expertKey = r.correction; else if (r?.verdict !== "correct") c.flagged = true; c.edited = Date.now(); save("prism_spaced_queue", q); counts(); if (S.deck) S.deck = S.deck.filter(id => { const it = q.find(z => z.id === id); return it && !it.flagged; }); S.flip = false; renderQueue(); } }
  if (f.kind === "step") { const c = S.cartridge[f.ref]; if (r?.verdict !== "correct") { c.flagged = true; c.flagNote = r?.explanation || "You flagged this step, so it won't count towards your score."; } const w = $("wg-" + f.ref); if (w) w.innerHTML = widgetHtml(c, f.ref); saveSession(); }
}

/* ---------- Video transcripts ---------- */
/* What a video says, as caption events with their times. Empty if its captions can't be read. */
async function captionEvents(v) {
  const id = /[?&]v=([\w-]{11})/.exec(v.url)?.[1]; if (!id || (!NATIVE && !S.ai.reader)) return [];
  const get = (u, o) => fetchT(NATIVE ? u : "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(u), 12000, o);
  let tracks = [];
  if (NATIVE) try {
    const j = await (await fetchT("https://www.youtube.com/youtubei/v1/player", 12000, { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ videoId:id, context:{ client:{ clientName:"ANDROID", clientVersion:"20.10.38", hl:"en" } } }) })).json();
    tracks = j.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  } catch {}
  if (!tracks.length) try {
    const html = await (await get(v.url)).text(), m = /"captionTracks":(\[.*?\])/.exec(html);
    if (m) tracks = JSON.parse(m[1]);
  } catch {}
  const track = tracks.find(t => /^en/.test(t.languageCode)) || tracks[0]; if (!track?.baseUrl) return [];
  try {
    const j = await (await get(track.baseUrl.replace(/\\u0026/g, "&") + "&fmt=json3")).json();
    return j.events || [];
  } catch { return []; }
}
const fetchTranscript = async v => (await captionEvents(v)).flatMap(e => (e.segs || []).map(x => x.utf8)).join("").replace(/\s+/g, " ").trim();
const transcriptLines = async v => captionLines(await captionEvents(v));

/* ---------- Anki export ---------- */
function ankiText(cards) {
  const clean = t => String(t || "").replace(/[\t\r\n]+/g, " ").trim();
  return ["#separator:tab", "#html:false", "#tags column:4", ...cards.map(c => [clean(typeset(recallPair(c).front,true)), clean(typeset(recallPair(c).back,true)), clean([c.sourceLabel, c.quote].filter(Boolean).join(": ")), `PRISM ${clean(c.topic).replace(/\s+/g, "_")}`].join("\t"))].join("\n");
}

