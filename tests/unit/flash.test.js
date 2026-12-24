// Flashcards of a kind, memory estimates and rewards.
const { loadCore, test, eq, ok } = require('../unit.js');
const { readFlash, flashText, dressFlash, nameFlash, flashPlain, flashSlips, memoryNow, memoryFade, dueAhead, memoryBest, sureness, statsStory, levelOf, streakOf, bestStreak, quoteHome, rewardTotals, goalsFor, goalNow, giftOf, badgeState, openPoints } = loadCore();
const D = 864e5, now = +new Date(2026, 11, 24, 12);
test('a yes or no card has to give its reason', () => {
  eq(readFlash({ front:'Does $P \\to Q$ entail $Q \\to P$?', back:'No. One row separates them.' }).front, 'Does $P \\to Q$ entail $Q \\to P$? Why?');
  eq(readFlash({ front:'Is ice denser than water?', back:'No' }).front, 'Is ice denser than water?'); // No reason to compare with.
  eq(readFlash({ front:'Which row makes it false?', back:'P true and Q false.' }).front, 'Which row makes it false?');
});
const PICK = { kind:'pick', front:'The sign says “If wet, closed.” Sam sees “closed” and says it rained.', back:'Converse error', options:['Converse error', 'Contrapositive', 'Valid step'], why:'Other things close a pitch.' };
test('a choice keeps one right answer, wherever it lands', () => {
  const f = readFlash(PICK); eq(f.back, 'Converse error'); eq([...f.options].sort(), [...PICK.options].sort()); eq(readFlash(f), f, 'reading twice'); eq(readFlash(dressFlash(f)), f, 'after showing');
  ok(flashText(f).includes(' / ')); eq(readFlash({ ...PICK, back:'Something else' }), null); eq(readFlash({ ...PICK, options:['Converse error'] }), null);
  const first = Array.from({ length:40 }, (_, i) => readFlash({ kind:'pick', front:'Case ' + i, back:'A', options:['A', 'B', 'C'] }).options.indexOf('A')); [0, 1, 2].forEach(n => ok(first.filter(x => x === n).length > 5, 'the right one moves about'));
});
test('a gap needs exactly one gap and a short filling', () => {
  eq(readFlash({ front:'A conditional is false only when the first part is true and the second is ____.', back:'false' }).kind, 'gap'); eq(readFlash({ kind:'gap', front:'No gap here at all', back:'false' }).kind, undefined);
  eq(readFlash({ kind:'gap', front:'It is ____.', back:'one two three four five six seven eight nine ten eleven twelve thirteen' }), null);
});
test('leaked marking notes and endless cards are refused', () => { eq(readFlash({ front:'Based on the passage, what changed?', back:'Price.' }), null); eq(readFlash({ front:'Why is it warm?', back:'The student should mention insulation.' }), null); ok(readFlash({ kind:'slip', front:'If a student misses class, the student writes an essay. Ruth sees Sam writing one and says he missed class. What went wrong?', back:'She reversed the rule.' })); eq(readFlash({ kind:'case', front:'word '.repeat(60), back:'x' }), null); eq(readFlash(null), null); eq(readFlash({ front:'x', back:'x' }), null); });
test('a term is asked for by its meaning, unless that gives it away', () => {
  eq(nameFlash('Validity', 'An argument whose premises cannot be true while its conclusion is false').back, 'Validity'); eq(nameFlash('Truth table', 'A table of every truth value a formula can take'), null); eq(nameFlash('Set', 'A group'), null);
});
test('only ordinary cards count as plain, and misses count from the last rewrite', () => {
  ok(flashPlain({ kind:'fact', flash:{ front:'a?', back:'b' } })); ok(!flashPlain({ kind:'fact', flash:PICK })); ok(!flashPlain({ kind:'fact', fresh:PICK })); ok(!flashPlain({ kind:'card' }));
  const log = [{ c:'1', g:1, at:5 }, { c:'1', g:1, at:15 }, { c:'1', g:3, at:16 }, { c:'2', g:1, at:17 }]; eq(flashSlips({ id:1 }, log), 2); eq(flashSlips({ id:1, freshAt:10 }, log), 1);
});
const card = (id, st, ago, due, x = {}) => ({ id, st, d:5, last:now - ago * D, dueAt:now + due * D, ...x });
test('what you’d remember falls with time, and unreviewed cards aren’t guessed at', () => {
  const cards = [card('a', 10, 0, 5), card('b', 10, 10, 0), card('c', 2, 60, -40), { id:'n', dueAt:now }, card('f', 9, 1, 1, { flagged:true })], m = memoryNow(cards, now);
  eq([m.of, m.about, m.fresh], [3, 2, 1]); const f = memoryFade(cards, 30, now); eq(f.length, 31); ok(f.every((v, i) => !i || v <= f[i - 1])); ok(f[0] <= 100 && f[30] > 0); eq(memoryFade([], 30, now), []);
});
test('cards due are counted by day, with overdue ones today', () => { const d = dueAhead([card('a', 1, 0, -3), card('b', 1, 0, 0), card('c', 1, 0, 1), card('d', 1, 0, 9), card('e', 1, 0, 0, { flagged:true })], 7, now); eq(d.map(x => x.n), [2, 1, 0, 0, 0, 0, 0]); });
test('the longest memory needs its card, and rescues are the unlikely ones', () => {
  const log = [{ c:'a', g:3, e:41, p:.9 }, { c:'gone', g:4, e:90, p:.5 }, { c:'a', g:1, e:99, p:.4 }], b = memoryBest(log, [{ id:'a' }]); eq([b.long.days, b.saved], [41, 1]); eq(memoryBest([], []).long, null);
  eq(sureness(Array(4).fill({ k:95, g:3 })), null); eq(sureness([...Array(4).fill({ k:95, g:3 }), { k:95, g:1 }]), { n:5, right:4 });
});
test('there is always one plain sentence', () => { ok(/fading/.test(statsStory({ mem:{ of:10, about:5 } }).line)); eq(statsStory({ mem:{ of:10, about:9 } }).big, '9 of 10'); eq(statsStory({ mem:{ of:0, about:0 }, minutes:0, before:0, mastered:0, cards:0 }).big, 'Day one'); });
test('levels start quickly and stretch out', () => { eq([0, 99, 100, 299, 300, 1000].map(x => levelOf(x).n), [1, 1, 2, 2, 3, 5]); eq(levelOf(150).at, 50); eq(levelOf(150).of, 200); ok(levelOf(1e6).name === 'Polymath'); });
const days = (...n) => n.map(k => { const d = new Date(2026, 11, 24 - k), p = v => String(v).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }), T = days(0)[0];
test('a streak counts days, waits for today, and forgives one day a week', () => {
  eq(streakOf(days(0, 1, 2), T), { n:3, now:true, rests:0 }); eq(streakOf(days(1, 2), T), { n:2, now:false, rests:0 }); eq(streakOf(days(0, 2, 3), T), { n:3, now:true, rests:1 }); eq(streakOf(days(2, 3), T).n, 2);
  eq(streakOf(days(0, 2, 4), T).n, 2, 'two gaps in a week end it'); eq(streakOf(days(0, 3, 4), T).n, 1, 'two days off end it'); eq(streakOf([], T).n, 0); eq(bestStreak(days(0, 10, 11, 12)), 3);
});
test('rows from two devices add up', () => {
  const r = rewardTotals([{ id:'start', day:'', xp:90, n:{ card:4 } }, { id:'p', day:T, xp:20, n:{ card:2, open:1 }, badges:['days3'] }, { id:'l', day:T, xp:10, n:{ card:1 } }], T); eq([r.xp, r.today, r.n.card, r.day.card, r.day.open, r.level.n], [120, 30, 7, 3, 1, 2]); ok(r.badges.has('days3')); eq(r.streak.n, 1);
});
test('goals ask only for what’s possible, and always end with points', () => {
  eq(goalsFor(T, {}).map(g => g.k), ['xp']); const g = goalsFor(T, { due:4, ideas:3, session:true, skills:true }); eq(g.length, 3); eq(g.at(-1).k, 'xp'); eq(goalsFor(T, { due:4, ideas:3, session:true, skills:true }), g, 'the same all day'); eq(goalNow({ k:'cards', need:4 }, { today:0, day:{ card:9 } }), 4);
});
test('the surprise is the same all day, and usually small', () => { const all = Array.from({ length:400 }, (_, i) => giftOf(days(i)[0])); eq(giftOf(T), giftOf(T)); ok(all.every(x => [10, 20, 40, 100].includes(x))); ok(all.filter(x => x === 100).length < 50 && all.filter(x => x <= 20).length > 250); eq([1, 2, 40].map(openPoints), [10, 12, 30]); });
test('badges show how close you are', () => { const b = badgeState(rewardTotals([{ id:'a', day:T, xp:5, n:{ card:12, lesson:1 } }], T)); eq(b.find(x => x.id === 'cards25').have, 12); ok(b.find(x => x.id === 'lesson1').got); ok(!b.find(x => x.id === 'days7').got); });
test('a card can’t contain its own answer, but a choice can', () => {
  eq(readFlash({ kind:'gap', front:'The acid releases hydrogen ions, so pH falls as ____ build up.', back:'hydrogen ions' }), null); eq(readFlash({ kind:'case', front:'The gate is locked for other reasons. Why is it locked?', back:'The gate is locked for other reasons' }), null);
  ok(readFlash({ kind:'gap', front:'The first is true and the second is ____.', back:'false' })); ok(readFlash(PICK));
});
test('a quote is found by its words, whatever is written round it', () => {
  const t = ['An enzyme turns substrate\ninto product.', 'Km is the half-way point of the curve.'];
  eq(quoteHome('Section 2: Km is the half-way point', t, 1), 1); eq(quoteHome('“Km is the half-way point”', t, 5), 1, 'the wrong section number'); eq(quoteHome('enzyme turns substrate into product', t, 0), 0);
  eq(quoteHome('Km is where it is fastest', t, 1), -1); eq(quoteHome('Section 2:', t, 1), -1); eq(quoteHome('Km is', t, 1), -1); eq(quoteHome(null, t), -1);
});
