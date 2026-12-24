/* ---------- Visual search: free libraries, ranked here, so it uses no AI calls ---------- */
const VISUAL_TERMS = {
  lifesci:["diagram", "anatomy", "pathway"], physsci:["diagram", "schematic", "graph"], maths:["diagram", "graph", "proof"], psychology:["diagram", "model", "brain"],
  wellbeing:["diagram", "model", "infographic"], socsci:["chart", "graph", "map"], geography:["map", "satellite", "diagram"], history:["map", "manuscript", "photograph"],
  philosophy:["diagram", "illustration"], literature:["manuscript", "illustration", "first edition"], artmedia:["painting", "sculpture", "photograph"], religion:["manuscript", "relief", "iconography"]
};
const VIDEO_TERMS = { lifesci:"physiology explained", physsci:"explained lecture", maths:"intuition explained", psychology:"lecture explained", wellbeing:"evidence explained", socsci:"explained lecture", geography:"explained", history:"lecture history", philosophy:"philosophy lecture", literature:"analysis lecture", artmedia:"art history", religion:"lecture" };
const TRUSTED_ALL = ["CrashCourse", "Crash Course", "TED-Ed", "Khan Academy", "MIT OpenCourseWare", "Yale Courses", "Stanford", "Harvard", "The Royal Institution", "OpenLearn", "NPTEL", "Gresham College", "UC Berkeley", "University of Oxford", "Princeton University", "Columbia University"];
const TRUSTED = {
  lifesci:["Osmosis", "Ninja Nerd", "Armando Hasudungan", "Amoeba Sisters"], physsci:["Veritasium", "Professor Dave Explains", "minutephysics", "The Organic Chemistry Tutor"], maths:["3Blue1Brown", "Numberphile", "Mathologer"],
  psychology:["Andrew Huberman", "Psych2Go"], wellbeing:["Therapy in a Nutshell"], socsci:["Marginal Revolution University", "Economics Explained"], geography:["Wendover Productions", "RealLifeLore"],
  history:["Extra History", "Kings and Generals"], philosophy:["Wireless Philosophy", "Wi-Phi", "Philosophy Overdose", "Attic Philosophy"], literature:["Oxford Union"], artmedia:["Smarthistory", "The Art Assignment"], religion:["ReligionForBreakfast", "Let's Talk Religion"]
};
const cleanTitle = t => String(t || "").replace(/^File:/, "").replace(/\.(png|jpe?g|svg|gif|tiff?|webm|ogv)$/i, "").replace(/[_-]+/g, " ").trim();
const imageScore = (it, topic, term) => { const n = seeScore(it, topic); return n > 0 && term && seeText(it.title + " " + (it.caption || "")).includes(norm(term)) ? n + 3 : n; };
const stripTags = t => String(t || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const usableFile = p => { const i = p.imageinfo?.[0]; return /^image\/(png|jpeg|gif|svg)/.test(i?.mime || "") && !/fair use|non-free/i.test(i.extmetadata?.LicenseShortName?.value || ""); };
function wikiFile(p) {
  const i = p.imageinfo[0], meta = i.extmetadata || {};
  return { type:"image", url:i.thumburl || i.url, full:i.url, title:cleanTitle(p.title), about:stripTags(meta.ImageDescription?.value).slice(0, 400), tags:String(meta.Categories?.value || "").replace(/\|/g, " ").slice(0, 300), w:i.width, h:i.height, license:meta.LicenseShortName?.value || "", by:stripTags(meta.Artist?.value).slice(0, 60), link:i.descriptionurl || "", pins:[] };
}
/* The figures in a Wikipedia article, with the captions its editors wrote. Those captions say what each one shows, which file names rarely do. */
function articleFigures(html, article) {
  const doc = new DOMParser().parseFromString(html, "text/html"), out = [], seen = new Set(); let part = "";
  doc.querySelectorAll("h2,h3,a[href*='File:']").forEach(el => {
    if (/^H/.test(el.tagName)) { part = el.textContent.replace(/\[.*?\]/g, "").trim(); return; }
    const box = el.closest("figure,.tsingle,.gallerybox,.thumbinner,.infobox-image"), img = el.querySelector("img"); if (!box || !img || +img.getAttribute("width") < 80) return;
    if (/see also|references|external links|further reading|notes/i.test(part)) return;
    let file = el.getAttribute("href").split("File:").pop().split(/[?#]/)[0]; try { file = decodeURIComponent(file); } catch {}
    file = file.replace(/_/g, " "); if (seen.has(file)) return; seen.add(file);
    const cap = box.querySelector("figcaption,.thumbcaption,.gallerytext,.infobox-caption"); cap?.querySelectorAll("style,script,sup.reference").forEach(x => x.remove());
    out.push({ file, title:cleanTitle(file), caption:(cap?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 400), about:part, article, rank:out.length });
  });
  return out;
}
const articlePage = async title => (await (await fetchT(`https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=text&redirects=1&format=json&origin=*`, 9000)).json()).parse;
/* Adds the address, size, author and licence of each figure. One that can't be reused freely is left out. */
async function withFiles(figs) {
  if (!figs.length) return [];
  const d = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(figs.map(f => "File:" + f.file).join("|"))}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=LicenseShortName|Artist|ImageDescription&format=json&origin=*`, 8000)).json();
  const by = new Map(Object.values(d.query?.pages || {}).filter(usableFile).map(p => [norm(p.title.replace(/^[^:]+:/, "")), wikiFile(p)]));
  return figs.flatMap(f => { const x = by.get(norm(f.file)); return x ? [{ ...x, caption:f.caption, article:f.article, rank:f.rank, from:"Wikipedia" }] : []; });
}
async function commonsImages(q, offset, topic, term) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrnamespace=6&gsrlimit=14&gsroffset=${offset}&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=960&iiextmetadatafilter=LicenseShortName|Artist|ImageDescription|Categories&format=json&origin=*`;
  const d = await (await fetchT(u, 8000)).json();
  return Object.values(d.query?.pages || {}).filter(usableFile).map(p => { const it = { ...wikiFile(p), rank:Math.max(0, (p.index || 1) - 1 - offset), from:"Wikimedia Commons" }; it.score = imageScore(it, topic, term); return it; });
}
async function openverseImages(q, page, topic, term) {
  const d = await (await fetchT(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page=${page}&page_size=12&mature=false`, 8000)).json();
  return (d.results || []).map(r => {
    const it = { type:"image", url:r.thumbnail || r.url, full:r.url, title:cleanTitle(r.title) || "Untitled", w:r.width, h:r.height, from:"Openverse", about:(r.tags || []).map(t => t.name).join(" ").slice(0, 300), license:[r.license?.toUpperCase(), r.license_version].filter(Boolean).join(" "), by:String(r.creator || "").slice(0, 60), link:r.foreign_landing_url || "", pins:[] };
    it.score = imageScore(it, topic, term); if (it.score > 1) it.score -= 1; return it;
  });
}
async function nasaImages(q, page, topic) {
  const d = await (await fetchT(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=image&page=${page}&page_size=6`, 8000)).json();
  return (d.collection?.items || []).map(x => {
    const it = { type:"image", url:x.links?.[0]?.href || "", title:cleanTitle(x.data?.[0]?.title) || "NASA image", about:String(x.data?.[0]?.description || "").slice(0, 400), from:"NASA", license:"Public domain", by:"NASA", link:x.href || "", pins:[] };
    it.score = imageScore(it, topic); return it;
  }).filter(x => x.url);
}
async function commonsVideos(q, topic) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${q} filetype:video`)}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=480&format=json&origin=*`;
  const d = await (await fetchT(u, 8000)).json();
  return Object.values(d.query?.pages || {}).filter(p => /^video\//.test(p.imageinfo?.[0]?.mime || "")).map(p => {
    const i = p.imageinfo[0], it = { type:"clip", url:i.url, thumb:i.thumburl || "", title:cleanTitle(p.title), from:"Wikimedia Commons", link:i.descriptionurl || "", pins:[] };
    it.score = imageScore(it, topic); if (it.score > 2) it.score -= 2; return it;
  });
}
const videoItem = (id, title, by, from, extra = {}) => ({ type:"youtube", url:`https://www.youtube.com/watch?v=${id}`, embedUrl:`https://www.youtube-nocookie.com/embed/${id}`, thumb:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, title, by, from, pins:[], ...extra });
const isoSecs = t => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(t || ""); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const fmtLen = n => n ? `${n >= 3600 ? Math.floor(n / 3600) + ":" + String(Math.floor(n / 60) % 60).padStart(2, "0") : Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : "";
function videoScore(v, topic, key) {
  const who = norm(v.by), t = seeText(v.title), trust = [...TRUSTED_ALL, ...(TRUSTED[key] || [])].some(c => who.includes(norm(c)));
  v.trusted = trust;
  // A channel you can trust still has to be talking about this, so relevance comes first.
  v.fit = Math.max(seeFit({ title:v.title }, topic), .8 * seeFit(v, topic)); if (v.fit < .5) return 0;
  let n = v.fit * 10 + (trust ? 4 : 0);
  if (/lecture|explained|introduction|tutorial|course|animation/.test(t)) n += 2;
  const junk = t.match(/\b(reaction|prank|shorts|meme|asmr|compilation|top 10|music video|official trailer|podcast ep)\b/); if (junk && !seeText(topic).includes(junk[1])) return 0; // "Reaction" is junk, unless the topic is a chemical one.
  if (v.secs && v.secs < 120) n -= 8;
  if (v.secs > 240 && v.secs < 3000) n += 2;
  if (v.views) n += Math.min(4, Math.log10(v.views + 1) / 2);
  return n;
}
/* With a key this uses YouTube's official search. Without one it reads the public results page, which can change. */
const plainTitle = t => stripTags(t).replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
async function youtubeApi(q, key, topic, disc, length = "") {
  const keyStr = encodeURIComponent(key);
  const d = await (await fetchT(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&relevanceLanguage=en&maxResults=15${length ? `&videoDuration=${length}` : ""}&q=${encodeURIComponent(q)}&key=${keyStr}`, 9000)).json();
  if (d.error) throw new Error(d.error.message || "YouTube refused the key.");
  const items = (d.items || []).filter(x => x.id?.videoId), ids = items.map(x => x.id.videoId).join(",");
  const more = ids ? await (await fetchT(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${ids}&key=${keyStr}`, 9000)).json() : {};
  const info = Object.fromEntries((more.items || []).map(x => [x.id, x]));
  return items.map(x => { const i = info[x.id.videoId], v = videoItem(x.id.videoId, plainTitle(x.snippet.title), x.snippet.channelTitle, "YouTube", { about:stripTags(x.snippet.description), secs:isoSecs(i?.contentDetails?.duration), views:+i?.statistics?.viewCount || 0 }); v.score = videoScore(v, topic, disc); return v; });
}
/* Asked for from the app without a browser's own headers, YouTube may send a phone page, or in the UK and Europe a page about cookies, with no
   results in it. So the app asks for the ordinary page in English, and answers the cookie question with "only what's needed". */
const YT_HEADERS = { "User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36", "Accept-Language":"en-GB,en;q=0.9", Cookie:"SOCS=CAI" };
async function youtubeText(q, filter = "") {
  const page = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}${filter ? `&sp=${encodeURIComponent(filter)}` : ""}`;
  const r = await (NATIVE ? fetchT(page, 15000, { headers:YT_HEADERS }) : fetchT("https://r.jina.ai/" + page, 15000));
  if (!r.ok) throw new Error(`YouTube results page: ${r.status}`);
  const text = await r.text(); if (NATIVE && !text.includes("ytInitialData")) throw new Error(`YouTube sent a page without results${/consent\.youtube/.test(text) ? " (cookie notice)" : ""}`);
  return text;
}
const youtubeItems = (text, topic, disc) => parseYouTube(text).slice(0, 20).map(x => {
  const secs = x.len.split(":").map(Number).reduce((a, n) => a * 60 + n, 0), v = videoItem(x.id, x.title, x.by, "YouTube", { secs, views:x.views || 0, about:x.about || "" });
  v.score = videoScore(v, topic, disc); return v;
});
async function youtubePage(q, topic, disc) {
  if (!NATIVE && !S.ai.reader) return [];
  return youtubeItems(await youtubeText(q), topic, disc).slice(0, 15);
}
function visualStatus(found, failed, q, type) {
  const box = $("visStatus"), from = [...new Set(found.map(x => x.from))];
  const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  box.hidden = false;
  box.innerHTML = `${found.length ? `Found ${found.length} from ${esc(from.join(", "))}.` : "Nothing new found. Try a more specific search."}${failed.length ? ` ${esc(failed.join(", "))} didn't respond.` : ""}${type !== "images" ? ` <a href="${esc(yt)}" target="_blank" rel="noopener">Search YouTube directly</a>` : ""}`;
}
async function searchVisuals(query, type = "all", more = false) {
  const q = query.trim(), key = S.discipline, terms = VISUAL_TERMS[key] || ["diagram"], topic = q; if (!q) return;
  const st = S.visSearch = more && S.visSearch?.q === q && S.visSearch.type === type ? { ...S.visSearch, page:S.visSearch.page + 1 } : { q, type, page:1 };
  if (st.page === 1) S.visuals = S.visuals.filter(v => v.mine || v.sel || v.pins?.length || v.from === "Wikipedia");
  const jobs = [], failed = [], run = (name, p) => jobs.push(p.catch(() => { if (!failed.includes(name)) failed.push(name); return []; }));
  const offset = (st.page - 1) * 14;
  if (type !== "videos") {
    const specific = q.split(/\s+/).length > 4;
    if (specific) run("Wikimedia Commons", commonsImages(q, offset, topic));
    else terms.slice(0, 2).forEach(t => run("Wikimedia Commons", commonsImages(`${q} ${t}`, offset, topic, t)));
    run("Openverse", openverseImages(`${q} ${terms[0]}`, st.page, topic, terms[0]));
    if (["physsci", "geography"].includes(key)) run("NASA", nasaImages(q, st.page, topic));
  }
  if (type !== "images") {
    const vq = `${q} ${VIDEO_TERMS[key] || "explained"}`, yk = S.ai.p.youtube?.key;
    if (yk) run("YouTube", youtubeApi(vq, yk, topic, key)); else run("YouTube", youtubePage(vq, topic, key));
    run("Wikimedia Commons", commonsVideos(q, topic));
  }
  const seen = new Set(S.visuals.map(v => v.full || v.url)), titles = new Set(S.visuals.map(v => norm(v.title))), found = (await Promise.all(jobs)).flat()
    .filter(x => x.score > 0 && !seen.has(x.full || x.url)).sort((a, b) => b.score - a.score)
    .filter(x => { const t = norm(x.title); if (titles.has(t)) return false; titles.add(t); return true; }).slice(0, 18);
  S.visuals.push(...found); renderGallery(); visualStatus(found, failed, `${q} ${VIDEO_TERMS[key] || ""}`.trim(), type);
  $("visMore").hidden = !found.length;
}
async function fetchVisuals(topic, wikiTitle) {
  S.visuals = S.visuals.filter(v => v.mine || v.sel || v.pins?.length);
  const add = (url, title, full) => { if (url && !S.visuals.some(v => v.url === url)) S.visuals.push({ type:"image", url, full, title, from:"Wikipedia", score:6, pins:[] }); };
  try {
    const page = await articlePage(wikiTitle), figs = page ? await withFiles(articleFigures(page.text["*"], page.title).slice(0, 12)) : [];
    figs.filter(f => !BAD_IMAGE.test(f.title) && !(f.w < 200)).slice(0, 6).forEach(f => { if (!S.visuals.some(v => v.url === f.url)) S.visuals.push({ ...f, score:6 }); });
    if (!figs.length) {
    const u = `https://en.wikipedia.org/w/api.php?action=query&generator=images&titles=${encodeURIComponent(wikiTitle)}&gimlimit=30&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=960&format=json&origin=*`;
    const d = await (await fetchT(u, 7000)).json();
    Object.values(d.query?.pages || {}).filter(p => /image\/(png|jpeg|gif|svg)/.test(p.imageinfo?.[0]?.mime || "") && !BAD_IMAGE.test(p.title) && !/\b(edit|question|wiki)\b/i.test(p.title) && !(p.imageinfo[0].width && p.imageinfo[0].width < 200)).slice(0, 6)
      .forEach(p => add(p.imageinfo[0].thumburl || p.imageinfo[0].url, cleanTitle(p.title), p.imageinfo[0].url));
    }
  } catch {}
  $("visQ").value = topic; renderGallery();
  S.visSearch = null;
  await searchVisuals(topic, "all");
}

async function fetchSources() {
  const topic = $("topic").value.trim();
  if (!topic) { $("topic").focus(); return toast("Enter a topic first."); }
  if (navigator.onLine === false) {
    const hit = (await packs()).find(p => p.key === packKey()) || (await packs()).find(p => onTopic(p.topic, topic));
    if (hit) return packOpen(hit);
    const before = S.cards.length;
    vault().forEach(n => { if ((n.title + " " + n.content).toLowerCase().includes(topic.toLowerCase()) && !S.cards.some(c => c.id === "vault-" + n.id)) S.cards.push({ id:"vault-" + n.id, mine:true, badge:"YOUR VAULT", title:n.title, text:n.content, checked:true }); });
    renderCards();
    return toast(S.cards.length > before ? "You're offline, so only your Vault was searched." : "You're offline and nothing saved matches that topic.");
  }
  const d = DISCIPLINES[S.discipline], key = S.discipline;
  if (S.sideTopic && norm(S.sideTopic) !== norm(topic)) {
    S.cards.forEach(c => { if (c.mine) { c.checked = false; c.fromTopic ||= S.sideTopic; } });
    const old = $("notes").value.trim();
    if (old) { S.cards.unshift({ id:uid(), mine:true, checked:false, fromTopic:S.sideTopic, badge:"YOUR NOTES", title:`Notes on ${S.sideTopic}`, text:old }); $("notes").value = ""; }
    S.visuals = S.visuals.filter(v => v.mine).map(v => ({ ...v, sel:false }));
  }
  S.sideTopic = topic;
  if (S.seriesCtx && !seriesFor(topic)) { S.seriesCtx = null; saveSession(); } // Searching something outside the series leaves it.
  S.cards = S.cards.filter(c => c.mine);
  $("log").innerHTML = ""; $("log").hidden = false; renderCards();
  const push = c => { S.cards.push({ id:uid(), checked:true, ...c }); renderCards(); };
  const lower = topic.toLowerCase();
  vault().forEach(n => {
    if ((n.title + " " + n.content).toLowerCase().includes(lower) && !S.cards.some(c => c.id === "vault-" + n.id)) {
      S.cards.push({ id:"vault-" + n.id, badge:"YOUR VAULT", title:n.title, text:n.content, checked:true }); log(`Vault: ${n.title}`);
    }
  });
  renderCards();

  let extUrls = [], wikiTitle = topic;
  try {
    const search = q => fetchT(`https://en.wikipedia.org/w/api.php?action=query&list=search&srlimit=5&srsearch=${encodeURIComponent(q)}&utf8=&format=json&origin=*`, 8000).then(r => r.json()).then(j => j.query?.search || []);
    const [plain, keyed] = await Promise.all([search(topic), search(`${topic} ${d.keyword.split(" ")[0]}`).catch(() => [])]);
    const keyedTitles = keyed.map(x => x.title);
    const best = [...plain, ...keyed.filter(x => !plain.some(y => y.title === x.title))].filter(x => !/disambiguation/i.test(x.title)).map((x, i) => {
      const title = norm(x.title), snip = norm(x.snippet);
      let score = 5 - Math.min(i, 5);
      if (title === lower.replace(/[^\p{L}\p{N}]+/gu, " ").trim()) score += 4;
      if (onTopic(x.title, topic)) score += 4;
      if (keyedTitles.includes(x.title)) score += 3;
      d.keyword.split(" ").forEach(k => { if (snip.includes(k.slice(0, 5))) score += 2; });
      return { x, score };
    }).sort((a, b) => b.score - a.score)[0];
    if (best) {
      wikiTitle = best.x.title;
      const pd = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(wikiTitle)}&prop=text|externallinks&redirects=1&format=json&origin=*`, 9000)).json();
      if (pd.parse) {
        const doc = new DOMParser().parseFromString(pd.parse.text["*"], "text/html");
        doc.querySelectorAll(".reflist,.navbox,.infobox,.sidebar,.ambox,.sistersitebox,style,script,sup.reference,.mw-editsection,table").forEach(e => e.remove());
        let sec = "Overview"; const map = { Overview:[] };
        doc.body.querySelectorAll("h2,h3,p,ul").forEach(el => {
          if (/^H[23]$/.test(el.tagName)) {
            const h = el.textContent.trim();
            sec = /see also|references|external links|further reading|notes|bibliography/i.test(h) ? null : h;
            if (sec) map[sec] ||= [];
          } else if (sec) { const t = el.textContent.replace(/\s+/g, " ").trim(); if (t.length > 45) map[sec].push(t); }
        });
        const intro = map.Overview.join("\n\n");
        const deep = Object.entries(map).filter(([k, v]) => k !== "Overview" && v.length).map(([k, v]) => `### ${k}\n${v.join("\n")}`).join("\n\n").slice(0, 14000); // The later sections often hold the rival theories, and the passage picker chooses among them.
        if (intro.length > 80) push({ badge:"WIKIPEDIA · OVERVIEW", title:pd.parse.title, text:intro.slice(0, 3000) });
        if (deep.length > 100) push({ badge:"WIKIPEDIA · DETAILED SECTIONS", title:pd.parse.title, text:deep });
        log(`Wikipedia: ${pd.parse.title}`);
        extUrls = (pd.parse.externallinks || []).filter(u => d.extDomains.some(x => u.includes(x)));
      }
    } else log("Wikipedia: no match", false);
  } catch { log("Wikipedia: couldn't connect", false); }

  if (["philosophy","religion","psychology"].includes(key) && !extUrls.some(u => u.includes("plato.stanford.edu")))
    extUrls.unshift(`https://plato.stanford.edu/entries/${lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}/`);

  const tasks = [fetchVisuals(topic, wikiTitle), searchRelated(topic, d, key, push)];
  tasks.push(...extraSources(key, topic, push));
  extUrls.slice(0, 3).forEach(u => tasks.push((async () => { const c = await readPage(u); if (c && onTopic(c.title + " " + c.text, topic)) { push(c); log(c.badge); } })()));
  if (BOOKSHELF.includes(key)) tasks.push(bookshelf(topic, push));
  tasks.push((async () => {
    try {
      const j = await (await fetchT(`https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(topic + " " + d.keyword)}&filter=has-abstract:true&rows=8`, 7000)).json();
      let n = 0;
      (j.message?.items || []).forEach(it => { const a = (it.abstract || "").replace(/<[^>]+>/g, "").trim(); if (n < 2 && a.length > 120 && onTopic((it.title?.[0] || "") + " " + a, topic)) { n++; push({ badge:`CROSSREF · ${(it.publisher || "PUBLISHER").toUpperCase()}`, title:it.title?.[0] || topic, text:a, year:it.published?.["date-parts"]?.[0]?.[0], cited:it["is-referenced-by-count"], doi:it.DOI, retracted:/^\W*retract/i.test(it.title?.[0] || ""), checked:!/^\W*retract/i.test(it.title?.[0] || "") }); } });
      log(`Crossref: ${n} found`, n > 0);
    } catch { log("Crossref: couldn't connect", false); }
  })());
  tasks.push((async () => {
    try {
      const j = await (await fetchT(`https://api.openalex.org/works?search=${encodeURIComponent('"' + topic + '" ' + d.keyword)}&filter=has_abstract:true&per_page=6`, 7000)).json();
      let n = 0;
      (j.results || []).forEach(w => { const a = abstractFrom(w.abstract_inverted_index); if (n < 2 && a.length > 140 && onTopic(w.title + " " + a, topic)) { n++; push({ badge:"OPENALEX", title:`${w.title} (${w.publication_year || "n.d."})`, text:a, year:w.publication_year, cited:w.cited_by_count, retracted:!!w.is_retracted, checked:!w.is_retracted, refs:refIds(w) }); } });
      log(`OpenAlex: ${n} found`, n > 0);
    } catch { log("OpenAlex: couldn't connect", false); }
  })());
  await Promise.allSettled(tasks);
  await flagRetractions();
  await screenSources(topic, d);
  log(`Done: ${S.cards.length} sources`);
  if (S.ai.autoPack && S.cards.length) { try { await packSave(); log("Saved for offline"); } catch {} }
  else packRefresh();
}

