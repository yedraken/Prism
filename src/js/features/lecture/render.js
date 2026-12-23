/* ---------- Review cards: every card stands alone and links back to its lecture and source ---------- */
const VAGUE_CARD = /\b(the|these|those) (sources?|lecture|author|text|passage|article|above)\b|\bthis (topic|concept|idea|lecture|source|section|text|issue|point)\b|\bwhy do sources disagree\b/i;
const shortLabel = t => String(t || "").replace(/^[^:]*:\s*/, "") || String(t || "");
function cardFrom(l, c, kind) {
  const src = (l.sourceList || []).find(x => x.id === c.source);
  const verified = src && c.quote && (!l.source || quoteFound(c.quote, l.source));
  return { fromAI:!!l.sections?.[+c.section - 1]?.fromAI, kind, topic:l.topic, disciplineName:DISCIPLINES[l.discipline || S.discipline].name, scenario:String(c.front || "").trim(), expertKey:String(c.back || "").trim(), lectureTitle:l.title || l.topic, packKey:`${l.discipline || S.discipline}|${norm(l.topic)}`, section:+c.section || null, sourceLabel:verified ? shortLabel(src.label) : "", quote:verified ? c.quote : "" };
}
function disputeCard(l, c) {
  if (!Array.isArray(c.positions) || c.positions.length < 2 || !c.why) return null;
  const name = p => shortLabel((l.sourceList || []).find(x => x.id === p.sources?.[0])?.label) || p.sources?.[0] || "One source", [a, b] = c.positions;
  return { kind:"dispute", topic:l.topic, disciplineName:DISCIPLINES[l.discipline || S.discipline].name, scenario:`On ${c.issue} in ${l.topic}: "${name(a)}" says ${a.claim}, while "${name(b)}" says ${b.claim}. Why do they differ?`, expertKey:`${c.why} Status: ${c.verdict}.`, lectureTitle:l.title || l.topic, packKey:`${l.discipline || S.discipline}|${norm(l.topic)}`, section:+c.section || null, sourceLabel:name(a), quote:a.quote || "" };
}
/* Vague cards are dropped here, without another AI call. */
function lectureCards(l) {
  const good = (list, kind) => (Array.isArray(list) ? list : []).map(c => cardFrom(l, c, kind)).filter(c => c.scenario.length > 12 && c.expertKey && !VAGUE_CARD.test(c.scenario));
  return { fact:good(l.flashcards, "fact"), card:good(l.reviewCards, "card"), dispute:(l.conflicts || []).map(c => disputeCard(l, c)).filter(Boolean), link:diagramCards(l) };
}
function renderCardPicker() {
  const l = S.lecture, g = lectureCards(l), all = [...g.fact, ...g.card, ...g.dispute, ...g.link], have = new Set(queue().map(q => norm(q.scenario)));
  S.cardList = all;
  const row = (c, i) => `<label class="ex-topic ${have.has(norm(c.scenario)) ? "off" : ""}"><input type="checkbox" data-pick="${i}" ${have.has(norm(c.scenario)) ? "disabled" : "checked"}><span><b class="small">${esc(c.scenario)}</b><br><span class="small muted">${esc(c.expertKey)}</span></span></label>`;
  const block = (t, list) => list.length ? `<div class="stack" style="gap:5px"><h3>${t}</h3>${list.map(c => row(c, all.indexOf(c))).join("")}</div>` : "";
  $("cardPick").innerHTML = `${g.fact.length ? "" : `<div class="row"><button class="btn" data-act="make-facts">Make one-fact flashcards (1 AI call)</button></div>`}${block("One-fact flashcards", g.fact)}${block("Understanding questions", g.card)}${block("Disagreements", g.dispute)}${block("Links from the diagrams", g.link)}${all.length ? "" : `<p class="empty">No cards were generated for this lecture yet.</p>`}`;
}
/* Older review cards only had a vague question, so rebuild them from the saved disagreement. */
function upgradeOldCards() {
  const q = queue(), saved = claims(); let n = 0;
  q.forEach(c => {
    const m = /^Why do sources disagree on this: (.*)\?$/.exec(c.scenario || ""); if (!m) return;
    const hit = saved.find(x => norm(x.issue) === norm(m[1]) && norm(x.topic) === norm(c.topic)), sides = hit?.sides || [];
    c.scenario = sides.length > 1 ? `On ${m[1]} in ${c.topic}: one source says ${sides[0]}, another says ${sides[1]}. Why do they differ?` : `In ${c.topic}, why is ${m[1]} disputed?`; n++;
  });
  const keys = Object.fromEntries(Object.entries(DISCIPLINES).map(([k, d]) => [d.name, k]));
  q.forEach(c => { if (!c.packKey && keys[c.disciplineName] && !/^Exam/.test(c.lectureTitle || "")) { c.packKey = `${keys[c.disciplineName]}|${norm(c.topic)}`; c.lectureTitle ||= c.topic; n++; } });
  if (n) save("prism_spaced_queue", q);
}

