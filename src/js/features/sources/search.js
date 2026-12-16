/* ---------- Sources ---------- */
function abstractFrom(inv) {
  const w = []; Object.entries(inv || {}).forEach(([word, pos]) => pos.forEach(p => w[p] = word)); return w.join(" ");
}
async function readPage(url) {
  if (!S.ai.reader && !NATIVE) return null;
  const host = new URL(url).hostname.replace("www.", ""), sep = url.includes("plato.stanford.edu");
  const badge = sep ? "STANFORD ENCYCLOPEDIA OF PHILOSOPHY" : host.includes("iep.utm") ? "INTERNET ENCYCLOPEDIA OF PHILOSOPHY" : "REFERENCE · " + host.toUpperCase();
  try {
    const r = NATIVE ? { ok:false } : await fetchT("https://r.jina.ai/" + url, 9000);
    if (r.ok) {
      const t = (await r.text()).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\n{3,}/g, "\n\n").trim();
      const named = /^Title:\s*(.+)$/m.exec(t)?.[1] || /^#\s+(.+)$/m.exec(t)?.[1], slug = url.replace(/\/$/, "").split("/").pop().replace(/[-_]/g, " ");
      const title = (named || slug.replace(/^./, c => c.toUpperCase())).replace(/\s*\((Stanford Encyclopedia of Philosophy|Internet Encyclopedia of Philosophy)\)\s*$/i, "").trim();
      if (t.length > 300 && !/404 Not Found|returned error 404/.test(t)) return { badge, title, url, text:t.replace(/^[\s\S]*?Markdown Content:\s*/, "").slice(0, 6000) };
    }
  } catch {}
  try {
    const r = await fetchT(NATIVE ? url : "https://api.codetabs.com/v1/proxy?quest=" + encodeURIComponent(url), NATIVE ? 12000 : 7000);
    if (r.ok) {
      const doc = new DOMParser().parseFromString(await r.text(), "text/html");
      doc.querySelectorAll("script,style,nav,footer,header,.bibliography").forEach(e => e.remove());
      const title = doc.querySelector("h1")?.textContent.trim() || url;
      const body = sep ? ((doc.querySelector("#preamble")?.textContent || "") + "\n\n" + (doc.querySelector("#main-text")?.textContent || "")).trim()
        : [...doc.querySelectorAll("article p, main p, #main p, p")].map(p => p.textContent.trim()).filter(t => t.length > 70).slice(0, 14).join("\n\n");
      if (body.length > 250) return { badge, title, url, text:body.slice(0, 6000) };
    }
  } catch {}
  return null;
}
/* Extra free sources, chosen per discipline. Each one fails quietly and reports in the search log. */
const SOURCE_PLAN = {
  philosophy:["sep", "iep", "wikisource", "doaj"], religion:["sep", "iep", "wikisource", "doaj"], literature:["wikisource", "doaj"], history:["wikisource", "doaj"],
  artmedia:["artic", "doaj"], maths:["mathworld", "wikibooks", "doaj"], physsci:["wikibooks", "doaj"], socsci:["doaj"], geography:["wikibooks", "doaj"],
  lifesci:["epmc"], psychology:["sep", "epmc", "doaj"], wellbeing:["epmc", "doaj"]
};
async function wikiExtract(host, badge, name, topic, push, note = log) {
  try {
    const u = `https://${host}/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(topic)}&gsrnamespace=0&gsrlimit=3&prop=extracts&explaintext=1&exchars=3500&format=json&origin=*`;
    const j = await (await fetchT(u, 8000)).json();
    const pages = Object.values(j.query?.pages || {}).filter(p => (p.extract || "").length > 200 && onTopic(p.title + " " + p.extract, topic)).slice(0, 2);
    pages.forEach(p => push({ badge, title:p.title, text:p.extract }));
    note(`${name}: ${pages.length} found`, pages.length > 0);
  } catch { note(`${name}: couldn't connect`, false); }
}
async function doajSearch(topic, push, note = log) {
  try {
    const j = await (await fetchT(`https://doaj.org/api/search/articles/${encodeURIComponent(topic)}?pageSize=8`, 8000)).json();
    let n = 0;
    (j.results || []).forEach(x => {
      const b = x.bibjson || {}, a = String(b.abstract || "").replace(/<[^>]+>/g, "").trim();
      if (n < 2 && a.length > 140 && onTopic(`${b.title} ${a}`, topic)) { n++; push({ badge:"DOAJ · OPEN ACCESS PAPER", title:`${b.title} (${b.year || "n.d."})`, text:a, year:+b.year || undefined, doi:(b.identifier || []).find(i => i.type === "doi")?.id }); }
    });
    note(`DOAJ: ${n} found`, n > 0);
  } catch { note("DOAJ: couldn't connect", false); }
}
async function epmcReviews(topic, push, note = log) {
  try {
    const j = await (await fetchT(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`"${topic}" AND PUB_TYPE:"Review"`)}&resultType=core&format=json&pageSize=6`, 8000)).json();
    let n = 0;
    (j.resultList?.result || []).forEach(r => { const a = String(r.abstractText || "").replace(/<[^>]+>/g, ""); if (n < 2 && a.length > 140 && onTopic(`${r.title} ${a}`, topic)) { n++; push({ badge:"EUROPE PMC · REVIEW", title:r.title, text:a, year:+r.pubYear || undefined, cited:r.citedByCount, doi:r.doi }); } });
    note(`Europe PMC reviews: ${n} found`, n > 0);
  } catch { note("Europe PMC reviews: couldn't connect", false); }
}
async function articSearch(topic, push, note = log) {
  try {
    const j = await (await fetchT(`https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(topic)}&limit=4&fields=id,title,artist_display,date_display,medium_display,description,image_id`, 8000)).json();
    let n = 0;
    (j.data || []).forEach(w => {
      const about = String(w.description || "").replace(/<[^>]+>/g, " ").trim();
      if (about.length > 80 && n < 3) { n++; push({ badge:"ART INSTITUTE OF CHICAGO", title:`${w.title}, ${w.date_display || ""}`, text:`${w.artist_display || ""}. ${w.medium_display || ""}. ${about}` }); }
      if (w.image_id && j.config?.iiif_url) { const url = `${j.config.iiif_url}/${w.image_id}/full/843,/0/default.jpg`; if (!S.visuals.some(v => v.url === url)) S.visuals.push({ type:"image", url, title:w.title, from:"Art Institute of Chicago", by:String(w.artist_display || "").split("\n")[0].slice(0, 60), link:`https://www.artic.edu/artworks/${w.id}`, pins:[] }); }
    });
    renderGallery(); note(`Art Institute of Chicago: ${n} found`, n > 0);
  } catch { note("Art Institute of Chicago: couldn't connect", false); }
}
async function entrySearch(searchUrl, pattern, prefix, name, topic, push, note = log) {
  if (!S.ai.reader && !NATIVE) return;
  try {
    const t = await (await fetchT(NATIVE ? searchUrl : "https://r.jina.ai/" + searchUrl, 10000)).text();
    const links = [...new Set([...t.matchAll(pattern)].map(m => m[0].startsWith("http") ? m[0] : prefix + m[0]))].slice(0, 2);
    let n = 0;
    for (const u of links) { const c = await readPage(u); if (c && onTopic(c.title + " " + c.text, topic)) { push(c); n++; } }
    note(`${name}: ${n} found`, n > 0);
  } catch { note(`${name}: couldn't connect`, false); }
}
/* A topic is often filed under another name, and what that name looks like depends on the subject.
   One short call finds them, and each discipline's own sources are then searched for free. */
