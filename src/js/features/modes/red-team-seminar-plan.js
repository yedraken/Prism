/* ---------- Red team: find the planted flaws without flagging the true surprise ----------
   One AI call writes a short, authoritative piece built on your lecture, with 2 planted flaws and 1 claim that is true
   but sounds wrong. You tap the sentences you think are wrong. Scoring is local and uses d′ from signal detection,
   so flagging everything scores no better than flagging nothing. */
const RED_TEAM = {
  philosophy:{ genre:"short argument, written as a journal paragraph", kinds:"a term used in two senses, a necessary condition treated as sufficient, an obvious counterexample ignored" },
  religion:{ genre:"scholarly note", kinds:"a later tradition read back into an earlier text, a hypothesis stated as consensus, a source read anachronistically" },
  psychology:{ genre:"mini research report with method and results", kinds:"a confound presented as the cause, an effect size overstated, a failed replication ignored" },
  lifesci:{ genre:"short research summary", kinds:"a correlation read as a mechanism, a step in a pathway reversed, a result from one model organism applied to humans" },
  wellbeing:{ genre:"evidence summary for a general reader", kinds:"a short trial treated as long-term proof, a result from one protocol transferred to another, relative risk presented as absolute" },
  maths:{ genre:"short proof with numbered lines", kinds:"a necessary condition used as sufficient, dividing by something that could be zero, swapping a limit and a sum without justification" },
  physsci:{ genre:"short lab report", kinds:"a unit or order-of-magnitude error, a systematic error treated as random, a conservation law misapplied" },
  geography:{ genre:"field report", kinds:"a local pattern generalised to the globe, a correlation across places read as cause, a contested trend treated as settled" },
  history:{ genre:"historical brief", kinds:"an anachronistic reading of a primary source, a biased source taken at face value, a later consequence presented as an intention" },
  literature:{ genre:"critical paragraph", kinds:"a quotation read out of context, the narrator's view treated as the author's, a claim about the plot the text doesn't support" },
  artmedia:{ genre:"exhibition note", kinds:"a work dated or attributed wrongly, a later meaning read back into the original context, a technique misdescribed" },
  socsci:{ genre:"policy brief", kinds:"survivorship or selection bias, an average that hides group differences, a model's assumption stated as fact" }
};
/* Free checks: every flaw and the surprise must be a real sentence of the text, and none may be both. */
function redValidate(r) {
  const paras = (Array.isArray(r?.paragraphs) ? r.paragraphs : []).map(p => String(p || "").trim()).filter(Boolean).slice(0, 8);
  const sents = []; paras.forEach((p, pi) => sentences(p).map(x => x.trim()).filter(Boolean).forEach(x => sents.push({ i:sents.length, p:pi, text:x })));
  const find = t => { const n = norm(t); return n ? sents.find(s => norm(s.text) === n) || sents.find(s => n.length > 20 && (norm(s.text).includes(n) || n.includes(norm(s.text)))) : null; };
  const flaws = []; (Array.isArray(r?.flaws) ? r.flaws : []).forEach(f => { const s = find(f?.sentence); if (s && !flaws.some(x => x.i === s.i)) flaws.push({ i:s.i, kind:String(f.kind || "Flaw"), why:String(f.why || "") }); });
  const ts = find(r?.trueSurprise?.sentence), surprise = ts && !flaws.some(f => f.i === ts.i) ? { i:ts.i, why:String(r.trueSurprise.why || "") } : null;
  return { title:String(r?.title || "Red team"), sents, paras:paras.length, flaws:flaws.slice(0, 2), surprise };
}
async function redTeam() {
  const l = S.lecture; if (!l || l.aiOnly) return toast("Build a lecture from sources first. The red team is built on it.");
  const k = l.discipline || S.discipline;
  const r = await ai(redPrompt(l, k), { job:"workout", fresh:true });
  const v = redValidate(r);
  if (v.flaws.length < 1 || !v.surprise || v.sents.length < 6) throw new Error("The flaws couldn't be matched to the text, so the exercise wasn't shown. Try again.");
  S.red = { ...v, topic:l.topic, discipline:k, picked:[], done:false, at:Date.now() }; saveSession(); renderRedTeam();
}
function renderRedTeam() {
  const box = $("redTeamBox"); if (!box) return;
  const x = S.red; if (!x || S.mode !== "redteam") { box.innerHTML = ""; box.hidden = true; return; }
  box.hidden = false;
  const byPara = []; x.sents.forEach(s => (byPara[s.p] ||= []).push(s));
  const mark = s => { if (!x.done) return x.picked.includes(s.i) ? "picked" : ""; const flaw = x.flaws.some(f => f.i === s.i), mine = x.picked.includes(s.i); return flaw && mine ? "hit" : flaw ? "missed" : mine ? "false" : s.i === x.surprise.i ? "surprise" : ""; };
  const text = byPara.map(ss => `<p class="red-para">${ss.map(s => `<button class="red-s ${mark(s)}" data-act="red-pick" data-i="${s.i}" ${x.done ? "disabled" : ""} aria-pressed="${x.picked.includes(s.i)}">${esc(s.text)}</button>`).join(" ")}</p>`).join("");
  let result = "";
  if (x.done) {
    const hits = x.flaws.filter(f => x.picked.includes(f.i)).length, fa = x.picked.filter(i => !x.flaws.some(f => f.i === i)).length, clean = x.sents.length - x.flaws.length, dp = dPrime(hits, x.flaws.length, fa, clean);
    const roll = redRolling(), need = roll ? Math.max(0, RED_MIN_FLAWS - roll.flaws) : RED_MIN_FLAWS;
    result = `<div class="item stack"><strong>You caught ${hits} of ${x.flaws.length} flaws, with ${fa} false alarm${fa === 1 ? "" : "s"}.</strong>
      ${roll?.ready ? `<p><b>Your skill over the last ${roll.n} passages: d′ = ${roll.dp}</b> <span class="small muted">(${roll.hits} of ${roll.flaws} flaws caught, ${roll.fa} false alarm${roll.fa === 1 ? "" : "s"}). ${roll.c < -.3 ? "You lean towards flagging too much." : roll.c > .3 ? "You lean towards holding back." : "Your flagging is balanced."}</span></p>`
        : `<p class="small">Your pooled score appears after about ${need} more planted flaw${need === 1 ? "" : "s"}, which is ${Math.ceil(need / 2)} more passage${Math.ceil(need / 2) === 1 ? "" : "s"}. One passage alone moves too much to judge.</p>`}
      <p class="small muted">This passage on its own: d′ = ${dp}. d′ measures how well you tell flaws from sound claims. 0 is chance, above 1 is good, and above 2 is expert. Flagging every sentence scores no better than flagging none.</p>
      ${x.flaws.map(f => `<p class="small"><span class="chip ${x.picked.includes(f.i) ? "good" : "bad"}">${x.picked.includes(f.i) ? "Caught" : "Missed"}: ${esc(f.kind)}</span> “${esc(x.sents[f.i].text)}” ${esc(f.why)}</p>`).join("")}
      <p class="small"><span class="chip ${x.picked.includes(x.surprise.i) ? "bad" : "good"}">${x.picked.includes(x.surprise.i) ? "Flagged, but true" : "Rightly left alone"}</span> “${esc(x.sents[x.surprise.i].text)}” ${esc(x.surprise.why)}</p>
      <div class="row"><button class="btn primary" data-act="generate">Another red team (1 AI call)</button></div></div>`;
  }
  box.innerHTML = `<div class="item stack"><strong>${esc(x.title)}</strong><p class="small muted">${x.done ? "Green: flaws you caught. Red: flaws you missed. Amber: sound sentences you flagged. Blue: the true claim that sounds wrong." : `It has ${x.flaws.length === 1 ? "a planted flaw" : `${x.flaws.length} planted flaws`} and one true claim that sounds wrong. Tap every sentence you think is wrong, then check.`}</p>
    <div class="red-text">${text}</div>${x.done ? "" : `<div class="row"><button class="btn primary" data-act="red-check">Check my picks</button><span class="small muted">${x.picked.length} picked</span></div>`}</div>${result}`;
}
function redRolling() {
  const rows = load("prism_redteam", []).slice(0, RED_WINDOW), sum = k => rows.reduce((a, r) => a + (+r[k] || 0), 0), flaws = sum("flaws");
  if (!rows.length) return null;
  const t = { n:rows.length, hits:sum("hits"), flaws, fa:sum("fa"), clean:sum("clean") };
  return { ...t, ready:flaws >= RED_MIN_FLAWS, dp:dPrime(t.hits, t.flaws, t.fa, t.clean), c:redCriterion(t.hits, t.flaws, t.fa, t.clean) };
}
function redCheck() {
  const x = S.red; if (!x || x.done) return;
  x.done = true;
  const t = redTally(x); save("prism_redteam", [{ id:uid(), at:Date.now(), topic:x.topic, discipline:x.discipline, ...t }, ...load("prism_redteam", [])].slice(0, 60)); syncSoon();
  const missed = x.flaws.filter(f => !x.picked.includes(f.i));
  if (missed.length) recordMistakes(missed.map(f => ({ concept:f.kind, mistake:`Missed in a red team: ${x.sents[f.i].text.slice(0, 160)}` })), x.topic, x.discipline);
  saveSession(); renderRedTeam();
}

