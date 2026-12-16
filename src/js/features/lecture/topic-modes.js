/* Logic-shaped topics can be checked by truth table, so they get the countermodel widget and exact formula checks. */
const LOGIC_WORDS = /\b(?:propositional|truth[- ]tables?|truth[- ]values?|connectives?|tautolog|contradiction|boolean|valid(?:ity)? argument|modus (?:ponens|tollens)|conditional|biconditional|conjunction|disjunction|negation|syllogis|entail|deduct|inference rules?|logic gates?|de morgan)/i;
const isLogicTopic = l => !!l && (LOGIC_WORDS.test(l.topic || "") || (LOGIC_WORDS.test(lectureText(l)) && /[¬∧∨→↔]|\bif and only if\b|\btruth table/i.test(lectureText(l))));
/* Formal, maths and logic topics get high thinking for the questions, since a broken answer key is the usual failure there. */
const isFormal = l => !!l && (topicMode(l) === "formal_procedural" || (l.discipline || S.discipline) === "maths" || isLogicTopic(l));

/* Tap exercises by topic mode. Formal and applied topics swap recall-style matching for manipulation. */
function workoutTypes(l, key) {
  const m = topicMode(l), logic = isLogicTopic(l);
  if (m === "formal_procedural") return logic ? ["debugger", "toggle", "text"] : ["debugger", "switchboard", "text"];
  if (m === "transfer_tool") return logic ? ["debugger", "toggle", "text"] : ["debugger", "choice", "text"];
  return WORKOUT_TYPES[key];
}
const modeSteps = (l, d) => MODE_RULES[topicMode(l)].steps?.(isLogicTopic(l)) || d.steps;

/* What this topic leads to: the lecture's own "unlocks", topics you've studied or planned that build on it. No AI call. */
function downstreamOf(l) {
  if (!l) return [];
  const me = norm(l.topic), out = [], add = t => { const v = String(t || "").trim(); if (v && norm(v) !== me && !out.some(x => norm(x) === norm(v))) out.push(v); };
  if (l.forTarget?.parent) add(l.forTarget.parent); // Studied as a prerequisite: the topic that needs it comes first.
  const g = kg(), mine = g.nodes.find(n => norm(n.data.label) === me || norm(n.data.id) === me);
  if (mine) g.edges.filter(e => e.data.source === mine.data.id).forEach(e => add(g.nodes.find(n => n.data.id === e.data.target)?.data.label));
  load("prism_studied", []).filter(x => (x.prereqs || []).some(p => norm(p) === me)).forEach(x => add(x.topic));
  (l.unlocks || []).forEach(add);
  return out.slice(0, 3);
}
/* What each section lets you do: the operational move the drill and workout make you carry out on a new case. */
const movesLine = l => { const m = (l?.sections || []).map(x => String(x.move || "").trim()).filter(Boolean); return m.length ? `Moves the student should be able to make, one per lecture section. Questions make the student carry these out on new cases, never restate the teaching:\n${m.map(x => `- ${x}`).join("\n")}` : ""; };
const downstreamLine = l => { const d = downstreamOf(l); return d.length ? `The student is studying this as a foundation for: ${d.join("; ")}. Aim transfer questions at these fields where they fit.${l.forTarget?.parent ? ` Above all, they need it for "${l.forTarget.parent}"${l.forTarget.why ? ` (without it, ${l.forTarget.why})` : ""}, so at least one question should use it the way ${l.forTarget.parent} does.` : ""}` : ""; };

/* Recall in disguise. An instruction to define, "what is meant by", or "in your own words, what is" always counts; a mention such as
   "the textbook's definition of X" doesn't. "State what", "describe what" or "list the" count only when there's no fresh case to
   work on: "Evaluate it on this case and state what the value means" is application. */
const DISGUISED_STRONG = /(?:^|[.?!:;]\s*|\byou to |\bplease )(?:define\b|give (?:a |the )?definition\b)|\bwhat (?:is|are) meant by\b|\bwhat is the (?:definition|meaning) of\b|\bin your own words,? (?:what|explain)\b/i;
const DISGUISED_WEAK = /\b(?:explain what|describe what|state (?:the|what)|list the|recall)\b/i;
const DISGUISED = { test:(q, body = q, lec = "") => DISGUISED_STRONG.test(q) || (DISGUISED_WEAK.test(q) && !freshCase(body, lec)) };

