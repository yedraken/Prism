/* ---------- Prompts. Teach it back: the confused student you explain to. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
function novicePrompt({ l, t }) {
  return `${noviceTask(l, S.novice.mistake, t)}

Respond in strict JSON: {"questions":[{"q":"string","correct":"string","studentAnswer":"string","right":true,"why":"1 sentence"}],"verdict":"1 sentence on what the explanation did well and what it left out"}`;
}
