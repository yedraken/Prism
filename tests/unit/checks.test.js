const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
test('quantities convert units: 450 ms is 0.45 s', () => eq(C.quantities('Takes 450 ms and 2 kg').map(q => [q.dim, q.v]), [['t', .45], ['m', 2000]]));
test('a small count that differs from the source is flagged', () => eq(C.countFlips('Glycolysis yields 12 ATP per glucose.', C.countsIn('Glycolysis yields two ATP per glucose.')), ['12 ATP']));
test('a count in a different context is not', () => eq(C.countFlips('There are 4 gospels.', C.countsIn('Glycolysis yields two ATP per glucose.')), []));
test('a reversed direction is flagged, the same direction is not', () => {
  const idx = C.flipIndex('Aldosterone increases sodium reabsorption in the collecting duct.');
  eq(C.directionFlips('Aldosterone decreases sodium reabsorption in the collecting duct.', idx).map(x => x.kind), ['direction']);
  eq(C.directionFlips('Aldosterone increases sodium reabsorption in the collecting duct.', idx), []);
});
test('abbreviations: a spelled-out one passes, a bare one is found', () => eq(C.undefinedTerms([{ heading:'h', teaching:'ENaC opens. The glomerular filtration rate (GFR) falls.' }], 'x'), ['ENaC']));
test('spellOut adds a full name the key terms give, for free', () => {
  const r = { keyTerms:[{ term:'glomerular filtration rate (GFR)' }], sections:[{ heading:'h', teaching:'GFR falls when pressure falls.' }] };
  C.spellOut(r, 'x'); ok(/glomerular filtration rate/.test(r.sections[0].teaching), r.sections[0].teaching);
});
test('checkLecture asks for two unexplained abbreviations to be spelled out', () => {
  const secs = ['ENaC and ROMK act.', 'x', 'y'].map((t, i) => ({ heading:'h' + i, teaching:t, sources:['S1'] }));
  ok(/Spell out ENaC, ROMK/.test(C.checkLecture({ topic_mode:'mechanistic', sections:secs }, ['S1'], 'kidney').join(' ')));
});
test('vague attributions are counted and "I calculated" is removed', () => eq([C.vagueCount('One study found it; another paper disagreed.'), C.impersonal('The total is 4, which I calculated.')], [2, 'The total is 4.']));
