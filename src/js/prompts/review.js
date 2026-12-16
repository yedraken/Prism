/* ---------- Prompts. Review: checking a flagged card, transfer questions, and the debate opponent. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
function flagCheckPrompt({ f, src }) {
  return `A student thinks this study material on "${f.context}" may be wrong. ${SOURCE_RULE} Check it carefully, and don't change something that is correct.
Material: ${f.text}
Student's concern: ${$("flagWhy").value.trim() || "None given"}
Reference sources:
${src.slice(0, 8000) || "None available, so use established knowledge."}

Respond in strict JSON: {"verdict":"correct, wrong or unclear","explanation":"2 sentences","correction":"corrected text if wrong, otherwise empty"}`;
}
function transferPrompt({ want }) {
  return `Each study card below applies a principle to a case. Rewrite each one with a new case: change the setting, people and numbers, but keep the same principle and the same reasoning. Make the new case clearly different from the original. Give the new answer.

${want.map((c, n) => `${n + 1}. Question: ${(c.original || c).scenario}\nAnswer: ${(c.original || c).expertKey}`).join("\n\n")}

Respond in strict JSON: {"cards":[{"n":1,"front":"string","back":"string"}]}`;
}
function debatePrompt({ D, mine, theirs, arg, last }) {
  return `You are a sharp ${DISCIPLINES[studyKey()].name} debate opponent. Dispute: ${D.c.issue}.
Student's side: ${mine.claim} (evidence: "${mine.quote}"). Your side: ${theirs.claim} (evidence: "${theirs.quote}").
${D.c.why ? `Why sources differ: ${D.c.why}` : ""}
Debate so far: ${D.log.slice(-4).map(t => (t.you ? "Student: " : "You: ") + t.text).join(" | ") || "none"}
Student's new argument: ${arg}
Reply in under 100 words, attacking the weakest step in that argument.${last ? ' This is the last round, so also fill "feedback" with 2 sentences on how well they argued and what they missed.' : ""}
Respond in strict JSON: {"reply":"string"${last ? ',"feedback":"string"' : ""}}`;
}
