/* ---------- Prompts. Disagreements between sources: why they differ, and what newer papers support. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
function disputeCausesPrompt({ d, topic, batch, brief }) {
  return `You are a ${d.name} scholar examining why sources disagree about "${topic}". ${SOURCE_RULE}
For each dispute give the true cause. Choose one cause:
definition (they mean different things by a term), scope (different populations, places, protocols or cases), time (different dates or eras), method (different methods of measuring or studying), data (different data or figures), interpretation (a genuine scholarly debate that evidence of this kind can't settle, as in rival readings of a text or rival schools), confidence (they point the same way and differ only in how certain they are), error (one is probably wrong), apparent (they do not really conflict).
Choose apparent when one side only gives a period, an example or a wider framing and not a rival claim. Choose confidence when one side says "may" or "possibly" and the other says the same thing more firmly. Choose error only when you can name the specific mistake, such as a publication date given as the date of discovery, and name it in "why". Never choose error because one view is more common.
A dispute may have more than two sides, so explain all of them. If a side is only an example or special case of another side, list its number in "notRival".
In "why", call each side by who holds it or what it rests on, such as "the multi-lab replications" or "Todorov's structuralist reading", never "Side 1".
Stakes: 3 if a student would believe something different about the topic depending on the answer, as with whether an effect exists at all. 2 if it matters to one part of the topic. 1 if getting it wrong changes nothing a student needs, as with a date one year out, a spelling or a minor figure.

${batch.map(brief).join("\n\n")}

Respond in strict JSON:
{"disputes":[{"id":"D1","cause":"one word from the list","why":"2 sentences explaining why they differ","notRival":[],"stakes":1,"whatWouldSettle":"the evidence that would settle it","searchQuery":"3 to 7 word scholarly search query"}]}`;
}
function disputeEvidencePrompt({ batch, brief, refs }) {
  return `Decide which side, if any, each new paper supports. ${SOURCE_RULE}

${batch.map(brief).join("\n\n")}

New evidence:
${refs.map(e => `[${e.ref} · for ${e.dispute.id}] ${e.label}\n${e.text.slice(0, 1500)}`).join("\n\n")}

Respond in strict JSON. "side" is the Side number, or 0 if the paper supports neither:
{"evidence":[{"ref":"E1","side":0,"quote":"exact words from the paper, 6 to 25 words","note":"one sentence"}]}`;
}