/* ---------- Two-scholar seminar: the lecture's disputes as a spoken debate, with you as moderator ----------
   Built from the quotes and explanations the lecture already has, so it costs no AI call. One voice speaks for each side,
   then both stop and ask for your ruling. Your ruling is saved with the dispute. */
function seminarScript(l) {
  const out = [];
  (l.conflicts || []).filter(c => Array.isArray(c.positions) && c.positions.length > 1).forEach(c => {
    const [a, b] = c.positions, who = p => sideHolder(l, p);
    out.push({ issue:c.issue, lines:[[`The question: ${c.issue}.`, ""], [`${who(a)} argues: ${a.claim}. In its words: “${a.quote}”.`, ""], [`${who(b)} replies: ${b.claim}. In its words: “${b.quote}”.`, "challenger"], ...(c.why ? [[`Why they differ: ${c.why}`, ""]] : [])],
      verdict:c.verdict || "", settle:c.settle || "" });
  });
  (Array.isArray(l.debates) ? l.debates : []).forEach(d => out.push({ issue:d.issue, lines:[[`The question: ${d.issue}.`, ""], [String(d.summary || ""), "challenger"]], verdict:"Open debate", settle:"" }));
  return out.slice(0, 5);
}
function seminar(i = 0) {
  const l = S.lecture, script = S.seminar; if (!l || !script || !speech.viva) return;
  const x = script[i]; if (!x) { speech.viva = false; renderLecture(); return speak("That's every dispute in this lecture. Your rulings are saved with your watched disputes."); }
  const lines = [...x.lines], say = () => { const ln = lines.shift(); if (ln) return speak(ln[0], say, ln[1] || undefined); ask(); };
  const ask = () => {
    const tail = `${x.verdict ? `PRISM's reading of the evidence: ${x.verdict}.` : ""}${x.settle ? ` What would settle it: ${x.settle}.` : ""}`;
    if (!speech.rec) return speak(`Moderator, decide which side the evidence favours, and why. ${tail}`, () => seminar(i + 1));
    speak("Moderator, rule on the crux. Which side does the evidence favour, and why? Speak your verdict, then say next.", () => {
      speech.heard = "";
      speech.handle = t => {
        if (/^(stop|end)\W*$/i.test(t)) return stopVoice();
        speech.heard = `${speech.heard} ${t}`; if (!/\bnext\W*$/i.test(t)) return;
        setMic(false); speech.handle = null; const said = speech.heard.replace(/\bnext\W*$/i, "").trim(); speech.heard = "";
        if (said) saveRuling(l, x.issue, said);
        speak(`Noted. ${tail}`, () => seminar(i + 1));
      };
      setMic(true);
    });
  };
  say();
}
/* Your ruling joins the dispute's record in your watched disputes, so you can see later whether new evidence agreed. */
function saveRuling(l, issue, said) {
  const all = load("prism_claims", []), c = all.find(x => norm(x.issue) === norm(issue) && norm(x.topic) === norm(l.topic)); if (!c) return;
  (c.updates ||= []).unshift({ at:Date.now(), kind:"ruling", text:`Your ruling: ${said.slice(0, 400)}` }); c.edited = Date.now(); save("prism_claims", all);
}

