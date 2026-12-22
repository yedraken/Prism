// Stands in for the AI in the steps that set an exam: plan, write, solve without the key, review.
// opts.marking picks how each part is marked; opts.write and opts.solve can change what comes back.
const RUBRIC = ['thesis', 'evidence', 'validity', 'objection', 'resolution'];
const texts = ['A runner loses 2 L of sweat in 90 minutes. Predict the change in each fluid compartment and justify it.',
  'Dr Amara Osei gives 3 L of saline over 1 hour. Explain how the kidney responds and what limits it.',
  'Trial KX-7 reports a 14% rise in osmolality. Judge whether its conclusion follows from the data.',
  'A 70 kg patient drinks 5 L of water. Work out the risk and defend a safe plan.',
  'Case 9 combines a 4% saline infusion with exercise. Decide which effect dominates and why.'];
module.exports = (opts = {}) => {
  let slots = [], round = 0; const seen = [];
  const part = (s, i) => ({ number:String(i + 1), marks:s.marks, marking:s.marking, text:opts.texts?.[i] || texts[i], _workedSolution:'Work through each step.',
    _markScheme:{ firstClassAnswer:'SCHEMEPOINT full reasoning', commonWeakness:'Lists facts', finalAnswer:s.marking === 'answer' ? '4.5' : '', finalValue:s.marking === 'answer' ? 4.5 : null, tolerance:.01, finalMarks:s.marking === 'answer' ? 3 : null,
      mustInclude:s.marking === 'points' ? Array.from({ length:Math.max(2, Math.floor(s.marks / 2)) }, (_, k) => `Point ${k + 1}`) : [], defensiblePositions:s.marking === 'reasoned' ? ['Yes, because', 'No, because'] : [],
      boundaries:s.marking === 'reasoned' ? Object.fromEntries(RUBRIC.map(k => [k, 'A pass states it. A first defends it.'])) : {} } });
  const reply = body => {
    if (/^Design an assessment/.test(body)) {
      round = 0; const [, n, total] = /Exactly (\d+) parts totalling (\d+)/.exec(body).map(Number), ids = [...new Set([...body.matchAll(/"id":(\d+),"topic"/g)].map(m => +m[1]))], each = Math.floor(total / n);
      slots = Array.from({ length:n }, (_, i) => ({ ids:i === n - 1 ? ids : [ids[i % ids.length]], objective:`Goal ${i + 1}`, difficulty:'medium', level:4, marking:opts.marking?.[i] || opts.marking?.[0] || 'points', marks:i === n - 1 ? total - each * (n - 1) : each }));
      seen.push('plan'); return { parts:slots };
    }
    if (/^Write only these independent/.test(body)) { round++; seen.push('write'); return { questions:slots.map(part).map((q, i) => opts.write?.(q, i, round) || q) }; }
    if (/^Solve each question from its text alone/.test(body)) { seen.push('solve'); return { solutions:slots.map((s, i) => ({ number:String(i + 1), solvable:true, finalValue:s.marking === 'answer' ? opts.solve ?? 4.5 : null, reasoning:'Solved.' })) }; }
    if (/^Review each proposed item/.test(body)) { seen.push('review'); return { checks:slots.map((s, i) => ({ number:String(i + 1), pass:true, reason:'Agrees with the solution.' })) }; }
    return null;
  };
  return { reply, seen, opts };
};