/* Reads one field's values out of JSON that is still arriving, including the one being written now.
   One pass with no backtracking. The pattern this replaces could overflow Firefox's stack on a long lecture. */
function liveFields(text, name) {
  const out = [], key = `"${name}"`; let at = 0; text = fixEscapes(text);
  for (;;) {
    let i = text.indexOf(key, at); if (i < 0) break; i += key.length;
    while (text[i] === " " || text[i] === "\n") i++;
    if (text[i] !== ":") { at = i; continue; }
    i++; while (text[i] === " " || text[i] === "\n") i++;
    if (text[i] !== '"') { at = i; continue; }
    let s = "", j = i + 1;
    for (; j < text.length && text[j] !== '"'; j++) {
      if (text[j] !== "\\") { s += text[j]; continue; }
      const c = text[++j]; if (c === undefined) break;
      if (c === "u") { s += String.fromCharCode(parseInt(text.slice(j + 1, j + 5), 16) || 32); j += 4; }
      else s += c === "n" ? "\n" : "tr".includes(c) ? " " : c; // Line breaks matter to lists, tables and diagrams.
    }
    out.push(s); at = j + 1;
  }
  return out;
}
/* Live preview while the lecture is written, built from the JSON received so far. */
function liveLecture(text) {
  const now = Date.now(); if (!S.liveOn || now - (S.liveAt || 0) < 250) return; S.liveAt = now;
  const fields = name => liveFields(text, name);
  const heads = fields("heading"), teach = fields("teaching");
  $("lectureView").innerHTML = `<div class="stack lec"><p class="small muted">Writing your lecture…</p><h3 class="lec-title">${esc(fields("title")[0] || "")}</h3><p class="lead">${esc(fields("overview")[0] || "")}</p>${heads.map((h, i) => `<div class="stack lec-block"><h3>${esc(h)}</h3><p>${esc(teach[i] || "")}</p></div>`).join("")}</div>`;
  S.lecKey = null;
}
/* ---------- Prerequisites: stored locally, so you're never asked twice ---------- */
const knownMap = () => load("prism_known", {});
function prereqState(p) {
  const k = knownMap()[norm(p.concept)]; if (k === "failed" || k === "suspect") return "gap"; if (k === "passed" || k === "implied") return "known"; if (k) return k;
  const studied = kg().nodes.some(n => !isStub(n) && norm(n.data.label) === norm(p.concept));
  return studied ? "known" : "";
}
const prereqGaps = () => (S.lecture?.prerequisites || []).filter(p => p.essential && prereqState(p) === "gap");
function bigPictureBlock(l) {
  if (!l.bigPicture && !l.unlocks?.length) return "";
  return `<div class="stack lec-block"><h3>The bigger picture</h3>${l.bigPicture ? `<p>${esc(l.bigPicture)}</p>` : ""}${l.unlocks?.length ? `<p class="small muted">This prepares you for:</p><div class="row">${l.unlocks.map(u => `<button class="btn" data-act="study-topic" data-t="${esc(u)}">${esc(u)}</button>`).join("")}</div>` : ""}</div>`;
}
/* Saves where you are, so stepping back to a prerequisite never loses your place. */
async function startTopic(t) {
  try { const p = await packSave(!!S.lecture); S.returnKey = p.key; } catch {}
  $("topic").value = t; S.cards = []; S.visuals = []; S.lecture = null; S.cartridge = null; S.cartFor = null; S.answers = []; S.quality = ""; S.lecKey = null; S.sideTopic = t; $("notes").value = ""; renderStudyHead();
  renderCards(); renderGallery(); renderCartridge(); renderLecture(); renderReturn(); setPane("sources"); setView("lecture"); saveSession();
  busy($("fetchBtn"), "Searching…", fetchSources);
}
async function renderReturn() {
  const b = $("returnBtn"), p = S.returnKey && (await packs()).find(x => x.key === S.returnKey);
  b.hidden = !p; if (p) b.textContent = `Back to ${p.topic}`;
}

