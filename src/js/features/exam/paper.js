/* Free checks on a paper before anyone sees it. */
function checkPaper(qs, keys, total, material, modes) {
  const out = [], allowed = modes || keys.flatMap(k => EXAM_STYLE[k].modes), m = norm(material), sum = qs.reduce((a, q) => a + q.marks, 0);
  if (!qs.length) return ["Return the questions."];
  if (sum !== total) out.push(`Marks add up to ${sum}, and must add up to exactly ${total}.`);
  qs.forEach(q => {
    const n = q.number || "A part", s = q._markScheme || {}, text = String(q.text);
    if (!allowed.includes(q.marking)) out.push(`${n}: marking "${q.marking}" isn't allowed here. Use one of ${[...new Set(allowed)].join(", ")}.`);
    if (/^(define|list|describe|state|name|outline|summari[sz]e)\b/i.test(text.trim()) && text.length < 120) out.push(`${n}: this only asks for recall. Make the student apply or evaluate.`);
    if (q.marking === "answer" && !(String(s.finalAnswer || "").trim() && String(q._workedSolution || "").trim())) out.push(`${n}: give the worked solution and the final answer.`);
    if (q.marking === "answer" && s.finalAnswer && String(s.finalAnswer).length > 3 && text.includes(s.finalAnswer)) out.push(`${n}: the question gives away the answer.`);
    if (q.marking === "proof" && !String(q._workedSolution || "").trim()) out.push(`${n}: give a full proof in _workedSolution.`);
    if (q.marking === "points" && (s.mustInclude || []).length < Math.max(2, Math.floor(q.marks / 2))) out.push(`${n}: give at least one mustInclude point for every 2 marks.`);
    if (q.marking === "reasoned" && (s.defensiblePositions || []).length < 2) out.push(`${n}: give at least 2 defensible positions, or rewrite it so informed people could disagree.`);
    if (!anchored(text)) out.push(`${n}: name the specific study, person, place, text, value or passage it is about.`);
    const w = norm(text).split(" "); for (let i = 0; i + 12 <= w.length; i++) if (m.includes(w.slice(i, i + 12).join(" "))) { out.push(`${n}: this copies the studied material. Use a new scenario.`); break; }
  });
  return out;
}