/* Before the lecture exists, the mode is guessed: your last lecture on this topic, else the discipline and the topic's name. */
const likelyApplied = (topic, key = S.discipline) => { const was = load("prism_studied", []).find(x => norm(x.topic) === norm(topic) && x.discipline === key); if (was?.mode) return ["formal_procedural", "transfer_tool"].includes(was.modeSet || was.mode);
  return MODE_DEFAULT[key] === "formal_procedural" || LOGIC_WORDS.test(topic) || /\b(?:algorithm|method|theorem|proof|calculus|equation|statistic|regression|programming|test)s?\b/i.test(topic); };
/* Worked examples in a source: an example marker and a transformation in the same paragraph. */
const EXAMPLE_MARK = /\b(?:example|for instance|suppose|consider|let|exercise|problem|solution|proof|case \d|step \d)\b/gi, WORKING_MARK = /\b(?:therefore|thus|hence|so we get|gives|yields|we get|substitut|simplif|which means)\b|[=→↔∧∨¬⇒⊢]/gi;
/* Concrete case material each discipline needs and passage picking used to cut: quoted passages, protocols, cascades, case mechanics. */
const CASE_MARKS = {
  literature:/["“][^"”]{20,}["”]|\bstanza|\bscene\b|\bline \d|\bnarrator|\bchapter \d/gi, artmedia:/["“][^"”]{20,}["”]|\bshot\b|\bframe\b|\bcomposition|\bforeground|\bcut to\b|\bcanvas/gi, religion:/["“][^"”]{20,}["”]|\b\d+:\d+\b|\bverse|\britual|\bparable/gi,
  psychology:/\bparticipants?\b|\brandomi[sz]ed|\bcondition\b|\bcontrol group|\bwere (?:asked|told|shown|given)|\bmeasured/gi, wellbeing:/\bsessions?\b|\bweeks?\b|\bmg\b|\bdose|\bprotocol|\bpatients?\b|\bparticipants?\b/gi,
  lifesci:/→|\bstimulat|\binhibit|\bsecret|\bbinds?\b|\bknock(?:ed)?[- ]?out|\bmutant|\bdeficien/gi, history:/\b1\d{3}\b|\btreaty|\bdecree|\bprices?\b|\briots?\b|\bletter\b|\bspeech\b/gi,
  geography:/\bdam\b|\bdelta\b|\bsediment|\bmigration|\bport\b|\bstrait|\bkm\b|\bper cent|%/gi, socsci:/\bpolicy|\bafter the\b|\bled to\b|\bas a result|\bincentive|\bcap\b|\bsubsid/gi,
  philosophy:/\bsuppose\b|\bimagine\b|\bthought experiment|\bcase of\b|\bconsider\b/gi, physsci:/\bsuppose|\bfor example|=|\bdoubl|\bhalv/gi, maths:/\bexample|\bsuppose|\blet\b|=|\bproof/gi };
const caseScore = (p, key) => { const n = (p.match(CASE_MARKS[key] || /$^/) || []).length; return n >= 2 ? Math.min(.5, n * .1) : 0; };
const workedScore = p => { const e = (p.match(EXAMPLE_MARK) || []).length, w = (p.match(WORKING_MARK) || []).length; return e && w ? Math.min(.6, (e + w) * .12) : 0; };

/* Passing drill Level 3 or scoring 70% on a workout shows you own the base rule, so transfer cards stop waiting for weeks of stability. */
function transferOpen(topic) { return load("prism_studied", []).some(x => norm(x.topic) === norm(topic) && x.transferAt); }
function unlockTransfer(topic, why = "") {
  const all = load("prism_studied", []), e = all.find(x => norm(x.topic) === norm(topic)); if (!e) return false;
  if (!e.transferAt) { e.transferAt = Date.now(); e.transferWhy = why; save("prism_studied", all); }
  seriesMark(topic);
  const q = queue(), soon = Date.now() + DAY; let moved = 0;
  q.forEach(c => { if (c.kind === "transfer" && norm(c.topic) === norm(topic) && (c.dueAt || 0) > soon) { c.dueAt = soon; c.rev = (c.rev || 0) + 1; moved++; } });
  if (moved) save("prism_spaced_queue", q);
  return true;
}

/* Models nearly always put the right option first, which a student soon learns to tap. Options are reordered once, the same way
   every time for the same question, and the answer index follows them. */
function shuffleOptions(q, options, answer) {
  const n = options.length; let h = 0; for (const ch of String(q)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const order = options.map((_, i) => i); for (let i = n - 1; i > 0; i--) { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const j = (h >>> 16) % (i + 1); /* High bits: the low bits of this generator barely change. */ [order[i], order[j]] = [order[j], order[i]]; }
  if (n > 1 && order[0] === answer && order.every((x, i) => x === i)) order.push(order.shift());
  return { options:order.map(i => options[i]), answer:order.indexOf(answer) };
}
