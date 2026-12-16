const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
test('numberIn reads thousands separators and rejects words', () => eq([C.numberIn('1,200'), C.numberIn('x')], [1200, null]));
test('closeTo allows 1%', () => eq([C.closeTo(100, 100.5), C.closeTo(100, 103)], [true, false]));
test('evalExpr works out arithmetic and variables', () => eq([C.evalExpr('2*(3+4)'), C.evalExpr('x^2', { x:3 })], [14, 9]));
test('sameFormula accepts rearrangements and rejects a different formula', () => eq([C.sameFormula('a+b', 'b+a'), C.sameFormula('a-b', 'b-a'), C.sameFormula('2x', 'x*2')], [true, false, true]));
test('truth tables: De Morgan is an equivalence, a converse is not', () => eq([C.boolEquiv(C.parseBool('¬(p∧q)'), C.parseBool('¬p∨¬q')), C.boolEquiv(C.parseBool('p→q'), C.parseBool('q→p'))], [true, false]));
test('affirming the consequent has a countermodel; modus ponens has none', () => { eq(C.countermodels(['p→q', 'q'], 'p'), [{ P:false, Q:true }]); eq(C.countermodels(['p→q', 'p'], 'q'), []); });
test('d′ rewards hits without false alarms; chance is zero', () => { ok(C.dPrime(9, 10, 1, 10) > 2); eq(C.dPrime(5, 10, 5, 10), 0); });
test('red team tally counts hits, false alarms and clean sentences', () => eq(C.redTally({ flaws:[{ i:1 }, { i:3 }], picked:[1, 4], sents:[0, 1, 2, 3, 4, 5] }), { hits:1, flaws:2, fa:1, clean:4 }));
