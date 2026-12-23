/* ---------- Go deeper: one real problem, taken apart in short steps ----------
   You answer a problem. PRISM asks about the weakest point of your answer, then takes the idea to where it stops working, and you
   improve what you first wrote. Each step is a turn. Nothing is marked out of anything, because the point is to find out what you
   understand and mend what you don't.
   It is built around what sets a master of a craft apart: seeing what kind of problem this really is and what to ignore in it, knowing
   where they might be wrong before anyone says so, knowing where a rule breaks, and keeping rules of their own that they go on testing. */
const DEEP_STEPS = [["try", "Answer"], ["push", "Look closer"], ["edge", "Its limits"], ["rework", "Improve it"]], DEEP_PUSHES = 2;
const deepNow = x => x?.turns?.find(t => !t.doneAt) || null, deepSaid = x => (x?.turns || []).filter(t => t.said).length;
const readDeepAsk = q => { const ask = againText(q?.ask, 500), answer = againText(q?.answer, 900); return ask && answer ? { ask, hint:againText(q.hint, 300), answer } : null; };
/* A new problem, or null if a part it can't do without is missing. */
function readDeep(raw, ideas) {
  const x = { where:againText(raw?.where, 90), material:againText(raw?.material, 3200), task:againText(raw?.task, 700), hint:againText(raw?.hint, 300), worked:againText(raw?.worked, 2600), final:againText(raw?.final, 160), edge:readDeepAsk(raw?.edge) };
  if (!x.where || !x.material || !x.task || !x.worked) return null;
  const needs = [...new Set((Array.isArray(raw.needs) ? raw.needs : []).filter(n => Number.isInteger(n) && ideas[n - 1]))], list = (needs.length ? needs : [1]).slice(0, 5).map(n => ideas[n - 1]);
  return { ...x, ideas:list.map(i => i.id), names:list.map(i => i.name) };
}
/* Someone else's go at a problem, made without seeing the solution written with it. Two numbers that disagree mean one is wrong. */
function readSecond(raw, final = "") {
  const solution = againText(raw?.solution, 1600); if (!solution) return null;
  const theirs = againText(raw.final, 160), a = answerValues(final), b = answerValues(theirs);
  return { solution, final:theirs, missing:raw.solvable === false ? againText(raw.missing, 300) || "Something it needs isn't given." : "", differs:a.length > 0 && b.length > 0 && !a.some(v => b.some(w => closeTo(v, w))) };
}
function readDeepReply(raw) {
  const holds = againText(raw?.holds, 900), explain = againText(raw?.explain, 1200); if (typeof raw?.settled !== "boolean" || !holds && !explain) return null;
  return { settled:raw.settled, holds, aim:againText(raw.aim, 400), explain, doubt:againText(raw.doubt, 500), next:readDeepAsk(raw.next) };
}
/* The step after this one. The reply that answers you also writes the next question, and this decides which kind it may be. */
function deepNextKind(x, t, settled) {
  if (t.kind === "rework") return ""; if (t.kind === "edge") return "rework"; if (t.shown) return "edge"; if (t.kind === "try") return "push";
  return settled || x.turns.filter(y => y.kind === "push").length >= DEEP_PUSHES ? "edge" : "push";
}
/* Closes a turn and opens the next one. If a question didn't come back, the one written with the problem is used, or the step is left out. */
function deepMove(x, t, back, now, id) {
  t.doneAt = now; if (back) { const { next, ...rest } = back; t.back = rest; }
  let kind = deepNextKind(x, t, !!back?.settled), q = back?.next || null; if (kind === "push" && !q) kind = "edge"; if (kind === "edge" && !q) q = x.edge; if (kind === "edge" && !q) kind = "rework";
  if (!kind) return null; const first = x.turns.find(y => y.kind === "try");
  const turn = kind === "rework" ? { id, kind, at:now, ask:"Go back to your first answer. Knowing what you know now, what would you change?", hint:"", answer:x.worked, draft:first?.said || "" } : { id, kind, at:now, ...q };
  x.turns.push(turn); return turn;
}
/* What it showed: what is solid, what is shaky and how to put it right, and somewhere to go next. No score. */
function readDeepEnd(raw, ideas) {
  const item = v => { const refs = (Array.isArray(v?.skills) ? v.skills : []).map(s => /^(\d+)\.(\d+)$/.exec(String(s))).filter(Boolean).map(m => ({ i:ideas[m[1] - 1], s:ideas[m[1] - 1]?.skills?.[m[2] - 1]?.id })).filter(r => r.i), nums = (Array.isArray(v?.ideas) ? v.ideas : []).filter(n => Number.isInteger(n) && ideas[n - 1]).map(n => ideas[n - 1]);
    return { text:againText(v?.text, 260), fix:againText(v?.fix, 500), ideas:[...new Set([...nums, ...refs.map(r => r.i)].map(i => i.id))], skills:[...new Set(refs.map(r => r.s).filter(Boolean))] }; };
  const list = (v, n) => (Array.isArray(v) ? v : []).map(item).filter(y => y.text).slice(0, n), solid = list(raw?.solid, 3).map(({ fix, ...y }) => y), shaky = list(raw?.shaky, 2);
  if (!solid.length && !shaky.length) return null;
  const only = ideas.length === 1 ? [ideas[0].id] : null; if (only) [...solid, ...shaky].forEach(y => { y.ideas = only; });
  const question = againText(raw.next?.question, 300); const eye = Object.fromEntries(["first", "ignore", "change"].map(k => [k, againText(raw.eye?.[k], 420)]));
  return { grew:againText(raw.grew, 700), solid, shaky, eye:eye.first ? eye : null, held:againText(raw.held, 500), strong:againText(raw.strong, 2400), next:question ? { question, why:againText(raw.next.why, 300) } : null, doubt:againText(raw.doubt, 500) };
}
/* What you've already worked through that shares an idea with this, newest first. It decides how the next problem is made: clean, then with
   things in it that don't matter, then with no single right answer. Only problems that went well move you on. */
