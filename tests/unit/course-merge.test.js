// Guided courses merge lesson by lesson, so work on two devices survives.
const { loadCore, test, eq, ok } = require('../unit.js');
const { mergeCourse, stampLessons, lessonKey } = loadCore();
const copy = x => JSON.parse(JSON.stringify(x));
const h = (at, pass = true, kind = 'practice') => ({ at, kind, pass, note:'' });
const lesson = (n, x = {}) => ({ name:'L' + n, goal:'g', skills:[{ id:'s' + n, name:'k' + n }], ...x });
const body = (g, x = {}) => ({ generation:g, why:g, sections:[{ text:'a', check:{ question:'q1' } }, { text:'b', check:{ question:'q2' } }], tasks:[], ...x });
const course = (x = {}) => ({ id:'c', title:'Bio', at:0, rev:1, edited:100, planned:10, lessons:[lesson(1), lesson(2), lesson(3)], ...x });
const names = c => c.lessons.map(u => u.name).join(',');
const both = (a, b, fn) => { fn(mergeCourse(copy(a), copy(b))); fn(mergeCourse(copy(b), copy(a))); };

test('a lesson finished on one device survives a busier copy on the other', () => {
  const phone = course({ rev:12, edited:200, at:1 }), laptop = course({ rev:900, edited:300 });
  Object.assign(phone.lessons[0], { done:true, completedAt:150, body:body('p'), edited:150 }); phone.lessons[0].skills[0].history = [h(150)];
  Object.assign(laptop.lessons[1], { body:body('l'), edited:290 });
  both(phone, laptop, m => { ok(m.lessons[0].done && m.lessons[0].body && m.lessons[1].body); eq(m.lessons[0].skills[0].history.length, 1); eq(m.at, 1); eq(m.rev, 900); });
});
test('skill results from both devices are joined in order, without doubles', () => {
  const a = course(), b = course(); a.lessons[0].skills[0].history = [h(1), h(3, false)]; b.lessons[0].skills[0].history = [h(1), h(2)];
  both(a, b, m => eq(m.lessons[0].skills[0].history.map(x => x.at), [1, 2, 3]));
});
test('the latest word on a gap wins', () => {
  const a = course(), b = course(); a.lessons[0].skills[0].gap = { code:'concept', at:5 }; b.lessons[0].skills[0].gap = { code:'concept', at:5, resolved:9 };
  both(a, b, m => eq(m.lessons[0].skills[0].gap.resolved, 9));
});
test('answers to the same lecture are joined, but not across different questions', () => {
  const a = course(), b = course(); a.lessons[0] = lesson(1, { body:body('g'), edited:5, responses:{ 0:{ rated:true, pass:true }, 1:{ rated:true } }, recall:{ 0:true } }); b.lessons[0] = lesson(1, { body:body('g'), edited:6 });
  b.lessons[0].body.sections[1].check.question = 'rewritten';
  both(a, b, m => { ok(m.lessons[0].responses[0].pass); eq(m.lessons[0].recall[0], true); ok(!m.lessons[0].responses[1]); });
});
test('a removed lesson stays removed, unless it was studied again later', () => {
  const a = course({ removed:[{ id:'s2', at:50 }], planned:50 }), b = course(); a.lessons.splice(1, 1);
  both(a, b, m => eq(names(m), 'L1,L3'));
  b.lessons[1].edited = 60; b.lessons[1].body = body('x'); both(a, b, m => eq(names(m), 'L1,L2,L3'));
});
test('lessons added on each device are both kept, each after its neighbour', () => {
  const a = course(), b = course(); a.lessons.splice(1, 0, lesson('A', { edited:20 })); b.lessons.push(lesson('B', { edited:20 })); b.planned = 20;
  both(a, b, m => eq(names(m), 'L1,LA,L2,L3,LB'));
});
test('combined lessons split again if one part was studied on the other device', () => {
  const a = course({ planned:50 }), b = course(), parts = a.lessons.splice(0, 2); a.lessons.unshift({ ...lesson('1+2'), skills:[...parts[0].skills, ...parts[1].skills], joined:parts });
  both(a, b, m => eq(names(m), 'L1+2,L3'));
  Object.assign(b.lessons[1], { body:body('x'), edited:60 }); both(a, b, m => { eq(names(m), 'L1,L2,L3'); ok(m.lessons[1].body); });
});
test('merging again changes nothing, and an identical copy is left exactly as it was', () => {
  const a = course({ edited:200 }), b = course(); Object.assign(a.lessons[0], { done:true, body:body('p'), edited:150 }); b.lessons[1].edited = 90;
  const m = mergeCourse(a, b); eq(mergeCourse(copy(a), copy(m)), m); eq(mergeCourse(copy(b), copy(m)), m); eq(mergeCourse(copy(b), copy(b)), b);
});
test('both devices end up with the same lessons', () => {
  const a = course({ edited:200 }), b = course({ edited:300 }); Object.assign(a.lessons[0], { body:body('p'), edited:150 }); Object.assign(b.lessons[0], { body:body('q'), edited:160 }); a.lessons[1].skills[0].history = [h(4)];
  eq(mergeCourse(copy(a), copy(b)).lessons, mergeCourse(copy(b), copy(a)).lessons);
});
test('courses saved before lessons had dates still merge', () => {
  const a = { id:'c', at:1, rev:9, edited:9, lessons:[lesson(1, { done:true, body:body('p') }), lesson(2)] }, b = { id:'c', at:0, rev:40, edited:40, lessons:[lesson(1), lesson(2, { body:body('q') })] };
  both(a, b, m => ok(m.lessons[0].done && m.lessons[1].body));
});
test('typing or changing view does not date a lesson, but real work does', () => {
  const old = course(), now = copy(old); now.lessons[0].draft = 'typing'; now.lessons[1].viewMode = 'scroll'; now.lessons[2].phase = 1;
  stampLessons(now, old, 500); eq(now.lessons.map(u => u.edited || 0), [0, 0, 500]); eq(now.planned, 10);
});
test('removing is recorded, and combining is not mistaken for removing', () => {
  const old = course(), cut = copy(old); cut.lessons.splice(1, 1); eq(stampLessons(cut, old, 500).removed, [{ id:'s2', at:500 }]);
  const joined = copy(old), parts = joined.lessons.splice(0, 2); joined.lessons.unshift({ ...lesson('x'), skills:parts.flatMap(p => p.skills), joined:parts }); eq(stampLessons(joined, old, 500).removed, undefined);
  ok(lessonKey(joined.lessons[0]) !== lessonKey(parts[0]));
});
