/* Each question declares how it's checked. An exact check is kept only if it works: a formula must parse, and a countermodel
   question must really have a countermodel, found by truth table here. Anything else falls back to the anchors. */
function socExactCheck(chk, logic) {
  const k = String(chk?.kind || "").toLowerCase().trim();
  if (k === "formula" && logic) { const t = String(chk.target || "").trim(); return parseBool(t) ? { kind:"formula", target:t } : null; }
  if (k === "countermodel" && logic) { const ps = (Array.isArray(chk.premises) ? chk.premises : []).map(String), c = String(chk.conclusion || ""); return ps.length && countermodels(ps, c)?.length ? { kind:"countermodel", premises:ps, conclusion:c } : null; }
  if (k === "value") { const t = String(chk.target || "").trim(); return t && (answerValues(t).length || sameFormula(t, t)) ? { kind:"value", target:t } : null; }
  return null;
}
/* Free checks on the tree: anchors must really be in the lecture, and a skill with none left falls back on its core-idea terms. */
function socValidate(r, chosen, l) {
  // A model that renames the ids (S1, S2… instead of K1, K2…) still wrote good questions; they're matched to the subskills in order.
  const given = Array.isArray(r?.skills) ? r.skills : [], known = new Set(chosen.map(c => c.id));
  if (given.length && !given.some(x => known.has(x?.id))) given.forEach((x, i) => { if (x && chosen[i]) x.id = chosen[i].id; });
  const hay = plain(`${lectureText(l)} ${(l.coreIdeas || []).map(k => `${k.idea} ${(k.terms || []).join(" ")}`).join(" ")} ${l.source || ""}`), byId = Object.fromEntries(chosen.map(c => [c.id, c])), txt = v => String(v || "").trim(), logic = isLogicTopic(l);
  const skills = (Array.isArray(r?.skills) ? r.skills : []).filter(x => byId[x?.id] && txt(x.probe)).map(x => {
    // Anchors may name the question's own case or the failure it shows, not only lecture terms, so application answers aren't marked on lecture vocabulary.
    const own = plain(`${x.probe} ${x.unprompted_probe} ${x.break_probe} ${x.model_answer} ${x._worked_solution} ${x.break_answer}`);
    let anchors = [...new Set((Array.isArray(x.required_anchors) ? x.required_anchors : []).map(txt).filter(a => a && socWords(a) <= 6 && (hay.includes(plain(a)) || own.includes(plain(a)))))];
    const shown = anchors.filter(a => plain(x.probe).includes(plain(a))), unshown = anchors.filter(a => !shown.includes(a));
    if (unshown.length >= 2) anchors = unshown; // Copying the question back can't pass.
    if (!unshown.length) anchors = [...anchors, ...byId[x.id].terms.filter(t => hay.includes(plain(t)) && !plain(x.probe).includes(plain(t)))];
    // Paraphrases count as the anchor. Trap phrases show the rival idea. Both stay short, and a trap can't be an anchor.
    const syn = {}, given = x.synonyms && typeof x.synonyms === "object" ? x.synonyms : {};
    anchors.forEach(a => { const k = Object.keys(given).find(g => norm(g) === norm(a)); if (k && Array.isArray(given[k])) syn[a] = given[k].map(txt).filter(v => v && socWords(v) <= 6 && norm(v) !== norm(a)).slice(0, 3); });
    const traps = (Array.isArray(x.trap_phrases) ? x.trap_phrases : []).map(txt).filter(t => t && socWords(t) <= 6 && !anchors.some(a => norm(a) === norm(t))).slice(0, 3);
    const breakAnchors = (Array.isArray(x.break_anchors) ? x.break_anchors : []).map(txt).filter(a => a && socWords(a) <= 6).slice(0, 3);
    const checks = { probe:socExactCheck(x.probe_check, logic), unprompted:socExactCheck(x.unprompted_check, logic), break:socExactCheck(x.break_check, logic) };
    Object.keys(checks).forEach(k => { if (!checks[k]) delete checks[k]; });
    // A commitment needs 2 to 4 short options and a real right answer; a question with an exact check doesn't need one.
    const commit = v => { const o = (Array.isArray(v?.options) ? v.options : []).map(txt).filter(Boolean), a = Math.round(+v?.answer); return txt(v?.question) && o.length >= 2 && o.length <= 4 && new Set(o.map(norm)).size === o.length && a >= 0 && a < o.length ? { q:txt(v.question), ...shuffleOptions(v.question, o, a) } : null; };
    const commits = { probe:commit(x.probe_commit), unprompted:commit(x.unprompted_commit), break:commit(x.break_commit) };
    Object.keys(commits).forEach(k => { if (!commits[k] || checks[k]) delete commits[k]; });
    return { syn, traps, checks, commits, breakQ:(breakAnchors.length || checks.break) ? txt(x.break_probe) : "", breakAnchors, breakModel:txt(x.break_answer), id:x.id, probe:txt(x.probe), unprompted:txt(x.unprompted_probe) || txt(x.probe), anchors:anchors.slice(0, 4), narrow1:txt(x.narrow_1), narrow2:txt(x.narrow_2), narrow2Answer:txt(x.narrow_2_answer), model:txt(x.model_answer), why:txt(x.why_probe) };
  }).filter(x => x.anchors.length || (x.checks.probe && x.checks.unprompted)); // Every question a skill can ask needs something to check against.
  const misuse = (Array.isArray(r?.misapplications) ? r.misapplications : []).map(m => ({ q:`${txt(m?.case)} ${txt(m?.question)}`.trim(), anchors:(Array.isArray(m?.anchors) ? m.anchors : []).map(txt).filter(a => a && socWords(a) <= 6).slice(0, 3), answer:txt(m?.answer) })).filter(m => txt(m.q).length > 20 && m.anchors.length).slice(0, 2);
  const f = r?.flawed_attempt, steps = (Array.isArray(f?.steps) ? f.steps : []).map(txt).filter(Boolean).map(x => x.replace(/^\d+[.)]\s*/, "")), wrong = Math.round(+f?.wrong_step) - 1;
  const flawed = txt(f?.problem) && steps.length >= 3 && steps.length <= 7 && wrong >= 0 && wrong < steps.length && txt(f?.fix) ? { problem:txt(f.problem), steps, wrong, why:txt(f.why), fix:txt(f.fix) } : null;
  return { skills, devil:{ objection:txt(r?.devils_advocate?.objection), holder:txt(r?.devils_advocate?.holder) }, misuse, flawed, synthesis:txt(r?.synthesis) };
}
/* Free checks on the tree against recall in disguise: a definition dressed as a question, a probe with no fresh case,
   or a model answer that copies a lecture sentence. Failing skills get one rewrite. */