const BOOKSHELF = ["lifesci", "psychology", "wellbeing"];
const RELATED_HINTS = {
  philosophy:{ inside:'"Epistemic injustice" gives "Testimonial injustice" and "Hermeneutical injustice"', ask:"the wider position, the history of the idea, its main rival, and its central thinker", eg:'"Utilitarianism" gives "Consequentialism" and "History of utilitarianism"' },
  history:{ inside:'"Origins of the First World War" gives "Fischer thesis" and "July Crisis"', ask:"the period, the event's other names, the wider conflict or movement, and the main historical debate about it", eg:'"Fall of Rome" gives "Decline of the Roman Empire" and "Late antiquity"' },
  lifesci:{ inside:'"Complement system" gives "Classical complement pathway" and "Membrane attack complex"', ask:"the standard textbook and MeSH term, synonyms, the pathway or organ system, and the parent disease or process", eg:'"Heart attack" gives "Myocardial infarction" and "Acute coronary syndrome"' },
  physsci:{ inside:'"Hubble tension" gives "Cosmic distance ladder" and "Lambda-CDM model"', ask:"the formal name of the law or effect, the wider theory, and the related quantity or process", eg:'"Black holes" gives "Schwarzschild metric" and "General relativity"' },
  maths:{ inside:'"Basel problem" gives "Riemann zeta function" and "Fourier series"', ask:"the theorem's or object's formal name, the parent area, its generalisation, and the key related result", eg:'"Chain rule" gives "Derivative" and "Composite function"' },
  psychology:{ inside:'"Ego depletion" gives "Strength model of self-control" and "Replication crisis"', ask:"the formal name of the construct, the main theory, the clinical term, and the classic research paradigm", eg:'"Short-term memory" gives "Working memory" and "Baddeley model"' },
  wellbeing:{ inside:'"Intermittent fasting" gives "Time-restricted eating" and "Insulin resistance"', ask:"the clinical and guideline terms, the named therapy or intervention, and the underlying mechanism", eg:'"Burnout" gives "Occupational stress" and "Emotional exhaustion"' },
  socsci:{ inside:'"Minimum wage" gives "Monopsony" and "Price floor"', ask:"the formal concept, the school of thought, the wider policy area, and the classic model or thinker", eg:'"Minimum wage" gives "Labour economics" and "Monopsony"' },
  geography:{ inside:'"AMOC slowdown" gives "Thermohaline circulation" and "North Atlantic Deep Water"', ask:"the technical name of the process, the wider system, and well-known named case studies or regions", eg:'"Coastal erosion" gives "Longshore drift" and "Holderness Coast"' },
  literature:{ inside:'"The Turn of the Screw" gives "Unreliable narrator" and "Gothic fiction"', ask:"the author, the work's full title, the literary movement, and the genre or critical approach", eg:'"Hamlet" gives "Shakespearean tragedy" and "Revenge tragedy"' },
  artmedia:{ inside:'"Readymades of Marcel Duchamp" gives "Fountain (Duchamp)" and "Found object"', ask:"the artist, the movement or style, the named work, and the technique or medium", eg:'"Impressionism" gives "Claude Monet" and "En plein air"' },
  religion:{ inside:'"Synoptic problem" gives "Two-source hypothesis" and "Marcan priority"', ask:"the tradition, the sacred text, other names or spellings, and the comparable figure or practice, or the field of scholarship that studies it", eg:'"Zeus" gives "Greek mythology" and "Jupiter (mythology)"' }
};
async function relatedTerms(topic, d, key) {
  const sep = (SOURCE_PLAN[key] || []).includes("sep"), h = RELATED_HINTS[key];
  const r = await ai(relatedPrompt({ topic, d, h, sep }), { job:"quick", background:true });
  const tidy = (a, n) => [...new Set((Array.isArray(a) ? a : []).map(t => String(t).trim()).filter(t => t && norm(t) !== norm(topic)))].slice(0, n);
  const core = tidy(r.inside || r.terms, 3), around = tidy(r.around, 2).filter(t => !core.some(c => norm(c) === norm(t)));
  return { terms:[...core, ...around], core, prereqs:cleanPrereqs(r.prereqs, topic), scope:r.scope, series:r.series,
    entries:(Array.isArray(r.entries) ? r.entries : []).map(e => String(e).trim().replace(/^.*\/entries\//, "").replace(/\/$/, "")).filter(e => /^[a-z0-9-]+$/.test(e)).slice(0, 4) };
}
async function searchRelated(topic, d, key, push) {
  if (!S.ai.relatedSearch || !isReady(provCfg(S.ai.active))) return;
  let found;
  try { found = await relatedTerms(topic, d, key); } catch { return log("Related searches skipped", false); }
  const { terms, core, entries } = found, pool = [], quiet = () => {};
  // The prerequisite map comes free with this call. Bridges picked for another topic don't carry over.
  seriesFound(topic, key, found.scope, found.series); // Free: the same call says whether this is one lecture, a series or a whole field.
  if (found.prereqs?.length) { if (S.preMap?.topic !== norm(topic)) S.bridges = []; S.preMap = { topic:norm(topic), discipline:key, items:found.prereqs, at:Date.now() }; saveSession(); renderPreMap(); }
  if (!terms.length && !entries.length) return;
  S.searchTerms = { topic:norm(topic), terms, core }; saveSession();
  log(`Also searching: ${terms.join(", ")}`);
  const fits = (c, term) => c && (onTopic(`${c.title} ${c.text}`, topic) || onTopic(c.title, term));
  const add = (c, term) => { if (fits(c, term)) pool.push({ ...c, related:term }); };
  await Promise.allSettled([
    ...entries.map(async e => add(await readPage(`https://plato.stanford.edu/entries/${e}/`), terms.find(t => onTopic(e.replace(/-/g, " "), t)) || e.replace(/-/g, " "))),
    ...terms.map(async term => {
      const collect = c => add(c, term);
      // A wider heading is searched in reference works only. Papers about it are rarely about the topic.
      const inside = core.includes(term);
      await Promise.allSettled([...extraSources(key, term, collect, quiet, inside ? null : REFERENCE_ONLY), ...(BOOKSHELF.includes(key) ? [bookshelf(term, collect, quiet)] : [])]);
      try {
        const j = await (await fetchT(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(`${term} ${d.keyword.split(" ")[0]}`)}&gsrlimit=1&prop=extracts&explaintext=1&exchars=3000&format=json&origin=*`, 8000)).json();
        Object.values(j.query?.pages || {}).forEach(p => add({ badge:"WIKIPEDIA · RELATED ARTICLE", title:p.title, text:String(p.extract || "") }, term));
      } catch {}
      if (inside) (await findEvidence(`${term} ${d.keyword.split(" ")[0]}`, term)).slice(0, 1).forEach(e => add({ badge:e.badge, title:shortLabel(e.label), text:e.text, url:e.url, year:e.year, cited:e.cited }, term));
    })
  ]);
  const seen = new Set(S.cards.map(c => norm(c.title))), perTerm = {}, picks = pool.filter(c => String(c.text).length > 200).sort((a, b) => sourceTier(b.badge)[0] - sourceTier(a.badge)[0]).filter(c => {
    const k = norm(c.title); if (seen.has(k) || (perTerm[c.related] || 0) >= 2) return false; seen.add(k); perTerm[c.related] = (perTerm[c.related] || 0) + 1; return true;
  }).slice(0, 6);
  if (norm($("topic").value) !== norm(topic)) return;
  picks.forEach(c => push(c));
  log(`Related sources: ${picks.length} found`, picks.length > 0);
}
/* One very short call reads the title and opening of each source the search found, and sets aside what isn't about the topic.
   A keyword search can't tell the synoptic gospels from synoptic weather charts. Your own notes, PDFs and clippings are never screened. */
const SCREENED = /WIKIPEDIA · RELATED|DOAJ|CROSSREF|OPENALEX|EUROPE PMC|WIKISOURCE|WIKIBOOKS|STANFORD|INTERNET ENCYCLOPEDIA|^REFERENCE|STATPEARLS/;
async function screenSources(topic, d) {
  const list = S.cards.filter(c => c.checked && !c.fit && SCREENED.test(c.badge || ""));
  if (!S.ai.screen || list.length < 3 || !isReady(provCfg(S.ai.active))) return;
  let r;
  try {
    r = await ai(screenPrompt({ d, topic, list }), { job:"quick", background:true });
  } catch { return log("Relevance screen skipped", false); }
  if (norm($("topic").value) !== norm(topic)) return;
  const marks = (Array.isArray(r.sources) ? r.sources : []).map(x => [list[+x.n - 1], /^(core|side|off)$/.exec(String(x.fit).toLowerCase())?.[1]]).filter(([c, f]) => c && f);
  const off = marks.filter(([, f]) => f === "off"), left = S.cards.filter(c => c.checked).length - off.length;
  marks.forEach(([c, f]) => { c.fit = f; });
  if (left >= 2) off.forEach(([c]) => { c.checked = false; }); // Never empties the list on one call's say-so.
  renderCards(); saveSession();
  const side = marks.filter(([, f]) => f === "side").length;
  log(off.length || side ? `Relevance screen: ${off.length} off-topic source${off.length === 1 ? "" : "s"} set aside${side ? `, ${side} given less room` : ""}` : "Relevance screen: every source is on topic");
}
async function bookshelf(topic, push, note = log) {
  try {
    const j = await (await fetchT(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent('"' + topic + '" AND SRC:NBK')}&format=json&pageSize=2`, 7000)).json();
    const rs = (j.resultList?.result || []).filter(r => r.abstractText && onTopic(r.title + " " + r.abstractText, topic));
    rs.forEach(r => push({ badge:"STATPEARLS / NCBI BOOKSHELF", title:r.title, text:r.abstractText.replace(/<[^>]+>/g, "") }));
    note(`NCBI Bookshelf: ${rs.length} found`, rs.length > 0);
  } catch { note("NCBI Bookshelf: couldn't connect", false); }
}
const REFERENCE_ONLY = ["sep", "iep", "wikibooks", "mathworld"];
function extraSources(key, topic, push, note = log, only = null) {
  const pascal = topic.replace(/[^a-z0-9 ]/gi, "").split(/\s+/).map(w => w[0]?.toUpperCase() + w.slice(1)).join("");
  return (SOURCE_PLAN[key] || []).filter(k => !only || only.includes(k)).map(k => ({
    wikisource: () => wikiExtract("en.wikisource.org", "WIKISOURCE · PRIMARY TEXT", "Wikisource", topic, push, note),
    wikibooks: () => wikiExtract("en.wikibooks.org", "WIKIBOOKS · OPEN TEXTBOOK", "Wikibooks", topic, push, note),
    doaj: () => doajSearch(topic, push, note), epmc: () => epmcReviews(topic, push, note), artic: () => articSearch(topic, push, note),
    sep: () => entrySearch(`https://plato.stanford.edu/search/searcher.py?query=${encodeURIComponent(topic)}`, /(?:https?:\/\/plato\.stanford\.edu)?\/entries\/[a-z0-9-]+\//g, "https://plato.stanford.edu", "Stanford Encyclopedia", topic, push, note),
    iep: () => entrySearch(`https://iep.utm.edu/?s=${encodeURIComponent(topic)}`, /https?:\/\/iep\.utm\.edu\/[a-z0-9-]+\/?(?=[\s")\]])/g, "", "Internet Encyclopedia of Philosophy", topic, push, note),
    mathworld: async () => { const c = await readPage(`https://mathworld.wolfram.com/${pascal}.html`); if (c) { push(c); note("MathWorld: found"); } else note("MathWorld: no page", false); }
  }[k]()));
}
