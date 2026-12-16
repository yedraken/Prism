const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
const now = 1e12, card = (id, kind, due) => ({ id, kind, dueAt:now + due, scenario:id });
const cards = [card('f1', 'fact', -5), card('f2', 'fact', -9), card('f3', 'fact', -1), card('f4', 'fact', -2), card('later', 'fact', 99), card('t1', 'transfer', -3), { ...card('flag', 'fact', -20), flagged:true }];
const round = C.qfPick(cards, [{ q:'If pressure falls, what happens to GFR?', a:'It falls.' }], now);
test('a round has due cards only, most overdue first, never early ones or flagged ones', () => eq(round.filter(x => x.t === 'card' && !x.app).map(x => x.id), ['f2', 'f1', 'f4', 'f3']));
test('every third item is an application: a due long card first, then a lecture check', () => eq(round.map(x => x.app ? (x.t === 'check' ? 'C' : 'A') : 'f').join(''), 'ffAffC'));
test('a check already in your cards is not asked twice', () => eq(C.qfPick([card('If pressure falls, what happens?', 'card', 99)], [{ q:'If pressure falls, what happens?', a:'x' }], now), []));
test('a round stops at 12 items', () => eq(C.qfPick(Array.from({ length:30 }, (_, i) => card('x' + i, 'fact', -i)), [], now).length, 12));
test('with no flashcards due, applications still make a round', () => eq(C.qfPick([card('t1', 'transfer', -3)], [{ q:'q', a:'a' }], now).length, 2));
test('streak counts days in a row up to today', () => eq(C.qfStreak(['2026-12-02', '2026-12-03', '2026-12-04'], '2026-12-04'), 3));
test('streak still counts yesterday\'s run before today\'s round', () => eq(C.qfStreak(['2026-12-02', '2026-12-03'], '2026-12-04'), 2));
test('a gap ends the streak', () => eq(C.qfStreak(['2026-12-01', '2026-12-03'], '2026-12-05'), 0));
test('streak crosses a month end', () => eq(C.qfStreak(['2026-11-30', '2026-12-01'], '2026-12-01'), 2));
const D = { nodes:[['a', 'Aldosterone'], ['b', 'Sodium reabsorption'], ['c', 'Blood volume'], ['k', 'Potassium']].map(([id, label]) => ({ id, label })),
  edges:[{ from:'a', to:'b', sign:'+', check:'ok', quote:'Aldosterone raises sodium reabsorption.' }, { from:'b', to:'c', sign:'+' }, { from:'a', to:'k', sign:'+' }] };
test('Bug Hunt flips one link, choosing one your sources state, and keeps the original', () => {
  const b = C.bugFrom(D, () => .5); eq([b.k, b.was, b.d.edges[0].sign, D.edges[0].sign, b.quote], [0, '+', '-', '+', 'Aldosterone raises sodium reabsorption.']);
  ok(!b.d.edges[0].check && !b.d.edges[0].quote, 'the flipped link must not carry the source check');
});
test('a map with fewer than 3 signed links has nothing to hide a bug among', () => eq(C.bugFrom({ nodes:D.nodes, edges:D.edges.slice(0, 2) }), null));
test('a link reads as a sentence', () => eq(C.edgeSentence(D, D.edges[0]), 'Aldosterone raises sodium reabsorption'));
