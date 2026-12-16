/* ---------- Prompts. Lecture series: judging scope, planning the syllabus, and each lecture's place in it. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
/* ---------- Lecture series: the middle layer between one lecture and a whole field ----------
   The related-titles call PRISM already makes also says whether a topic is "atomic" (one lecture), a "series" (3 to 6 lectures
   that build on each other) or a "field" (a whole subject). That costs no extra call. A series topic is held before a crammed
   lecture is written: you see a syllabus you can reorder, trim or extend, a free placement check, and the prerequisite map
   for what comes before Lecture 1. Lectures in a series share a ledger of notation, terms and running examples, so lecture 4
   builds on lecture 3 instead of starting again; they reuse the series' own sources; earlier lectures count as prerequisites,
   so passing a later one credits them; and the last unlocks one exam across the whole series. */
const SCOPE_ASK = topic => `"scope": "atomic" if one lecture of about 500 words can teach "${topic}" properly, such as one law, effect, argument, text or procedure; "series" if a course would teach it over 3 to 6 lectures that each build on the one before, such as a module; "field" if it is a whole subject or course of 8 or more lectures. If "series", also give "series": 3 to 6 lectures in teaching order, each {"title":"the reference-work title of that lecture's topic","covers":"what it teaches, under 15 words","check":{"q":"a one-line applied question that someone who already knows this lecture answers in 15 seconds, never a definition","options":["3 short options"],"answer":0}}. Each lecture must build on the ones before it, and together they must cover "${topic}". Leave "series" out otherwise.`;
const SCOPE_JSON = `"scope":"atomic, series or field","series":[{"title":"string","covers":"string","check":{"q":"string","options":["string"],"answer":0}}]`;
/* What the lecture call is told about the series: its place, what came before and after, and the ledger to keep. */
function seriesBrief(sc) {
  if (!sc) return "";
  const { s, k, lec } = sc, n = s.lectures.length, L = s.ledger || {}, before = s.lectures.slice(0, k), after = s.lectures.slice(k + 1);
  const led = [L.notation?.length ? `Notation: ${L.notation.join("; ")}` : "", L.terms?.length ? `Terms already defined: ${L.terms.join(", ")}` : "", L.examples?.length ? `Running examples: ${L.examples.join(" | ")}` : ""].filter(Boolean).join("\n");
  return `This is lecture ${k + 1} of ${n} in a series on "${s.topic}". Teach only this lecture's part${lec.covers ? `: ${lec.covers}` : ""}.
${before.length ? `Earlier lectures, which the student has studied, so build on them and don't teach them again:\n${before.map((x, i) => `${i + 1}. ${x.title}${x.covers ? `: ${x.covers}` : ""}`).join("\n")}` : "This is the first lecture, so fix the notation and conventions here: later lectures keep them."}
${after.length ? `Later lectures, so leave their material for then:\n${after.map((x, i) => `${k + i + 2}. ${x.title}${x.covers ? `: ${x.covers}` : ""}`).join("\n")}` : "This is the last lecture, so draw the series together where it fits."}
${led ? `Series ledger. Keep this notation exactly. Use these terms without defining them again, though a short reminder in passing is fine. Reuse a running example where it fits, so the student sees one case develop.\n${led}` : ""}
In "ledger", list only what this lecture adds: "notation" (each symbol or convention as "symbol: meaning"), "terms" (terms it defines) and "examples" (at most one running example a later lecture could reuse, in one line).`;
}
const SERIES_JSON = `"ledger":{"notation":["symbol: meaning"],"terms":["string"],"examples":["string"]}`;
function seriesPlanPrompt({ topic, d }) {
  return `Plan a lecture series on "${topic}" for a ${d.name} student.\n${SCOPE_ASK(topic).replace(/^"scope":[\s\S]*?If "series", also give/, "Give")}\nRespond in strict JSON: {"series":[{"title":"string","covers":"string","check":{"q":"string","options":["string"],"answer":0}}]}`;
}
