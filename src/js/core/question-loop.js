/* ---------- Questions: short steps that can go deeper ----------
   A question holds a list of steps. Each step takes a few minutes: guess, read an answer, try a new case, say what you think now.
   Going deeper adds another step one level down, so depth builds up only as far as you want it. */
const DEPTHS = [
  { name:"The gist", words:"90 to 140", brief:"Everyday words and one vivid example. No technical terms unless the question used them." },
  { name:"How it works", words:"130 to 190", brief:"The mechanism or the reasoning, step by step. Introduce at most two technical terms, each defined as it appears." },
  { name:"How we know", words:"170 to 250", brief:"The evidence or argument behind it: what was observed, measured or written, by whom, and how strong that is." },
  { name:"Where it breaks", words:"200 to 300", brief:"The limits: exceptions, conditions that must hold, and the strongest rival explanation given its best case." },
  { name:"The open edge", words:"230 to 340", brief:"What is still unresolved, why informed people disagree, and what finding or argument would settle it." }
];
const STEP_STAGES = ["guess", "learn", "case", "now", "done"];
const stepStage = s => Math.max(0, STEP_STAGES.indexOf(s?.stage));
const clampDepth = n => Math.max(1, Math.min(DEPTHS.length, Math.round(+n) || 1));
const words = t => String(t || "").trim().split(/\s+/).filter(Boolean).length;
const clean = (v, max = 4000) => typeof v === "string" ? v.trim().slice(0, max) : "";
function newStep(question, { depth = 1, kind = "start", search = "" } = {}, now = Date.now()) {
  return { id:uid(), at:now, edited:now, question:clean(question, 300), kind, depth:clampDepth(depth), search:clean(search, 120), stage:"guess", guess:"", sure:0 };
}
/* A case needs a question, 2 to 4 different options and an answer that points at one of them. Anything less isn't shown. */
function readCase(x) {
  const question = clean(x?.question, 1200), raw = Array.isArray(x?.options) ? x.options : [];
  const options = raw.map(o => clean(typeof o === "string" ? o : o?.text, 260)), traps = raw.map(o => clean(o?.trap, 400));
  const answer = Number(x?.answer) - 1, why = clean(x?.why, 900);
  if (!question || !why || options.length < 2 || options.length > 4 || options.some(o => !o) || new Set(options.map(norm)).size !== options.length || !Number.isInteger(answer) || !options[answer]) return null;
  return { question, options, traps, answer, why };
}
/* Only passages that are really in a source are kept as support. */
function readTeaching(raw, refs = []) {
  const answer = clean(raw?.answer, 6000), key = clean(raw?.key, 400);
  if (words(answer) < 30 || !key) return null;
  const support = [];
  (Array.isArray(raw.evidence) ? raw.evidence : []).forEach(e => {
    const s = refs.find(r => r.id === e?.source), quote = clean(e?.quote, 350);
    if (s && quote.length >= 16 && quoteFound(quote, s.text) && !support.some(x => x.quote === quote)) support.push({ label:s.label, url:s.url, quote });
  });
  return { reaction:clean(raw.reaction, 700), answer, key, support:support.slice(0, 4), look:readLooks(raw.look), case:readCase(raw.case) };
}
const NEXT_KINDS = ["fix", "deeper", "challenge", "across"];
function readReply(raw, step) {
  const feedback = clean(raw?.feedback, 1200); if (!feedback) return null;
  const seen = new Set([norm(step.question)]), n = Number(raw.caseAnswer);
  const next = (Array.isArray(raw.next) ? raw.next : []).map(x => ({ kind:NEXT_KINDS.includes(x?.kind) ? x.kind : "challenge", question:clean(x?.question, 300), search:clean(x?.search, 120) }))
    .filter(x => x.question && !seen.has(norm(x.question)) && seen.add(norm(x.question))).slice(0, 4);
  // The second look worked the case out without being told the answer. If it disagrees, the case isn't held against you.
  const doubt = step.case && (n === 0 || (Number.isInteger(n) && n > 0 && n - 1 !== step.case.answer)) ? clean(raw.caseNote, 500) || "A second look reached a different answer." : "";
  return { feedback, changed:clean(raw.changed, 400), solid:raw.solid === true, doubt, next };
}
const nextDepth = (step, kind) => kind === "deeper" ? clampDepth(step.depth + 1) : kind === "across" ? 1 : step.depth;
const currentStep = q => [...(q?.steps || [])].reverse().find(s => s.stage !== "done") || q?.steps?.at(-1);
const deepest = q => Math.max(1, ...(q.steps || []).filter(s => s.stage === "done").map(s => s.depth));
/* Steps are joined one by one: the copy that got further wins, then the one edited last. b is this device's copy, kept on a tie. */
function mergeQuestion(a, b) {
  const newer = (+a.edited || 0) > (+b.edited || 0) ? a : b, out = { ...newer }, map = new Map((b.steps || []).map(s => [s.id, s]));
  (a.steps || []).forEach(s => { const mine = map.get(s.id); if (!mine || stepStage(s) > stepStage(mine) || (stepStage(s) === stepStage(mine) && (+s.edited || 0) > (+mine.edited || 0))) map.set(s.id, s);
    const win = map.get(s.id), see = mine && s.answer === mine.answer ? newerSee(s.see, mine.see) : win.see; if (see !== win.see) map.set(s.id, { ...win, see }); });
  out.steps = [...map.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
  out.at = Math.min(+a.at || Infinity, +b.at || Infinity); out.edited = Math.max(+a.edited || 0, +b.edited || 0); out.rev = Math.max(a.rev || 0, b.rev || 0);
  return out;
}
/* The two-week try: on how many days you came back and finished a step. */
function questionTrial(list, now = Date.now()) {
  if (!list.length) return null;
  const start = Math.min(...list.map(q => +q.at)), end = start + 14 * 864e5, done = list.flatMap(q => q.steps).filter(s => s.doneAt && s.doneAt <= end);
  return { day:Math.min(14, Math.floor((now - start) / 864e5) + 1), over:now > end, days:new Set(done.map(s => new Date(s.doneAt).toDateString())).size, steps:done.length };
}