const deepHistory = (list, ids) => (list || []).filter(x => x.doneAt && x.end && (x.ideas || []).some(i => ids.includes(i))).sort((a, b) => b.doneAt - a.doneAt);
const deepRung = past => Math.min(2, past.filter(x => !x.end.doubt && (x.end.solid || []).length > (x.end.shaky || []).length).length);
/* What going deeper showed about one idea, for deciding when it comes back as a new situation. Shaky brings it back in days. */
const deepUsed = (list, id) => (list || []).filter(x => x.doneAt && x.end && (x.ideas || []).includes(id)).map(x => (x.end.shaky || []).some(s => s.ideas?.includes(id)) ? { at:x.doneAt, ok:false } : (x.end.solid || []).some(s => s.ideas?.includes(id)) ? { at:x.doneAt, ok:true } : null).filter(Boolean);
const deepShaky = (list, id) => { const x = (list || []).filter(y => y.doneAt && y.end && (y.ideas || []).includes(id)).sort((a, b) => b.doneAt - a.doneAt)[0]; return { at:x?.doneAt || 0, text:(x?.end.shaky || []).filter(s => s.ideas?.includes(id)).map(s => s.text) }; };
const deepRank = x => x?.doneAt ? 1000 : (x?.turns || []).filter(t => t.doneAt).length * 2 + deepSaid(x);
/* The copy that got further wins, then the later one. b is this device's copy, kept on a tie. */
const mergeDeep = (a, b) => deepRank(a) > deepRank(b) || deepRank(a) === deepRank(b) && (+a.edited || 0) > (+b.edited || 0) ? a : b;
/* Older finished ones keep what they showed, and lose the long text. */
function trimDeep(list, keep = 30) {
  let n = 0; return [...list].sort((a, b) => b.at - a.at).slice(0, 200).map(x => !x.doneAt || ++n <= keep || x.slim ? x : { id:x.id, at:x.at, edited:x.edited, rev:x.rev, doneAt:x.doneAt, from:x.from, title:x.title, discipline:x.discipline, where:x.where, ideas:x.ideas, names:x.names, end:x.end, rule:x.rule, tests:x.tests, rung:x.rung, turns:[], slim:true });
}
