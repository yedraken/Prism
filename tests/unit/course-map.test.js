// The map of how a course's lessons connect, and the links to lesson one.
const { loadCore, test, eq, ok } = require('../unit.js');
const { courseMap, mapLit, relinkSkills, mendFirstLesson } = loadCore();
const from = list => list.map(a => a.map(n => n - 1)); // Written as lesson numbers.
const LOGIC = from([[], [1], [2], [3], [2], [3, 5], [3, 6], [4, 5, 6, 7]]); // A real plan, from a log of 24 December 2026.
const seen = m => m.rows.map(r => r.cards.map(c => c.i + 1).join(' ')).join(' / ');
const drawn = m => [...new Set(m.joins.flat().flatMap(j => j.links.map(l => l.map(n => n + 1).join('>'))))].sort().join(' ');
const sound = (parents, name) => {
  const m = courseMap(parents), rowOf = new Map(m.rows.flatMap((r, k) => r.cards.map(c => [c.i, k])));
  eq([...rowOf.keys()].sort((a, b) => a - b), parents.map((_, i) => i), name + ': every lesson once');
  parents.forEach((list, i) => list.forEach(p => ok(rowOf.get(p) < rowOf.get(i), `${name}: ${p + 1} above ${i + 1}`)));
  // Each lesson is still reached from everything it builds on.
  const links = new Set(m.joins.flat().flatMap(j => j.links.map(String))), reach = (a, b) => a === b || [...links].some(l => { const [x, y] = l.split(',').map(Number); return x === a && reach(y, b); });
  parents.forEach((list, i) => list.forEach(p => ok(reach(p, i), `${name}: a way from ${p + 1} to ${i + 1}`)));
  m.rows.forEach((r, k) => {
    ok(r.cards.length <= 2, `${name}: two across at most`);
    const spans = [...r.cards.map(c => [c.x - c.w / 2, c.x + c.w / 2]), ...r.lanes.map(l => [l.x - 1, l.x + 1])].sort((a, b) => a[0] - b[0]);
    ok(spans.every(([a, b]) => a > -.05 && b < 100.05), `${name}: row ${k + 1} fits ${JSON.stringify(spans)}`);
    ok(spans.every(([a], n) => !n || a > spans[n - 1][1]), `${name}: nothing overlaps in row ${k + 1} ${JSON.stringify(spans)}`);
    ok(r.cards.every(c => c.w > 28), `${name}: boxes stay wide enough to read`);
  });
  return m;
};
test('a real course reads from top to bottom, with nothing crossing', () => {
  const m = sound(LOGIC, 'logic'); eq(seen(m), '1 / 2 / 3 5 / 4 6 / 7 / 8'); eq(m.crossings, 0); eq(drawn(m), '1>2 2>3 2>5 3>4 3>6 4>8 5>6 6>7 7>8');
});
test('an arrow that only repeats a longer way round is left out', () => eq(drawn(courseMap(from([[], [1], [1, 2]]))), '1>2 2>3'));
test('a chain is one column, and lessons that need nothing stand side by side', () => {
  eq(seen(sound(from([[], [1], [2], [3]]), 'chain')), '1 / 2 / 3 / 4');
  const free = sound(from([[], [], [], [], []]), 'free'); eq(seen(free), '1 2 / 3 4 / 5'); eq(drawn(free), '');
  eq(seen(sound(from([[]]), 'one')), '1');
});
test('three or more that share a starting point keep every arrow clear', () => {
  sound(from([[], [1], [1], [1], [1], [2, 3, 4, 5]]), 'fan'); sound(from([[], [1], [1], [1], [1], [1], [1], [1], [1], [1]]), 'wide');
});
test('any plan of up to ten lessons can be drawn', () => {
  let s = 7; const r = n => (s = s * 48271 % 2147483647) % n;
  for (let k = 0; k < 600; k++) sound(Array.from({ length:1 + r(10) }, (_, i) => [...new Set(Array.from({ length:r(4) }, () => i ? r(i) : -1))].filter(p => p >= 0)), 'random ' + k);
});
test('tapping a lesson lights the way to it and from it, and nothing else', () => {
  const m = courseMap(LOGIC), lit = n => drawn(m).split(' ').filter(l => mapLit(m, LOGIC, n - 1, l.split('>').map(x => x - 1))).join(' ');
  eq(lit(1), '1>2'); eq(lit(5), '2>5 5>6 6>7 7>8'); eq(lit(8), '4>8 5>6 6>7 7>8');
});
const plan = (requires, ids = [['a1', 'a2'], ['b1'], ['c1']]) => ids.map((s, i) => ({ skills:s.map(id => ({ id })), requires:requires[i] }));
test('lesson one, planned ahead of the others, keeps its links', () => {
  const u = plan([[], ['x1', 'x2'], ['x1', 'x2', 'b1']]); relinkSkills(u, ['x1', 'x2'], ['a1', 'a2']); eq(u.map(x => x.requires), [[], ['a1', 'a2'], ['a1', 'a2', 'b1']]);
});
test('a course saved without them is mended once', () => {
  const u = plan([[], ['x1', 'x2'], ['b1']]); mendFirstLesson(u); eq(u[1].requires, ['a1', 'a2']); mendFirstLesson(u); eq(u[1].requires, ['a1', 'a2']);
});
test('but a link to a lesson you removed is left alone', () => {
  const kept = plan([[], ['a1', 'a2'], ['gone', 'gone2']]); mendFirstLesson(kept); eq(kept[2].requires, ['gone', 'gone2']);
  const other = plan([[], ['gone'], []]); mendFirstLesson(other); eq(other[1].requires, ['gone']);
  const later = plan([['gone', 'gone2'], [], []]); mendFirstLesson(later); eq(later[0].requires, ['gone', 'gone2']);
});