function checkDrillTree(cart, l) {
  const lec = lectureText(l), bad = {}, add = (id, m) => (bad[id] ||= []).push(m);
  cart.skills.forEach(c => {
    [["probe", c.probe], ["unprompted_probe", c.unprompted]].forEach(([k, q]) => { if (DISGUISED.test(q, q, lec)) add(c.id, `${k} asks for a definition or description in disguise`); else if (!freshCase(q, lec)) add(c.id, `${k} needs a concrete case or input that isn't one of the lecture's own examples`); });
    const copied = recallCopy(c.model, lec) || recallCopy(c.breakModel, lec); if (copied) add(c.id, `its model answer copies the lecture ("${copied.slice(0, 70)}"), so it only tests recall`);
  });
  return bad;
}
/* Level 4 challenges come from your own sources first: the side your lecture rates weaker, quoted exactly, with its holder named. */
function socHolder(l, side) {
  const named = /^((?:[A-Z][\w'’-]+)(?:\s(?:and|&)\s[A-Z][\w'’-]+)?(?:\set al\.?)?)\s(?:argues?|holds?|claims?|finds?|found|says?|reports?|suggests?|proposes?|contends?|maintains?)\b/.exec(String(side.claim || ""));
  if (named) return named[1];
  const src = (l.sourceList || []).find(x => (side.sources || []).includes(x.id)); if (!src) return "One of your sources";
  const { title, from } = refParts(src); return `“${title}”${src.year ? ` (${src.year}${from ? `, ${from}` : ""})` : from ? ` (${from})` : ""}`;
}
function socDevils(l, cart) {
  const list = [];
  (l.conflicts || []).filter(c => Array.isArray(c.positions) && c.positions.length > 1).forEach(c => {
    const side = c.positions.slice(1).find(p => p.quote && p.verified !== false) || c.positions.find(p => p.quote); if (!side) return;
    const who = socHolder(l, side);
    list.push({ issue:c.issue, holder:who, quote:side.quote, q:`${who} argues: “${side.quote}”. What is the methodological or definitional flaw in that position, or how does your explanation survive it?`, terms:contentWords(`${c.issue} ${c.positions.map(p => p.claim).join(" ")}`).slice(0, 8), tries:0 });
  });
  (Array.isArray(l.debates) ? l.debates : []).forEach(d => list.push({ issue:d.issue, holder:"", q:`On ${d.issue}: ${d.summary} Take the position you think is weaker. What is its flaw, and how would its best defender reply?`, terms:contentWords(`${d.issue} ${d.summary}`).slice(0, 8), tries:0 }));
  if (cart.devil.objection && !(appliedMode(l) && !list.length)) list.push({ issue:"the topic's main claim", holder:cart.devil.holder, q:`${cart.devil.holder ? `${cart.devil.holder} objects` : "A critic objects"}: ${cart.devil.objection} How does your explanation survive it?`, terms:[], tries:0 });
  // A foundational topic often has no real dispute. Instead of skipping Level 4 or inventing a debate, its empty slots ask where people misapply the idea.
  // Every drill also asks where an amateur gets burned by a hidden condition, which tests whether you could use the idea in the wild.
  const mis = (cart.misuse || []).map(m => ({ issue:"a misapplication", holder:"", q:m.q, terms:m.anchors, model:m.answer, misuse:true, tries:0 }));
  const out = mis.length ? list.slice(0, 2) : list.slice(0, 3);
  mis.forEach(m => { if (out.length < 3 && (out.length < 2 || !out.some(d => d.misuse))) out.push(m); });
  return out;
}
