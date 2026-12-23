// Ideas that come back: when each is due, which are put together, and what counts as a fair new situation.
const { loadCore, test, eq, ok } = require('../unit.js');
const { againIdeas, againState, againPick, readAgain, readAgainReply, givesAway, mergeCase, trimCases, mergeData } = loadCore();
const D = 864e5, T = 1000 * D;
const course = (id, lessons) => ({ id, title:'Course ' + id, discipline:'philosophy', lessons });
const lesson = (name, x = {}) => ({ name, goal:'g', mode:'formal', edited:T, skills:[{ id:'s-' + name, name:'Skill ' + name }], body:{ overview:'o', sections:[{ text:'t' }] }, ...x });
const used = at => ({ uses:[{ id:'u', at, edited:at, reply:{ sound:true } }] });
const kase = (ideas, at, x = {}) => ({ id:'c' + at, at, doneAt:at, ideas, tries:1, reply:{ sound:true, used:ideas }, ...x });
test('lessons you have read, and questions you kept, can come back. Nothing else can', () => {
  const r = againIdeas([course('a', [lesson('Conditionals', used(T)), lesson('Blocked', { body:{ blocked:true, sections:[] } }), { name:'Unwritten', skills:[{ id:'z' }] }])], [{ id:'q1', title:'Why sleep?', keep:true, steps:[{ stage:'done', key:'k', question:'q', answer:'a', doneAt:T }] }, { id:'q2', title:'No', steps:[{ stage:'done' }] }]);
  eq(r.map(x => x.id), ['L|a|s-Conditionals', 'Q|q1']);
});
test('each success waits longer, a miss or a hint does not', () => {
  const [i] = againIdeas([course('a', [lesson('A', used(T))])], []), id = i.id, wait = cs => { const s = againState(i, cs); return Math.round((s.due - s.last) / D); };
  eq(wait([]), 3); eq(wait([kase([id], T + 3 * D)]), 10); eq(wait([kase([id], T + 3 * D), kase([id], T + 13 * D)]), 30);
  eq(wait([kase([id], T + 3 * D, { hint:true })]), 3); eq(wait([kase([id], T + 3 * D, { reply:{ sound:false } })]), 2); eq(wait([kase([id], T + 3 * D), kase([id], T + 3 * D + 1000)]), 10);
  eq(wait([kase([id, 'other'], T + 3 * D, { reply:{ sound:true, used:['other'] } })]), 2, 'an idea they did not use is a miss for that idea');
});
test('a case you started comes first, then whatever is most overdue', () => {
  const ideas = againIdeas([course('a', [lesson('A', used(T)), lesson('B', used(T - 20 * D))])], []);
  eq(againPick(ideas, [], T), { idea:againPick(ideas, [], T).idea, partners:[] }); eq(againPick(ideas, [], T).idea.name, 'B'); eq(againPick(ideas.slice(0, 1), [], T + D), null);
  const open = { id:'x', at:T, ideas:[ideas[0].id] }; eq(againPick(ideas, [open], T).open.id, 'x'); eq(againPick(ideas, [{ ...open, ideas:['gone'] }], T).open, undefined);
});
test('two ideas are offered together only from different courses, and only once both have gone well', () => {
  const ideas = againIdeas([course('a', [lesson('A', used(T)), lesson('A2', used(T))]), course('b', [lesson('B', used(T + 12 * D)), lesson('Read', { seen:[0] }), lesson('Written ahead')])], []), a = ideas[0].id, now = T + 14 * D;
  const p = againPick(ideas.filter(i => i.name !== 'A2'), [kase([a], T + 3 * D)], now); eq(p.idea.name, 'A'); eq(p.partners.map(x => x.name), ['B']);
  eq(ideas.map(i => i.name), ['A', 'A2', 'B', 'Read']); eq(againPick(ideas.slice(0, 1).concat(ideas[2]), [], T + 4 * D).partners, []);
});
test('a new situation must be whole, use the due idea, and not name it', () => {
  const ideas = [{ id:'1', name:'Necessary and sufficient conditions', skills:[{ id:'k1' }, { id:'k2' }] }, { id:'2', name:'Base rates', skills:[{ id:'k3' }] }], x = { where:'A gym contract', material:'m', task:'What do you tell them?', worked:'w', needs:[2], skills:['1.2', '2.1', '9.9', 'x'] };
  const r = readAgain(x, ideas); eq(r.ideas, ['1', '2']); eq(r.skills, ['k2', 'k3']); eq(r.leak, false);
  ok(readAgain({ ...x, task:'Which conditions are necessary, and which sufficient?' }, ideas).leak); eq(readAgain({ ...x, worked:'' }, ideas), null); ok(!givesAway('Is the rate fair?', 'Base rates'));
});
test('a reply needs a verdict, and says which ideas were used', () => {
  eq(readAgainReply({ feedback:'f' }, { ideas:['1'] }), null); eq(readAgainReply({ sound:true, feedback:'f', used:[2, 5], redo:'r' }, { ideas:['1', '2'] }), { sound:true, used:['2'], feedback:'f', redo:'', shows:'', doubt:'' });
});
test('two devices: the attempt that got further is kept, and cases sync', () => {
  const a = { id:'c', at:1, edited:9, answer:'x' }, b = { id:'c', at:1, edited:2, doneAt:2, reply:{ sound:true } }; eq(mergeCase(a, b).doneAt, 2); eq(mergeCase(b, a).doneAt, 2);
});
test('old cases keep their result and drop the long text', () => {
  const r = trimCases(Array.from({ length:45 }, (_, i) => ({ ...kase(['1'], i + 1), material:'long', worked:'long' }))); eq(r.length, 45); ok(r[0].material); eq(r[44].material, undefined); ok(r[44].reply.sound);
});
