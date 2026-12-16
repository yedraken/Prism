const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
const good = C.fsrsNext({}, 3, 0), again = C.fsrsNext(good, 1, good.days * C.DAY), easy = C.fsrsNext({}, 4, 0);
test('a first Good review schedules days ahead', () => ok(good.days >= 1 && good.st > 0, JSON.stringify(good)));
test('Easy waits longer than Good', () => ok(easy.days > good.days, `${easy.days} vs ${good.days}`));
test('Again shrinks stability and raises difficulty', () => ok(again.st < good.st && again.d > good.d, JSON.stringify([good, again])));
test('recall decays with time: 90% at one stability', () => eq([C.fsrsR(0, 5), +C.fsrsR(5, 5).toFixed(2)], [1, .9]));
test('difficulty stays between 1 and 10', () => eq([C.clampD(-3), C.clampD(42)], [1, 10]));
