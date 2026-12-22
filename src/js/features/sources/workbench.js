/* ---------- Workbench render ---------- */
function setDiscipline(k) {
  S.discipline = k; const d = DISCIPLINES[k];
  document.documentElement.style.setProperty("--hue", d.color);
  document.querySelectorAll(".dp").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
  document.querySelectorAll("#beam i").forEach(b => b.classList.toggle("on", b.dataset.k === k));
  if (S.ai) { renderLevel(); renderBudget(); }
  renderStudyHead(); $("targets").textContent = d.targets;
  saveSession();
}
function log(msg, ok = true) {
  const b = $("log"); b.hidden = false; const l = document.createElement("div"); l.className = ok ? "ok" : "no"; l.textContent = msg; b.append(l); b.scrollTop = b.scrollHeight;
}
function renderCards() {
  const on = S.cards.filter(c => c.checked).length; $("nCards").textContent = on + " selected";
  $("cards").innerHTML = S.cards.length ? S.cards.map((c, i) => `
    <div class="card ${c.checked ? "" : "off"}">
      <div class="spread"><label><input type="checkbox" data-card="${i}" ${c.checked ? "checked" : ""}>${esc(niceBadge(c.badge))}${c.retracted ? ` <span class="chip bad">Retracted</span>` : ""}${c.related ? ` <span class="chip cool">Related: ${esc(c.related)}</span>` : ""}${c.fit === "off" ? ` <span class="chip warn">Looks off-topic</span>` : c.fit === "side" ? ` <span class="chip">Only touches the topic</span>` : ""}${c.fromTopic ? ` <span class="chip">From ${esc(c.fromTopic)}</span>` : ""}</label>
        <span class="row"><button class="link" data-act="expand" data-i="${i}">Expand</button><button class="link" data-act="drop-card" data-i="${i}" aria-label="Remove source">Remove</button></span></div>
      <strong>${esc(c.title)}</strong><p class="clamp" id="cb${i}">${esc(c.text)}</p>
    </div>`).join("") : `<div class="empty">Search a topic, add a PDF, or paste notes below. You can also go straight to a lecture from the AI's own knowledge.</div>`;
  renderBudget();
}
/* Every selected source, numbered so the AI can cite and compare them. */
const sourceUrl = c => c.url || (c.doi ? `https://doi.org/${c.doi}` : /^WIKIPEDIA/.test(c.badge || "") ? `https://en.wikipedia.org/wiki/${encodeURIComponent(String(c.title).replace(/ /g, "_"))}` : "");
function packetItems() {
  const items = [], notes = $("notes").value.trim(), pins = pinNotes();
  if (notes) items.push({ label:"Your notes", text:notes });
  if (pins) items.push({ label:"Your diagram pins", text:pins });
  // 2.2: each of your own images is a source of its own, described by its caption and the labels you pinned on it.
  chosenVisuals().filter(v => v.mine && v.type === "image" && /^data:image/.test(v.url || "")).forEach(v => items.push({ label:`Your figure: ${v.caption || v.title}`, text:`A figure the student added${v.caption ? `. It shows: ${v.caption}` : `, named "${v.title}"`}.${v.pins?.length ? ` Labels the student pinned on it: ${v.pins.map(p => p.label).join("; ")}.` : ""}`, badge:"YOUR FIGURE", figure:v.url, caption:v.caption || v.title, mine:true }));
  S.cards.filter(c => c.checked).forEach(c => items.push({ label:`${c.badge}: ${c.title}`, text:c.text, badge:c.badge, year:c.year, cited:c.cited, retracted:c.retracted, url:sourceUrl(c), related:c.related, fit:c.fit, ...(c.table ? { table:c.table, title:c.title, mine:true } : {}) }));
  return items.map((it, i) => ({ ...it, id:"S" + (i + 1) }));
}
function sourceChunks(text) {
  const out = [];
  String(text).split(/\n+/).map(p => p.trim()).filter(Boolean).forEach(p => {
    if (p.length <= 900) return out.push(p);
    let cur = ""; sentences(p).forEach(x => { if (cur && cur.length + x.length > 700) { out.push(cur.trim()); cur = ""; } cur += x; }); if (cur.trim()) out.push(cur.trim());
  });
  const merged = []; out.forEach(p => { const last = merged[merged.length - 1]; if (last && last.length < 80) merged[merged.length - 1] = `${last}\n${p}`; else merged.push(p); });
  return merged;
}
const searchWords = terms => [...new Set(terms.flatMap(topicWords))].map(w => w.slice(0, Math.max(4, w.length - 3)));
const DISCOURSE = /\b(?:however|whereas|although|but|contrary|in contrast|critics?|objections?|disagree\w*|debated?|limitations?|fails? to|because|therefore|thus|hence|mechanisms?|causes?|leads? to|evidence|meta-analys\w*|trials?|found that|suggests?)\b/gi;
const CITED = /\([A-Z][\w'-]+(?: et al\.?)?,? \d{4}\)|\d+(?:\.\d+)?%|\[\d+\]/g;
const BOILER = /^(?:title:|url source|published time|markdown content|doi|retrieved|this article is about|for other uses|jump to|from wikipedia)/i;
/* BM25-style scoring: rare words count more, repeats count less, long paragraphs aren't favoured.
   Paragraphs that argue, explain a mechanism or cite evidence get up to 65% more. The opening gets 30% more unless it's page clutter. */
function bestPassages(text, share, topic, extra = [], chosen = null, core = []) {
  const parts = sourceChunks(text), toks = parts.map(p => norm(p).split(" ").map(stem2));
  // Named parts of the topic count as much as the topic's own words, so "thermohaline" finds what "overturning" misses. Wider headings count half.
  const main = [...new Set([...stemsOf([topic]), ...stemsOf(core)])], other = stemsOf(extra).filter(w => !main.includes(w)), query = [...main.map(w => [w, 3]), ...other.map(w => [w, 1.5])];
  const count = (i, w) => toks[i].reduce((a, x) => a + (x.startsWith(w) ? 1 : 0), 0), avg = toks.reduce((a, t) => a + t.length, 0) / Math.max(1, toks.length);
  const hits = parts.map((p, i) => query.map(([w]) => count(i, w))), df = query.map((q, j) => hits.filter(h => h[j]).length);
  // For formal and tool topics, worked examples are what the lecture most needs, and they rarely repeat the topic's own words,
  // so they get a boost and a small floor instead of being cut for scoring low on topic words.
  const applied = likelyApplied(topic), worked = parts.map(p => Math.max(applied ? workedScore(p) : 0, caseScore(p, S.discipline)));
  const boost = parts.map((p, i) => (1 + Math.min(.45, (p.match(DISCOURSE) || []).length * .15) + Math.min(.2, (p.match(CITED) || []).length * .1) + worked[i]) * (i === 0 ? (BOILER.test(p.trim()) ? .2 : 1.3) : 1));
  const used = query.map(() => 0), keep = new Set(); let room = share;
  const take = i => { keep.add(i); room -= parts[i].length + 7; hits[i].forEach((n, j) => { if (n) used[j]++; }); };
  (chosen ? [...chosen] : []).forEach(i => { if (parts[i] && !keep.has(i) && parts[i].length <= room) take(i); });
  for (;;) {
    let best = -1, top = 0;
    parts.forEach((p, i) => {
      if (keep.has(i) || p.length > room) return;
      const norm1 = 1.2 * (.25 + .75 * toks[i].length / avg);
      const score = (worked[i] ? .4 * worked[i] : 0) + boost[i] * hits[i].reduce((a, n, j) => a + query[j][1] * Math.log(1 + parts.length / (1 + df[j])) * (n * 2.2 / (n + norm1)) * .6 ** used[j], 0);
      if (score > top) { top = score; best = i; }
    });
    if (best < 0) break; take(best);
  }
  if (!keep.has(0) && parts[0] && !BOILER.test(parts[0].trim()) && parts[0].length <= room) take(0); // Spare room goes to the opening first.
  for (let i = 0; i < parts.length; i++) if (!keep.has(i) && parts[i].length <= room && room > 0) take(i);
  const order = [...keep].sort((a, b) => a - b);
  return order.map((i, n) => (n && i !== order[n - 1] + 1 ? "[…]\n\n" : "") + parts[i]).join("\n\n");
}
/* Shares the budget fairly: short sources stay whole and their spare room goes to long ones, so no source is cut out. */
/* Trust decides each source's share, so strong long sources aren't starved by weak short ones.
   Every source keeps at least 600 characters, and a source shorter than its share is sent whole. */
const SURVEY = /WIKIPEDIA · (?:OVERVIEW|DETAILED)|STANFORD|INTERNET ENCYCLOPEDIA|STATPEARLS|WIKIBOOKS|PDF|Your notes/;
function fitItems(items, budget, picks = {}) {
  const topic = $("topic")?.value.trim() || "", mine = S.searchTerms?.topic === norm(topic), extra = mine ? S.searchTerms.terms : [], core = mine ? S.searchTerms.core || [] : [];
  // Trust sets the share. Reference works that survey the whole topic get more room than a single paper's abstract, and a source that only touches the topic gets less.
  const w = Object.fromEntries(items.map(it => [it.id, Math.max(10, scoreSource(it, S.discipline).score) * (SURVEY.test(it.badge || it.label || "") ? 1.6 : 1) * (it.fit === "side" || it.fit === "off" ? .5 : 1)])), floor = Math.min(600, Math.floor(budget / Math.max(1, items.length)));
  const share = {}; let left = budget, open = [...items];
  while (open.length) {
    const total = open.reduce((a, it) => a + w[it.id], 0), fits = open.filter(it => it.text.length <= Math.max(floor, left * w[it.id] / total));
    if (!fits.length) { open.forEach(it => { share[it.id] = Math.max(floor, Math.floor(left * w[it.id] / total)); }); break; }
    fits.forEach(it => { share[it.id] = it.text.length; left -= it.text.length; }); open = open.filter(it => !fits.includes(it));
  }
  return items.map(it => { const sh = share[it.id] ?? it.text.length; return { ...it, full:it.text, text:it.text.length <= sh ? it.text : bestPassages(it.text, sh, topic, it.related ? [...extra, it.related] : extra, picks[it.id], core).slice(0, sh) }; });
}
/* Up to 40 passages to offer the AI: ones naming the topic first, then an even spread, so the end of a long source is included. */
function passageList(text, topic) {
  const parts = sourceChunks(text).map((p, n) => [p, n]); if (parts.length <= 40) return parts;
  const words = searchWords([topic, ...(S.searchTerms?.terms || [])]), named = parts.filter(([p]) => { const t = norm(p); return words.some(w => t.includes(w)); }).slice(0, 30), rest = parts.filter(x => !named.includes(x)), step = rest.length / Math.max(1, 40 - named.length);
  const spread = Array.from({ length:40 - named.length }, (_, i) => rest[Math.floor(i * step)]).filter(Boolean);
  return [...named, ...spread].sort((a, b) => a[1] - b[1]);
}
/* Optional: one short call that reads a list of each long source's passages and picks the useful ones. */
async function choosePassages(topic) {
  const items = packetItems(), share = +S.ai.budget / Math.max(1, items.length), long = items.filter(i => i.text.length > share);
  if (!S.ai.aiPassages || !long.length || !isReady(provCfg(S.ai.active))) return {};
  try {
    const r = await ai(passagesPrompt({ topic, long }), { job:"quick" }), picks = {};
    long.forEach(i => { if (Array.isArray(r[i.id])) picks[i.id] = r[i.id].map(n => +n - 1).filter(n => Number.isInteger(n) && n >= 0).slice(0, 8); });
    return picks;
  } catch { return {}; } // Keyword scoring still works without it.
}
const packet = (budget = +S.ai.budget) => fitItems(packetItems(), budget).map(i => `[${i.id} · ${i.label}]\n${i.text}`).join("\n\n====\n\n");
function renderBudget() {
  const items = packetItems(), n = items.reduce((a, i) => a + i.text.length, 0), b = +S.ai.budget;
  $("budgetLine").textContent = !items.length ? "No sources selected. PRISM can teach this from the AI's own knowledge." : n > b
    ? `${items.length} sources, ${n.toLocaleString()} characters. Their most relevant passages are sent, up to ${b.toLocaleString()}. You can change this in Settings.`
    : `${items.length} source${items.length > 1 ? "s" : ""}, ${n.toLocaleString()} of ${b.toLocaleString()} characters`;
  const lecSt = lectureState(), sideName = $("topic").value.trim();
  $("lecBtn").textContent = lecSt === "fresh" ? "Open your lecture" : lecSt === "other" ? `Build lecture on ${sideName}` : items.length ? `Build lecture from ${items.length} source${items.length === 1 ? "" : "s"}` : "Build lecture from AI knowledge";
  renderLecture();
}
/* Search only suggests visuals. Only ticked ones are saved or used. */
const chosenVisuals = () => S.visuals.filter(v => v.sel);
function renderGallery() {
  const n = S.visuals.length, picked = chosenVisuals().length;
  $("nMedia").textContent = n ? `${picked} of ${n} selected` : "";
  $("mediaBulk").hidden = n < 2;
  $("gallery").innerHTML = n ? S.visuals.map((m, i) => {
    const media = m.type === "image" ? `<img src="${esc(m.url)}" alt="" loading="lazy">` : m.thumb ? `<img class="cover" src="${esc(m.thumb)}" alt="" loading="lazy">` : `<span class="ph">Video</span>`;
    const meta = [m.by, m.from !== "YouTube" ? m.from : "", m.license].filter(Boolean).join(", ");
    return `<div class="thumb-w ${m.sel ? "sel" : ""}">
      <button class="thumb" data-act="${m.type === "image" ? "pinboard" : "yt"}" data-i="${i}" title="${esc(m.title)}">${m.type !== "image" ? `<span class="play" aria-hidden="true"></span>` : ""}${m.secs ? `<span class="len">${fmtLen(m.secs)}</span>` : ""}${m.pins?.length ? `<span class="c">${m.pins.length} pin${m.pins.length > 1 ? "s" : ""}</span>` : ""}${media}<span class="t">${esc(m.title)}</span></button>
      ${m.caption ? `<span class="small">${esc(m.caption.slice(0, 160))}</span>` : ""}
      ${meta ? `<span class="by">${m.link ? `<a href="${esc(safeUrl(m.link))}" target="_blank" rel="noopener">${esc(meta)}</a>` : esc(meta)}</span>` : ""}
      ${m.trusted ? `<span class="chip good">Known educational channel</span>` : ""}
      <div class="thumb-bar"><label class="small"><input type="checkbox" data-vis="${i}" ${m.sel ? "checked" : ""} aria-label="Use ${esc(m.title)}"> Use</label><button class="link" data-act="vis-del" data-i="${i}" aria-label="Remove ${esc(m.title)}">Remove</button></div>
    </div>`; }).join("") : `<div class="empty" style="grid-column:1/-1">Search above, or find sources for a topic, to see diagrams and videos here.</div>`;
  renderBudget();
}
/* Confidence on each step, so PRISM can tell whether you know when you know. */
const CONF = [[50, "Guessing"], [75, "Fairly sure"], [95, "Certain"]];
const confChips = (k, i, v) => `<div class="conf-pick" role="group" aria-label="How sure are you?"><span class="small muted">How sure are you?</span>${CONF.map(([n, t]) => `<button class="chipbtn" data-act="conf-pick" data-k="${k}" data-i="${i}" data-v="${n}" aria-pressed="${v === n}">${t}</button>`).join("")}</div>`;
function logMeta(items, topic, discipline) {
  const rows = items.filter(x => x.conf).map(x => ({ at:Date.now(), id:uid(), topic, discipline, conf:x.conf, score:Math.round(x.score) })); if (!rows.length) return;
  save("prism_metacog", [...rows, ...load("prism_metacog", [])].slice(0, 600));
}
function metaStats(rows) {
  const n = rows.length, mean = f => rows.reduce((a, r) => a + f(r), 0) / n, bias = mean(r => r.conf) - mean(r => r.score), brier = mean(r => ((r.conf - r.score) / 100) ** 2);
  const pos = rows.filter(r => r.score >= 60).map(r => r.conf), neg = rows.filter(r => r.score < 60).map(r => r.conf);
  let auc = null; if (pos.length && neg.length) { let w = 0; pos.forEach(p => neg.forEach(q => { w += p > q ? 1 : p === q ? .5 : 0; })); auc = w / (pos.length * neg.length); }
  return { n, bias, brier, auc, bins:CONF.map(([c, t]) => { const b = rows.filter(r => r.conf === c); return { t, c, n:b.length, score:b.length ? b.reduce((a, r) => a + r.score, 0) / b.length : null }; }) };
}
function metaHtml() {
  const rows = load("prism_metacog", []);
  if (rows.length < 8) return `<div class="item"><strong>How well you know what you know</strong><p class="small muted">Tap how sure you are on workout steps and exam parts before answering. After 8 ratings, this shows whether your confidence predicts your results. ${rows.length ? `You have ${rows.length} so far.` : ""}</p></div>`;
  const m = metaStats(rows), side = m.bias > 5 ? "overconfident" : m.bias < -5 ? "underconfident" : "about right";
  const byDisc = Object.entries(rows.reduce((a, r) => ((a[r.discipline] ||= []).push(r), a), {})).map(([k, v]) => [k, v.length, metaStats(v).bias]).filter(([, n, b]) => n >= 5 && b > 15);
  return `<div class="item stack"><strong>How well you know what you know</strong>
    <div class="tiles"><div class="tile"><b>${m.bias > 0 ? "+" : ""}${Math.round(m.bias)}</b><span>Confidence bias, ${side}</span></div><div class="tile"><b>${m.auc === null ? "–" : m.auc.toFixed(2)}</b><span>Self-awareness (0.5 is chance, 1 is perfect)</span></div><div class="tile"><b>${m.brier.toFixed(2)}</b><span>Brier score, lower is better</span></div></div>
    <p class="small muted">Bias is how far your confidence runs above or below your scores. Self-awareness is how often you're more confident on answers you get right than on ones you get wrong, whatever your bias.</p>
    <div class="list">${m.bins.filter(b => b.n).map(b => `<div class="spread small"><span>When you said <b>${b.t}</b> (${b.c}%)</span><span>you scored ${Math.round(b.score)}% on average, ${b.n} time${b.n === 1 ? "" : "s"}</span></div>`).join("")}</div>
    ${byDisc.length ? `<p class="small sample-tag">Overconfident in ${byDisc.map(([k, , b]) => `${esc(k)} (+${Math.round(b)})`).join(", ")}.</p>` : ""}</div>`;
}
function renderCartridge() {
  const box = $("cartridge");
  $("workPanel").classList.toggle("has-work", !!S.cartridge); $("cfgToggle").hidden = !S.cartridge; $("config").classList.remove("open");
  if (!S.cartridge) {
    box.innerHTML = `<div class="empty">Your three-step workout appears here. Find sources, pick a mode, then generate.</div>`;
    return;
  }
  const conf = S.answers.conf ?? 70;
  box.innerHTML = (S.isSample ? `<p class="small sample-tag">Sample workout, written in advance. Connect an AI to have your answers graded.</p>` : "")
    + (S.quality ? `<p class="small sample-tag">${esc(S.quality)}</p>` : "")
    + S.cartridge.map((c, i) => `
    <div class="step">
      <h3><span class="num">${i + 1}</span>${esc(c.stepTitle)}</h3>
      ${c.sourceEvidence ? `<p class="evid">${S.lecture?.aiOnly ? "From the lecture" : "From your sources"}: “${esc(c.sourceEvidence)}”</p>` : ""}
      ${c.scenarioOrFlawedText ? `<div class="scn">${esc(c.scenarioOrFlawedText)}</div>` : ""}
      <p class="q">${esc(c.question)}</p>
      ${S.isSample ? "" : confChips("wc", i, c.conf)}
      <div class="hints"><details><summary>Hint 1</summary><p>${esc(c.hint1)}</p></details><details><summary>Hint 2</summary><p>${esc(c.hint2)}</p></details></div>
      <div id="note-${i}">${c.flagged && typeOf(c) === "text" ? `<p class="small sample-tag">${esc(c.flagNote || "Flagged, so this won't count.")}</p>` : ""}</div>
      ${typeOf(c) === "text" ? `<textarea id="ans-${i}" data-ans="${i}" rows="4" aria-label="Your answer to step ${i + 1}" placeholder="Your answer">${esc(S.answers[i] || "")}</textarea>` : `<div class="wg" id="wg-${i}">${widgetHtml(c, i)}</div>`}
    </div>`).join("")
    + `<div class="conf"><label class="small" for="conf"><b>How confident are you in these answers?</b></label><output id="confOut">${conf}%</output><input id="conf" type="range" min="0" max="100" step="5" value="${conf}"></div>
       <button class="btn primary big" id="evalBtn" data-act="evaluate">Grade my answers</button>`;
}

