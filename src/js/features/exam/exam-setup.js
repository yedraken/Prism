/* ---------- Exam mode: one call to set a paper, one to mark it. Timing and scoring are local. ---------- */
const EXAM_FORMATS = {
  philosophy:"A quoted proposition to discuss, with parts that reconstruct the argument, evaluate it and defend a position.",
  history:"A short invented or quoted source to interrogate, followed by a causal essay question that takes a side.",
  lifesci:"A clinical or experimental vignette with data, structured parts on mechanism and prediction, then a longer explanation.",
  physsci:"A multi-part quantitative problem with stated assumptions, calculations, a limiting case and a physical explanation.",
  maths:"A multi-part question combining a proof, a computation, a counterexample and an extension to a new setting.",
  psychology:"A critical essay on a claim, plus a part that designs or critiques a study.",
  wellbeing:"A case formulation with an evidence-based plan, followed by a critique of the evidence.",
  socsci:"A policy or institutional scenario with parts that model incentives, predict effects and argue a recommendation.",
  geography:"A place-based scenario with data or a described map, followed by an essay using named case studies.",
  literature:"A close-reading commentary on a named passage, followed by a comparative or critical essay.",
  artmedia:"A visual or media analysis of a named work, followed by a critical essay on context and reception.",
  religion:"A comparative question on named texts or practices, with an essay evaluating scholarly interpretations."
};
const MARK_MODES = {
  answer:{ chip:"Right answer needed", note:"Needs the correct final answer. Show your working, because the method earns marks too.",
    rule:"Check the final answer against the key first, allowing equivalent forms. Give finalMarks only if it matches. Give method marks for each correct step, and follow through from an earlier slip rather than penalising it twice. A correct answer with no working earns finalMarks only. Confident wording earns nothing." },
  proof:{ chip:"Proof", note:"Any valid proof earns full marks, so every step has to follow.",
    rule:"Follow the proof line by line. Any valid proof earns full marks, even if it differs from the scheme. One real gap caps the part at 60%. Proving something false, or assuming what must be shown, caps it at 30%." },
  points:{ chip:"Accuracy marked", note:"Marked on specific points, so facts and mechanisms have to be right.",
    rule:"Give credit for each scheme point the answer makes correctly, in any wording, and for correct points the scheme missed. Getting the central fact or mechanism wrong caps the part at 50%, whatever else is right." },
  reasoned:{ chip:"Marked on reasoning", note:"There's no single right answer. You're marked on how well you argue, not on which side you take.",
    rule:"There is no single right answer. Never reward or penalise the position taken, including one you disagree with or one the scheme doesn't list. Score five criteria from 0 to 3 in \"rubric\": thesis (a clear claim that answers this question), evidence (specific, accurate support), validity (each step follows), objection (names the strongest objection and answers a specific premise of it), resolution (a conclusion that follows and says what stays uncertain). 3 is excellent, 2 solid, 1 present but weak, 0 missing. Copy the thesis sentence into \"thesisQuote\" and the objection sentence into \"objectionQuote\", exactly as the student wrote them. Set \"invented\" to true if any evidence is false or made up. Length earns nothing. The mark is worked out from the rubric." }
};
const RELATED_GROUPS = [["lifesci", "physsci", "maths"], ["psychology", "wellbeing", "lifesci"], ["philosophy", "history", "literature", "religion", "artmedia"], ["socsci", "geography", "history", "psychology"]];
const areRelated = (a, b) => a === b || RELATED_GROUPS.some(g => g.includes(a) && g.includes(b));
const EXAM_LENGTHS = { 15:{ marks:15, parts:"2 parts" }, 30:{ marks:25, parts:"3 parts" }, 45:{ marks:50, parts:"4 parts" }, 90:{ marks:100, parts:"5 or 6 parts, including one long essay or extended problem" } };
const ukClass = p => p >= 70 ? "First" : p >= 60 ? "Upper second (2:1)" : p >= 50 ? "Lower second (2:2)" : p >= 40 ? "Third" : "Fail";
const wordCount = t => { const n = String(t).trim() ? String(t).trim().split(/\s+/).length : 0; return `${n} word${n === 1 ? "" : "s"}`; };
const saveExam = () => { if (S.exam) save("prism_exam", S.exam); else drop("prism_exam"); };
function saveStudied(l) {
  const all = load("prism_studied", []).filter(x => !(x.topic.toLowerCase() === l.topic.toLowerCase() && x.discipline === l.discipline));
  revive(`${l.discipline}|${norm(l.topic)}`); // Studying it again brings it back after a progress reset.
  const old = load("prism_studied", []).find(x => x.key === `${l.discipline}|${norm(l.topic)}`);
  // A rebuilt lecture keeps its Socratic drill record, which is matched to the lecture it was built on. Sync merges each part separately.
  all.unshift({ key:`${l.discipline}|${norm(l.topic)}`, topic:l.topic, discipline:l.discipline, prereqs:[...new Set([...(l.prerequisites || []).map(p => p.concept), ...(l.series?.prev || [])].filter(Boolean))], /* Earlier lectures in a series count as prerequisites, so passing a later one credits them. */ creditAt:old?.creditAt, socratic:old?.socratic, mode:topicMode(l), modeSet:l.modeSet || undefined, transferAt:old?.transferAt, date:Date.now() });
  kv.set("material:" + all[0].key, { text:[(l.coreIdeas || []).map(k => k.idea).join(" "), lectureText(l)].join("\n").slice(0, 3000), at:Date.now() });
  save("prism_studied", all.slice(0, 80));
}
/* Lectures you've built, offline packs and graded graph topics. */
async function examPool() {
  const out = new Map(), add = (key, topic, discipline, material) => { if (DISCIPLINES[discipline] && !out.has(key)) out.set(key, { key, topic, discipline, material }); };
  await tidyBodies(); const mats = Object.fromEntries(await kv.all("material:"));
  load("prism_studied", []).forEach(x => add(x.key, x.topic, x.discipline, mats["material:" + x.key]?.text || ""));
  (await packs()).forEach(p => { if (p.lecture) add(`${p.discipline}|${norm(p.topic)}`, p.topic, p.discipline, lectureText(p.lecture).slice(0, 3000)); });
  const byName = Object.fromEntries(Object.entries(DISCIPLINES).map(([k, d]) => [d.name, k]));
  kg().nodes.filter(n => !isStub(n)).forEach(n => { const k = byName[n.data.discipline] || Object.keys(byName).find(x => n.data.discipline?.includes(x)); if (k) add(`${byName[k] || k}|${norm(n.data.label)}`, n.data.label, byName[k] || k, n.data.summary); });
  return [...out.values()];
}
const examBox = () => S.tab === "workbench" ? $("challengeView") : $("examView");
const modeOf = q => MARK_MODES[q.marking] ? q.marking : "points";