/* A free lookup with no AI call. Retracted papers stay visible but are left unticked. */
async function flagRetractions() {
  const dois = S.cards.filter(c => c.doi && !c.retracted).map(c => c.doi).slice(0, 20);
  if (dois.length) try {
    const j = await (await fetchT(`https://api.openalex.org/works?filter=doi:${dois.map(encodeURIComponent).join("|")},is_retracted:true&select=doi&per_page=20`, 7000)).json();
    const bad = (j.results || []).map(w => String(w.doi).toLowerCase());
    S.cards.forEach(c => { if (c.doi && bad.some(b => b.endsWith(c.doi.toLowerCase()))) { c.retracted = true; c.checked = false; } });
  } catch {}
  const n = S.cards.filter(c => c.retracted).length;
  if (n) log(`${n} retracted paper${n > 1 ? "s" : ""} left unticked`, false);
  renderCards();
}
async function pdfText(file) {
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js", "pdfjsLib");
  pdfjsLib.GlobalWorkerOptions.workerSrc = scriptCache.local ? "vendor/pdf.worker.min.js" : "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported:false }).promise;
  const max = Math.min(pdf.numPages, 60); let out = "";
  for (let i = 1; i <= max; i++) {
    const c = await (await pdf.getPage(i)).getTextContent();
    out += `\n--- [Page ${i}] ---\n` + c.items.map(x => x.str).join(" ");
  }
  if (pdf.numPages > max) toast(`Read the first ${max} of ${pdf.numPages} pages.`);
  return out.trim();
}
function busyLine(t) { $("busyLine").hidden = !t; $("busyLine").textContent = t || ""; }

