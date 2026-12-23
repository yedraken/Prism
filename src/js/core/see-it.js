/* ---------- See it: choosing pictures and videos for one idea ----------
   A "look" names one specific thing worth seeing and what it would make clear. Results are matched to that, not to the subject in general. */
const LOOK_MAX = { image:3, video:2 };
const SEE_KIND = new Set("diagram diagrams picture image photo photograph photographs illustration drawing schematic infographic figure video videos clip explained explainer lecture animation animated introduction intro tutorial lesson overview visualisation visualization".split(" "));
const SEE_SMALL = new Set("a an the of in on to is it its as at by or be do we vs not can has had was and for with from".split(" "));
/* Words joined together in file names are split, so "TruthTable2.svg" matches "truth table". */
const seeText = t => norm(String(t ?? "").replace(/([a-z])([A-Z0-9])/g, "$1 $2"));
const seeWords = t => seeText(t).split(" ").filter(w => w && !SEE_SMALL.has(w) && !STOP.has(w));
/* The words that decide relevance. Short ones such as "war", "DNA" and "set" count. "Diagram" and "video" don't, unless nothing else is left. */
function seeTerms(t) {
  const all = seeWords(t), main = all.filter(w => !SEE_KIND.has(w));
  return [...new Set((main.length ? main : all).map(stem2))];
}
const plainFind = t => String(t || "").split(/\s+/).filter(w => !SEE_KIND.has(norm(w))).join(" ").trim();
function readLooks(raw) {
  const n = { image:0, video:0 }, seen = new Set();
  return (Array.isArray(raw) ? raw : []).map(x => ({ kind:x?.kind === "video" ? "video" : "image", find:typeof x?.find === "string" ? x.find.replace(/\s+/g, " ").trim().slice(0, 90) : "", shows:typeof x?.shows === "string" ? x.shows.trim().slice(0, 240) : "" }))
    .filter(x => { const k = x.kind + "|" + norm(x.find); if (!seeTerms(x.find).length || seen.has(k) || n[x.kind] >= LOOK_MAX[x.kind]) return false; seen.add(k); n[x.kind]++; return true; });
}
const BAD_IMAGE = /\b(icon|logo|flag|coat of arms|emblem|stamp|coin|banner|button|seal|wikipedia|commons-logo|padlock|ambox|symbol|signature|barnstar|nuvola|gnome|oojs|question book|edit-clear|disambig|portal|stub)\b/i;
/* How much of what was asked for a result's own title and caption mention, from 0 to 1. */
function seeFit(it, find) {
  const want = seeTerms(find), head = new Set(seeWords(it.title).map(stem2)), body = new Set(seeWords([it.caption, it.about, it.tags, it.by].filter(Boolean).join(" ")).map(stem2));
  return want.length ? want.reduce((n, w) => n + (head.has(w) ? 1 : body.has(w) ? .85 : 0), 0) / want.length : 0;
}
/* A score for sorting. Zero or less means it isn't about the thing at all. */
function seeScore(it, find, topic = "") {
  const fit = it.fit = seeFit(it, find), near = topic && norm(topic) !== norm(find) ? seeFit(it, topic) : fit;
  if (!(fit >= .6 || fit >= .3 && near >= .5)) return 0;
  const name = String(it.title || ""); let n = fit * 10 + near * 3 + (it.article ? 2 : 0) - Math.min(3, (it.rank || 0) * .15);
  if (/diagram|schematic|chart|graph|map|anatomy|pathway|mechanism|model|table|plot|cross section/i.test(name + " " + (it.caption || ""))) n += 2;
  if (/\.svg|image\/svg/.test(it.full || it.url || "")) n += 1;
  if (BAD_IMAGE.test(name) && !BAD_IMAGE.test(find)) n -= 14;
  if (it.w && it.h) { const big = Math.max(it.w, it.h); if (big < 200) return 0; if (big < 300) n -= 9; if (it.w / it.h > 4 || it.h / it.w > 4) n -= 6; }
  return n;
}
/* Only results that were really found can be chosen, each once, with something said about why. */
function readPicks(raw, pics, vids, sections = 1) {
  const take = (list, from, max, text) => { const used = new Set(); return (Array.isArray(list) ? list : []).map(x => ({ x, it:from.find(y => y.id === x?.id) }))
    .filter(({ x, it }) => it && typeof x[text] === "string" && x[text].trim() && !used.has(it.id) && used.add(it.id)).slice(0, max).map(({ x, it }) => ({ it, note:x[text].trim().slice(0, 320), section:Math.max(1, Math.min(sections, Math.round(+x.section) || 1)) })); };
  return { pics:take(raw?.pictures, pics, LOOK_MAX.image, "look"), vids:take(raw?.videos, vids, LOOK_MAX.video, "why") };
}
/* Of two copies of what was found, the one changed last, so a picture you removed stays removed. */
const newerSee = (x, y) => !x ? y : !y ? x : (+x.edited || +x.at || 0) > (+y.edited || +y.at || 0) ? x : y;
/* Wikimedia only serves thumbnails at set widths, and refuses a direct link to any other. */
const WIKI_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840];
function wikiThumb(url) {
  const m = /^(https:\/\/upload\.wikimedia\.org\/.+\/thumb\/.+\/(?:[a-z][\w-]*-)?)(\d+)(px-[^/]+)$/.exec(url || ""); if (!m || WIKI_WIDTHS.includes(+m[2])) return url;
  return m[1] + (WIKI_WIDTHS.find(w => w >= +m[2]) || 3840) + m[3];
}
/* The JSON object that starts at the first brace from "from", or null. Braces inside strings are skipped. */
function jsonAt(text, from) {
  const start = text.indexOf("{", from); if (start < 0) return null;
  for (let i = start, deep = 0, str = false; i < text.length; i++) {
    const c = text[i];
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === "{") deep++; else if (c === "}" && !--deep) { try { return JSON.parse(text.slice(start, i + 1)); } catch { return null; } }
  }
  return null;
}
/* Reads the videos out of a YouTube results page: from its data if that can be read, by pattern if not. */
function parseYouTube(text) {
  const out = new Map(), say = x => x?.simpleText || x?.content || (x?.runs || []).map(r => r.text).join("") || "";
  const add = v => { if (/^[\w-]{11}$/.test(v.id || "") && v.title && !out.has(v.id)) out.set(v.id, { by:"", len:"", about:"", views:0, ...v }); };
  const at = text.indexOf("ytInitialData"), data = at >= 0 ? jsonAt(text, at) : null, todo = data ? [data] : [];
  while (todo.length) {
    const x = todo.pop(), v = x.videoRenderer, l = x.lockupViewModel;
    if (v) add({ id:v.videoId, title:say(v.title), by:say(v.ownerText || v.longBylineText), len:say(v.lengthText), views:+say(v.viewCountText).replace(/\D/g, "") || 0, about:(v.detailedMetadataSnippets || []).map(s => say(s.snippetText)).join(" ").slice(0, 400) });
    else if (l && /VIDEO$/.test(l.contentType || "")) { const m = l.metadata?.lockupMetadataViewModel; add({ id:l.contentId, title:say(m?.title), by:say(m?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text), len:(JSON.stringify(l.contentImage || {}).match(/"text":"(\d+(?::\d\d)+)"/) || [])[1] || "" }); }
    else for (const k of Object.keys(x).reverse()) if (x[k] && typeof x[k] === "object") todo.push(x[k]);
  }
  if (!out.size) for (const m of text.matchAll(/"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,1800}?"title":\{"runs":\[\{"text":"((?:[^"\\]+|\\.)*)"\}\][\s\S]{0,1500}?"ownerText":\{"runs":\[\{"text":"((?:[^"\\]+|\\.)*)"[\s\S]{0,2500}?"lengthText":\{[\s\S]{0,300}?"simpleText":"([\d:]+)"/g)) add({ id:m[1], title:m[2].replace(/\\(.)/g, "$1"), by:m[3].replace(/\\(.)/g, "$1"), len:m[4] });
  if (!out.size) for (const m of text.matchAll(/\[([^\]\n]{8,160})\]\(https?:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})[^)]*\)/g)) if (!/^!|^image/i.test(m[1])) add({ id:m[2], title:m[1].trim() });
  return [...out.values()];
}
/* Which parts of a video to watch. Each must be a time that's really in its captions. */
function readMoments(raw, lines) {
  const end = lines.at(-1)?.at ?? 0, seen = new Set(), text = v => typeof v === "string" ? v.trim().slice(0, 240) : "";
  const list = (Array.isArray(raw?.moments) ? raw.moments : []).map(m => ({ at:Math.round(+m?.at), why:text(m?.why) })).filter(m => Number.isFinite(m.at) && m.at >= 0 && m.at <= end && m.why)
    .map(m => ({ ...m, at:lines.reduce((best, l) => l.at <= m.at ? l.at : best, 0) })).filter(m => !seen.has(m.at) && seen.add(m.at)).sort((a, b) => a.at - b.at).slice(0, 4);
  return Array.isArray(raw?.moments) ? list : null;
}
/* Captions joined into pieces of about 20 seconds, spread evenly if the video is too long to send whole. */
function captionLines(events, gap = 20, max = 26000) {
  const out = []; (events || []).forEach(e => { const text = (e.segs || []).map(s => s.utf8).join("").replace(/\s+/g, " ").trim(), at = Math.floor((+e.tStartMs || 0) / 1000); if (!text) return; const last = out.at(-1); if (last && at - last.at < gap) last.text += " " + text; else out.push({ at, text }); });
  const size = out.reduce((n, l) => n + l.text.length + 8, 0), keep = Math.min(1, max / Math.max(1, size)); return keep === 1 ? out : out.map(l => ({ ...l, text:l.text.slice(0, Math.max(40, Math.floor(l.text.length * keep))) }));
}