/* Simplified versions are stored on the lecture, so each costs at most one call. */
function teachHtml(x, i) {
  const lvl = x.simpleView || 0, simple = lvl && x.simple?.[lvl];
  const body = simple ? `<p class="small muted">${lvl === 1 ? "Plain English version" : "Simplest version"}. Use it as a way in, then return to the original, which has the detail you'll need for the next stage.</p><p>${esc(simple.text)}</p>${simple.analogy ? `<p class="scn-box small"><b>Think of it like this.</b> ${esc(simple.analogy)}</p>` : ""}` : `<p>${secOpen(i) ? [...(x.claimIssues || []), ...(x.flips || [])].reduce((h, c) => h.replace(esc(c.claim), `<mark>${esc(c.claim)}</mark>`), esc(x.teaching)) : esc(x.teaching)}${refMarks(S.lecture, x.sources, i)}</p>${verifyHtml(x, i)}`;
  const mine = x.pitfall?.mistake && mistakes().some(m => !m.fixed && topicWords(m.concept).length && onTopic(`${x.pitfall.mistake} ${x.pitfall.correct} ${x.heading}`, m.concept));
  const pit = x.pitfall?.mistake ? `<details class="pitfall"${x.pitOpen ? " open" : ""}><summary>Where most people go wrong${mine ? ` <span class="chip warn">You've slipped here too</span>` : ""}</summary><p class="small"><b>${esc(x.pitfall.mistake)}</b></p><p class="small"><b>Why it's tempting.</b> ${esc(x.pitfall.why)}</p><p class="small"><b>What's actually true.</b> ${esc(x.pitfall.correct)}</p><p class="small muted">From the AI's general knowledge, not your sources.</p></details>`
    : `<button class="link" data-act="pitfall" data-i="${i}">Where do people go wrong here?</button>`;
  const btn = lvl === 0 ? `<button class="link" data-act="simplify" data-i="${i}" data-l="1">Simplify</button>`
    : `${lvl < 2 ? `<button class="link" data-act="simplify" data-i="${i}" data-l="2">Simpler still</button>` : ""}<button class="link" data-act="simplify" data-i="${i}" data-l="0">Show original</button>`;
  return `<div class="stack" style="gap:6px">${body}${x.flagNote ? `<p class="scn-box small"><b>${x.flagVerdict === "wrong" ? "Correction" : x.flagVerdict === "correct" ? "Checked and looks right" : x.flagVerdict === "flagged" ? "Flagged" : "Unclear"}.</b> ${esc(x.flagNote)}</p>` : ""}<div class="row">${btn}${x.diagram || x.bridge ? "" : `<button class="link" data-act="dg-draw" data-i="${i}">Draw a diagram</button>`}<button class="link" data-act="sec-visuals" data-i="${i}">Find visuals</button><button class="link flag" data-act="flag" data-k="section" data-i="${i}">Looks wrong?</button>${x.added ? `<button class="link flag" data-act="gap-undo" data-id="${esc(x.added)}">Remove this addition</button>` : ""}</div>${pit}</div>`;
}
const refreshTeach = i => { $("teach-" + i).innerHTML = teachHtml(S.lecture.sections[i], i); saveSession(); packRefresh(); };
function setView(v) {
  S.view = v; $("lectureView").hidden = v !== "lecture"; $("workoutView").hidden = v !== "workout"; $("challengeView").hidden = v !== "exam"; $("socraticView").hidden = v !== "socratic"; if (v === "exam" && S.tab === "workbench") renderExam(); if (v === "socratic") renderSocratic();
  document.querySelectorAll("#workTabs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v));
  saveSession();
}
/* The first section whose check question is still unanswered. Sections after it stay hidden. */
const gateAt = l => { if (!S.ai.gate || l.ungated || S.liveOn) return Infinity; const i = (l.sections || []).findIndex(x => x.check?.question && !x.checkResult && !x.noGate); /* A sub-lecture added later never hides the rest. */ return i < 0 ? Infinity : i; };
function renderLecture() {
  const box = $("lectureView"), l = S.lecture;
  if (l && !l.idsClean) { scrubIds(l); l.idsClean = true; } // Lectures saved before references moved to the end.
  if (S.liveOn) return;
  const state = lectureState(), key = l ? `${l.id}|${l.sig}|${state}|${state === "other" ? $("topic").value : ""}` : "none";
  if (S.lecKey === key) return; // Keeps typed checkpoint answers while you edit sources.
  S.lecKey = key;
  if (!l) { box.innerHTML = `<div class="empty">Add your sources, then build a lecture. The AI collates them, cross-checks them and teaches you the whole topic before your workout.</div>`; return; }
  const known = new Set((l.sourceList || []).map(x => x.id));
  const cite = (ids, x) => { if (x?.fromAI) return `<span class="chip warn">AI knowledge, not your sources · ${esc(x.confidence || "unrated")} confidence</span>`; if (l.aiOnly) return `<span class="chip ${x?.confidence === "high" ? "cool" : "warn"}">AI knowledge · ${esc(x?.confidence || "unrated")} confidence</span>`; const u = [...new Set(ids || [])].filter(i => known.has(i)), n = u.filter(i => { const c = (l.sourceList || []).find(s => s.id === i)?.copyOf; return !c || !u.includes(c); }).length; return `<span class="chip ${n > 1 ? "good" : "warn"}">${n > 1 ? `${n} independent sources` : u.length ? "One source" : "No source cited"}</span>`; };
  const list = (t, a, f) => a?.length ? `<div class="stack lec-block"><h3>${t}</h3>${a.map(f).join("")}</div>` : "";
  box.innerHTML = `${state === "other" ? `<div class="scn-box small"><b>You're viewing your lecture on ${esc(l.topic)}.</b> Your sidebar has moved to ${esc($("topic").value.trim())}, and nothing from there is mixed in. <button class="link" data-act="lecture-build">Build lecture on ${esc($("topic").value.trim())}</button></div>` : state === "changed" ? `<p class="small sample-tag">Your sources have changed since this lecture was built.</p>` : ""}
    <div class="stack lec">
      <div class="spread"><h3 class="lec-title">${esc(l.title || l.topic)}</h3><span class="row"><button class="link" data-act="lec-listen">${speech.viva ? "Stop listening" : "Listen and answer aloud"}</button>${(l.conflicts || []).some(c => c.positions?.length > 1) || l.debates?.length ? `<button class="link" data-act="seminar">${speech.viva && S.seminar ? "Stop the debate" : "Debate the disputes aloud"}</button>` : ""}</span></div>${seriesBarHtml(l)}${levelBar(l)}<p class="lead">${esc(l.overview)}</p>${coreBlock(l)}
      ${l.conflicts?.length ? `<button class="banner" data-act="to-disputes"><b>${l.conflicts.length} disagreement${l.conflicts.length > 1 ? "s" : ""} between your sources.</b> See what differs and why</button>` : ""}
      ${l.aiOnly ? `<p class="scn-box small"><b>Built from the AI's own knowledge.</b> There were no sources to cross-check this against, so it may contain errors. Add sources and rebuild to check it.</p>` : ""}
      ${priorHtml(l)}
      <div id="lecVerify">${verifyLine(l)}</div>${l.fixable?.length ? `<div class="small muted fixnote"><span>◐ The automatic checks suggest ${l.fixable.length === 1 ? "one improvement" : `${l.fixable.length} improvements`}: ${esc(l.fixable.map(x => x.replace(/\s*Not yet used:.*$/, "").split(/(?<=\.)\s/)[0]).join(" "))}</span> <button class="link" data-act="lec-fix">Rewrite to fix (1 call, about a minute)</button> <button class="link" data-act="lec-fix-ok">Fine as it is</button></div>` : ""}${(more => more ? `<details class="checks-more small"${S.checksOpen === l.id ? " open" : ""}><summary>More checks on this lecture</summary><div class="stack" style="gap:8px">${more}</div></details>` : "")(summaryIssuesHtml(l) + (u => u.length ? `<p class="small sample-tag">Not spelled out in this lecture: ${esc(u.join(", "))}. Key terms or Simplify can explain ${u.length === 1 ? "it" : "them"}.</p>` : "")(undefinedTerms(l.sections, l.topic)))}
      ${topicMapHtml(l)}
      ${modeLine(l)}
      ${l.breadth?.length ? `<div class="lec-block stack"><h3>The breadth of the topic</h3><div class="breadth">${l.breadth.map(b => `<div><b>${esc(b.angle)}</b><span class="small muted">${esc(b.why)}</span></div>`).join("")}</div></div>` : ""}
      ${secOrder(l).map(i => { const x = l.sections[i], hide = gateAt(l) < i && !x.noGate; return `<div class="stack lec-block ${hide ? "gated" : ""}${x.bridge ? " bridge" : ""}" ${hide ? `aria-hidden="true"` : ""}>${gateAt(l) === i - 1 && !x.noGate ? `<div class="gate-cover"><p class="small"><b>Answer the check question above to carry on.</b> Trying to recall it first makes it stick.</p><button class="link" data-act="ungate">Show the whole lecture</button></div>` : ""}<div class="spread"><h3><span class="num">${x.bridge ? "F" : i + 1}</span>${esc(x.heading)}</h3><span class="row">${(l.conflicts || []).some(c => +c.section === i + 1) ? `<span class="chip warn">Disputed</span>` : ""}${cite(x.sources, x)}${secPill(x, i)}</span></div><div id="teach-${i}">${teachHtml(x, i)}</div>${ownHtml(l, x)}${diagramHtml(x, i)}${x.show && l.own?.[x.show] ? "" : sectionFigureHtml(x)}${workedHtml(x, topicMode(l))}${missingBgHtml(l, i)}${x.check?.question && x.checkResult ? `<div class="checkpt" id="chk-${i}"><p class="small"><b>${x.checkResult === "got" ? "Got it." : "Added to your review."}</b> ${esc(x.check.answer)}</p></div>` : x.check?.question ? `<div class="checkpt" id="chk-${i}"><b>Check your understanding.</b> ${esc(x.check.question)}
        <textarea rows="2" id="chk-in-${i}" aria-label="Your answer"></textarea>
        <div class="row"><button class="btn" data-act="chk-show" data-i="${i}">Show the answer</button></div>
        <div class="stack" id="chk-a-${i}" hidden><p class="small">${esc(x.check.answer)}</p><div class="row"><button class="btn" data-act="chk-grade" data-i="${i}" data-ok="0">Missed it</button><button class="btn primary" data-act="chk-grade" data-i="${i}" data-ok="1">Got it</button></div></div></div>` : ""}</div>`; }).join("")}
      ${l.workedExample ? `<div class="scn-box"><b>Worked example.</b> ${esc(l.workedExample)}</div>` : ""}
      ${disputesHtml(l)}
      ${list("Debates among experts", l.debates, x => `<div class="stack" style="gap:2px"><strong>${esc(x.issue)}</strong><p class="small">${esc(x.summary)}</p></div>`)}
      ${l.aiOnly ? list("Check these yourself", l.gaps, g => `<p class="small">${esc(g)}</p>`) : gapsHtml(l)}
      ${list("Key terms", l.keyTerms, k => `<p class="small"><b>${esc(k.term)}.</b> ${esc(k.meaning)}</p>`)}
      ${list("Remember", l.mustRemember, m => `<p class="small">${esc(m)}</p>`)}
      ${seriesNextHtml(l)}
      ${l.series ? "" : `<p class="small muted">Read it and practised it? <button class="link" data-act="view" data-v="exam">Sit a timed exam on this lecture</button></p>`}
      ${bigPictureBlock(l)}
      ${referencesHtml(l)}
      <div class="row"><button class="btn primary" data-act="to-workout">Start the workout</button>${state === "other" ? "" : `<button class="btn" id="lecRebuild" data-act="lecture-build">Rebuild lecture</button>`}<button class="btn" data-act="compare">Compare with another model</button><button class="btn" data-act="pack-save" data-lec="1">Save for offline</button><button class="btn" data-act="lecture-vault">Save to Vault</button><button class="btn" data-act="cards-open">Choose review cards</button></div>
    </div>`;
}

/* ---------- Pins ---------- */
function pinNotes() {
  return chosenVisuals().filter(v => v.pins?.length && !(v.mine && /^data:image/.test(v.url || ""))) /* Your own images carry their pins in their own source. */.map(v => `Diagram "${v.title}": ` + v.pins.map((p, i) => `Pin ${i + 1}: ${p.label}`).join(" | ")).join("\n");
}
function renderPins() {
  const m = S.visuals[S.pinIdx]; if (!m) return;
  const marks = m.pins.map((p, i) => `<div class="pin" style="left:${+p.x}%;top:${+p.y}%">${i + 1}</div>`);
  if (S.pinPending) marks.push(`<div class="pin new" style="left:${S.pinPending.x}%;top:${S.pinPending.y}%">${m.pins.length + 1}</div>`);
  $("pinMarks").innerHTML = marks.join("");
  $("pinList").innerHTML = m.pins.length ? m.pins.map((p, i) => `<div class="pin-row"><b>${i + 1}</b><span class="${S.pinHide ? "blur" : ""}">${esc(p.label)}</span><button class="link" data-act="pin-del" data-i="${i}" aria-label="Delete pin ${i + 1}">Delete</button></div>`).join("") : `<p class="small muted">No pins yet.</p>`;
  $("pinForm").hidden = !S.pinPending; $("pinLabel").textContent = `Pin ${m.pins.length + 1}`;
  $("pinHide").textContent = S.pinHide ? "Show labels" : "Hide labels";
  renderGallery();
}


/* A worked example shows the procedure run on one input; the hook says where it's used next. */
/* 2.0: every topic mode gets a worked example, labelled for what it shows. */
const WORKED_LABELS = { mechanistic:["Change", "Chain", "Outcome"], discursive:["Case", "Move", "So"], formal_procedural:["In", "Steps", "Out"], transfer_tool:["In", "Steps", "Out"] };
const workedHtml = (x, mode = "formal_procedural") => { const [a, b, c] = WORKED_LABELS[mode] || WORKED_LABELS.formal_procedural; return `${x.move ? `<p class="small"><b>What you can do with this:</b> ${esc(x.move)}</p>` : ""}${x.worked?.input ? `<div class="worked"><p class="small"><b>Worked example</b></p><dl><dt>${a}</dt><dd>${esc(x.worked.input)}</dd><dt>${b}</dt><dd>${esc(x.worked.steps || "")}</dd><dt>${c}</dt><dd>${esc(x.worked.output)}</dd></dl></div>` : ""}${x.downstream ? `<p class="small muted">Used next: ${esc(String(x.downstream).replace(/^used next[:,]?\s*/i, ""))}</p>` : ""}`; };
/* How the drill and workout will question this topic. You can change it, which costs nothing. */
function modeLine(l) {
  const m = topicMode(l);
  return `<label class="field small mode-line"><span>Questions treat this topic as</span><select data-act-change="topic-mode">${Object.entries(TOPIC_MODES).map(([k, v]) => `<option value="${k}" ${k === m ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select><span class="muted">${esc(TOPIC_MODES[m].short)}. ${l.modeSet ? "You chose this." : "The AI chose this when it built the lecture."}</span></label>`;
}
