const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
test('norm strips accents, case and punctuation', () => eq(C.norm('Café-au-lait, ÉCOLE!'), 'cafe au lait ecole'));
test('topicWords drops short and stop words', () => eq(C.topicWords('The loop of Henle concentrates urine'), ['loop', 'henle', 'concentrates', 'urine']));
test('sentences keep closing quotes with their sentence', () => eq(C.sentences('One. Two! "Three?" Four'), ['One. ', 'Two! ', '"Three?" ', 'Four']));
test('stemsOf joins word forms', () => ok(C.stemsOf(['reabsorption']).some(s => C.stemsOf(['reabsorbed', 'reabsorption']).includes(s))));
test('esc makes text safe in HTML', () => eq(C.esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;'));
test('safeUrl refuses javascript: links and keeps web and image links', () => eq([C.safeUrl('javascript:alert(1)'), C.safeUrl('https://a.org/x'), C.safeUrl('data:image/png;base64,AA')], ['', 'https://a.org/x', 'data:image/png;base64,AA']));
test('cleanIds takes source ids out of the prose', () => ok(!/S\d/.test(C.cleanIds('As S1 shows [S2], salt (S3) matters.', ['S1', 'S2', 'S3']))));
test('scrubIds finishes when a field is undefined (2.2 regression: it recursed forever)', () => {
  const l = { sourceList:[{ id:'S1' }], level:undefined, sections:[{ teaching:'Salt (S1) matters.', check:{ question:'Why S1?' } }] };
  C.scrubIds(l); eq(l.sections[0].teaching, 'Salt matters.');
});
test('quoteFound finds a quote despite case, and rejects one that is not there', () => eq([C.quoteFound('the loop of henle concentrates urine', 'The loop of Henle concentrates urine in mammals.'), C.quoteFound('kidneys are made of cheese', 'The loop of Henle concentrates urine.')], [true, false]));
test('normMode reads the model\'s label, else the discipline default', () => eq([C.normMode('Formal procedural', 'x'), C.normMode('', 'maths'), C.normMode('nonsense', 'history')], ['formal_procedural', 'formal_procedural', 'discursive']));
