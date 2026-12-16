/* ---------- Prompts. Accuracy: the claim check and tracing cards and workout keys back to the sources. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
function claimCheckPrompt({ l, summary, secs }) {
  return `${studyPrefix(l, false)}You are a strict fact-checker. This lecture was written from the sources above. ${SOURCE_RULE}
Judge only against the sources, never your own knowledge.
Look for sentences that state a checkable fact the sources contradict or never give: a name, date, figure, definition, attribution, finding, or a claim that one thing causes another.
"unsupported" means no source says it. "partly" means a source says something close, but the sentence changes it: a different figure or date, a dropped condition, "all" where the source says "some", or certainty the source doesn't have.
A lecturer explains, so do not report these: an analogy or example, a sentence that links or restates supported facts in plainer words, a contrast drawn for clarity, a label such as "Premise 1", or teaching advice. Wording that differs from the source is not a problem. Only a changed meaning is.
Report at most 6 problems, the ones most likely to mislead a student, and none if the lecture is faithful. For each one, first copy the closest words the sources do give into "sourceSays", or write "nothing" if there are none. If those words support the sentence after all, leave it out.

Lecture:
${JSON.stringify([...(summary ? [{ section:0, teaching:summary }] : []), ...secs.map((x, i) => ({ section:i + 1, teaching:x.teaching, fromAI:x.fromAI })).filter(x => !x.fromAI).map(({ section, teaching }) => ({ section, teaching }))])}
Section 0 is the lecture's summary: its overview, breadth, core ideas and what to remember.

Respond in strict JSON:
{"total":0,"problems":[{"section":1,"claim":"the sentence, copied exactly","sourceSays":"the closest words in the sources, or nothing","verdict":"partly or unsupported","why":"one sentence naming what differs","fix":"the sentence rewritten to say only what the sources say, or empty if nothing can be kept"}]}
"total" is the number of checkable facts you looked at.`;
}
function traceWorkoutPrompt({ l, list }) {
  return `${studyPrefix(l)}Check the answer key of each workout step against the sources above. ${SOURCE_RULE}
Judge only against the sources, never your own knowledge. Set "ok" to false only if the marked answer is wrong or the sources don't back it.
Judge the rule or mechanism each answer relies on, not the scenario. A scenario may be invented, such as a contract clause, a circuit or an everyday argument, so never mark a step wrong because the sources don't mention its people, objects or numbers. Check that the answer follows from the rule as the sources state it.

Steps:
${JSON.stringify(list.map(({ c, i }) => ({ step:i + 1, scenario:c.scenarioOrFlawedText, question:c.question, answer:c.widget || c._secretFlawOrMechanism, working:c._worked_solution || "" })))}

Respond in strict JSON:
{"steps":[{"step":1,"ok":true,"why":"one sentence if not ok"}]}`;
}
function traceCardsPrompt({ l, need }) {
  return `${studyPrefix(l)}Check these study cards against the sources above. ${SOURCE_RULE}
Judge only against the sources, never your own knowledge. A card is "supported" only if the sources give that answer.

Cards:
${JSON.stringify(need.map((c, i) => ({ n:i + 1, front:c.scenario, back:c.expertKey })))}

Respond in strict JSON:
{"cards":[{"n":1,"verdict":"supported or unsupported","fix":"the correct answer if the sources give a different one, otherwise empty"}]}`;
}
