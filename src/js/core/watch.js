/* ---------- Finding lectures to watch ----------
   Three kinds, each with YouTube's own filter for it: whole lectures, short explainers, and series (playlists and courses). */
const WATCH_KINDS = {
  lecture:{ name:"Lectures", add:"lecture", sp:"EgIYAg==", api:"long", min:1200, max:14400 },
  short:{ name:"Short", add:"explained", sp:"EgIYBQ==", api:"medium", min:120, max:1260 },
  series:{ name:"Series", add:"lectures", sp:"EgIQAw==", api:"", min:0, max:Infinity }
};
/* The separate ideas in a lesson's search words, without the course's own title. */
function watchIdeas(title, terms) {
  const seen = new Set([norm(title)]);
  return String(terms || "").split(/\s*[,;]\s*/).map(t => t.trim()).filter(t => t.length > 2 && t.length <= 60 && !seen.has(norm(t)) && seen.add(norm(t))).slice(0, 4);
}
/* One idea at a time: a search for a whole list of terms finds videos that mention them all, not good ones. */
function watchQuery(title, idea) {
  const t = String(title || "").trim(), i = String(idea || "").trim(); if (!i || norm(i) === norm(t)) return t; if (!t) return i;
  const have = new Set(seeWords(i).map(stem2)), rest = seeWords(t).map(stem2); return rest.length && rest.every(w => have.has(w)) ? i : `${t} ${i}`;
}
/* What is sent: your words, plus one that says which kind, unless you've said it already. */
const watchSent = (q, kind) => new RegExp(`\\b(?:lectures?|course|playlist|explained|explainer|tutorial)\\b`, "i").test(q) ? q.trim() : `${q.trim()} ${WATCH_KINDS[kind].add}`;
const watchUrl = (q, kind) => `https://www.youtube.com/results?search_query=${encodeURIComponent(watchSent(q, kind))}&sp=${encodeURIComponent(WATCH_KINDS[kind].sp)}`;
/* Playlists and courses on a YouTube results page. Automatic mixes aren't series, so they're left out. */
function parseYouTubeLists(text) {
  const out = new Map(), at = text.indexOf("ytInitialData"), data = at >= 0 ? jsonAt(text, at) : null, todo = data ? [data] : [];
  while (todo.length) {
    const x = todo.pop(), l = x.lockupViewModel;
    if (!l) { for (const k of Object.keys(x).reverse()) if (x[k] && typeof x[k] === "object") todo.push(x[k]); continue; }
    const kind = /(PLAYLIST|COURSE)$/.exec(l.contentType || "")?.[1], id = l.contentId || "", m = l.metadata?.lockupMetadataViewModel, title = m?.title?.content;
    if (!kind || !title || !/^(?!RD)[\w-]{12,60}$/.test(id) || out.has(id)) continue;
    const parts = (m.metadata?.contentMetadataViewModel?.metadataRows || []).map(r => (r.metadataParts || []).map(p => p.text?.content || "")), image = JSON.stringify(l.contentImage || {});
    out.set(id, { id, title, by:parts[0]?.[0] || "", count:+(/"text":"([\d,]+) (?:videos?|lessons?|episodes?)"/i.exec(image)?.[1] || "").replace(/,/g, "") || 0, course:kind === "COURSE",
      thumb:/"url":"(https:\/\/i\.ytimg\.com\/[^"\\]+)"/.exec(image)?.[1] || "", about:parts.slice(1).flat().filter(t => !/^View full/i.test(t)).join(" ").slice(0, 400) });
  }
  return [...out.values()];
}
const watchViews = n => n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, "")}M views` : n >= 1e3 ? `${Math.round(n / 1e3)}K views` : n ? `${n} views` : "";
/* YouTube's order counts, but only among results that are about the right thing and the right length. */
function watchPick(list, kind) {
  const { min, max } = WATCH_KINDS[kind], seen = new Set(), names = new Set();
  return list.map((v, i) => ({ ...v, score:v.score > 0 ? v.score - Math.min(3, i * .12) : 0 }))
    .filter(v => v.score > 0 && (kind === "series" ? v.count !== 1 : v.secs >= min && v.secs <= max) && !seen.has(v.url) && seen.add(v.url)).sort((a, b) => b.score - a.score)
    .filter(v => { const n = norm(v.title + " " + v.by); return !names.has(n) && names.add(n); });
}