/* Free checks: known disciplines only, no repeats, and prerequisites only from earlier in the list, so the map can't loop. */
function planValidate(r) {
  const seen = new Map(), topics = [];
  (Array.isArray(r?.topics) ? r.topics : []).slice(0, 25).forEach(t => {
    const name = String(t?.name || "").trim().slice(0, 80); if (!name || seen.has(norm(name))) return;
    const key = DISCIPLINES[t.discipline] ? t.discipline : S.discipline, prereqs = (Array.isArray(t.prereqs) ? t.prereqs : []).map(p => seen.get(norm(p))).filter(Boolean);
    const x = { name, key, why:String(t.why || "").slice(0, 200), prereqs:[...new Set(prereqs)] }; seen.set(norm(name), name); topics.push(x);
  });
  return { goal:String(r?.goal || "Your plan").slice(0, 80), topics };
}
function savePlan(p) {
  const g = kg(), studied = new Set(load("prism_studied", []).map(s => norm(s.topic))), at = Date.now();
  p.topics.forEach((t, n) => {
    const id = t.name.toLowerCase().trim(), d = DISCIPLINES[t.key], have = g.nodes.find(x => x.data.id === id);
    if (!have) g.nodes.push({ data:{ id, label:t.name, discipline:d.name, color:d.color, summary:`Queued in your plan: ${p.goal}. ${t.why}`, visuals:[], queued:!studied.has(norm(t.name)), plan:p.goal, planOrder:n, planKey:t.key, edited:at } });
    else if (have.data.queued || String(have.data.summary).startsWith("Connected through")) Object.assign(have.data, { plan:p.goal, planOrder:n, planKey:t.key, queued:!studied.has(norm(t.name)) && have.data.queued !== false, edited:at });
    t.prereqs.forEach(pre => { const s = pre.toLowerCase().trim(), eid = `${s}__${id}`; if (!g.edges.some(e => e.data.id === eid)) g.edges.push({ data:{ id:eid, source:s, target:id, label:"comes before" } }); });
  });
  save("prism_kg", g); syncSoon();
}
/* The generate button says what it will make in each mode. */
function modeLabel() { const b = $("genBtn"); if (b) b.textContent = S.mode === "redteam" ? "Write a red team (1 AI call)" : "Generate workout"; document.querySelectorAll("#modeSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.mode === S.mode)); }
const isStub = n => !!n?.data?.queued || String(n?.data?.summary || "").startsWith("Connected through");
/* The next planned topic whose planned prerequisites are all studied. */
function nextInPlan() {
  const g = kg(), queued = g.nodes.filter(n => n.data.queued && n.data.plan).sort((a, b) => (a.data.planOrder ?? 99) - (b.data.planOrder ?? 99));
  const waiting = id => g.edges.filter(e => e.data.target === id && e.data.label === "comes before").some(e => g.nodes.find(n => n.data.id === e.data.source)?.data.queued);
  const next = queued.find(n => !waiting(n.data.id)); if (!next) return null;
  const plan = next.data.plan, all = g.nodes.filter(n => n.data.plan === plan);
  return { node:next, plan, left:all.filter(n => n.data.queued).length, total:all.length };
}
async function makePlan(text) {
  const r = await ai(planPrompt(text), { job:"lecture", fresh:true }), p = planValidate(r);
  if (p.topics.length < 3) throw new Error("The plan came back too short to use. Try a more detailed goal or syllabus.");
  savePlan(p); return p;
}

Object.assign(actions, {
  "red-pick": el => { const x = S.red; if (!x || x.done) return; const i = +el.dataset.i; x.picked = x.picked.includes(i) ? x.picked.filter(v => v !== i) : [...x.picked, i]; renderRedTeam(); },
  "red-check": () => redCheck(),
  "seminar": () => {
    if (speech.viva) { stopVoice(); return renderLecture(); }
    const l = S.lecture; S.seminar = l ? seminarScript(l) : []; if (!S.seminar.length) return toast("This lecture has no recorded disputes to debate.");
    if (!speech.rec) toast("Your rulings can't be heard in this browser, so the debate pauses for you to think instead.");
    speech.viva = true; renderLecture(); seminar(0);
  },
  "plan-make": el => {
    const text = $("planIn").value.trim(); if (text.length < 4) return toast("Describe a goal, or paste a syllabus or contents page.");
    return busy(el, "Planning…", async () => { const p = await makePlan(text); $("planIn").value = ""; renderToday(); toast(`Planned ${p.topics.length} topics for ${p.goal}`); });
  },
  "plan-start": el => { setDiscipline(el.dataset.k); learnTopic(el.dataset.v, el.dataset.k); },
  "plan-clear": async el => {
    if (!await ask(`Remove the plan "${el.dataset.v}"? Topics you've already studied stay in your graph.`, "Remove plan")) return;
    const g = kg(), drop = g.nodes.filter(n => n.data.plan === el.dataset.v && n.data.queued).map(n => n.data.id);
    forget(g.nodes.filter(n => drop.includes(n.data.id)));
    save("prism_kg", { nodes:g.nodes.filter(n => !drop.includes(n.data.id)), edges:g.edges.filter(e => !drop.includes(e.data.source) && !drop.includes(e.data.target)) }); renderToday();
  }
});

/* Who holds one side of a dispute: the scholar its claim names, or the source it came from. */
function sideHolder(l, side) {
  const named = /^((?:[A-Z][\w'’-]+)(?:\s(?:and|&)\s[A-Z][\w'’-]+)?(?:\set al\.?)?)\s(?:argues?|holds?|claims?|finds?|found|says?|reports?|suggests?|proposes?|contends?|maintains?)\b/.exec(String(side.claim || "")); if (named) return named[1];
  const src = (l.sourceList || []).find(x => (side.sources || []).includes(x.id)); if (!src) return "One of your sources"; const { title, from } = refParts(src); return `“${title}”${src.year ? ` (${src.year}${from ? `, ${from}` : ""})` : from ? ` (${from})` : ""}`;
}
