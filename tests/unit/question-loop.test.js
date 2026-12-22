// The short learning loop: what counts as a usable answer, and how two devices' steps are joined.
const { loadCore, test, eq, ok } = require('../unit.js');
const { newStep, readTeaching, readReply, readCase, mergeQuestion, nextDepth, currentStep, deepest, questionTrial, DEPTHS } = loadCore();
const copy = x => JSON.parse(JSON.stringify(x));
const long = 'Rome did not fall in a day. '.repeat(8), refs = [{ id:'S1', label:'Fall of Rome', url:'https://x', text:'The western empire lost its African tax base in 439 when Carthage was taken by the Vandals.' }];
const kase = { question:'A state loses its richest province. What goes first?', options:[{ text:'Its army', trap:'' }, { text:'Its language', trap:'Mixes up slow and fast change.' }, { text:'Its laws', trap:'Laws cost little.' }], answer:1, why:'Soldiers are paid from tax.' };

test('a complete answer is read, with only real quotations kept', () => {
  const t = readTeaching({ reaction:'r', answer:long, key:'Tax pays for armies.', case:kase, evidence:[{ source:'S1', quote:'lost its African tax base in 439 when Carthage was taken' }, { source:'S1', quote:'Rome was invaded by a million soldiers overnight' }, { source:'S9', quote:'lost its African tax base in 439' }] }, refs);
  eq(t.support.length, 1); eq(t.case.answer, 0); eq(t.case.traps[1], 'Mixes up slow and fast change.');
});
test('a broken case never costs you the answer', () => { const t = readTeaching({ answer:long, key:'k', case:{ ...kase, answer:7 } }); ok(t.answer); eq(t.case, null); });
test('an answer with nothing in it is refused', () => { eq(readTeaching({ answer:'Too short.', key:'k' }), null); eq(readTeaching({ answer:long }), null); eq(readTeaching(null), null); });
test('repeated or missing options are refused', () => { eq(readCase({ ...kase, options:['Same', 'same', 'Other'] }), null); eq(readCase({ ...kase, options:['One'] }), null); eq(readCase({ ...kase, why:'' }), null); });
test('a second look that disagrees raises a doubt, and agreement does not', () => {
  const s = { question:'Q?', depth:1, case:readCase(kase) };
  eq(readReply({ feedback:'f', caseAnswer:1 }, s).doubt, ''); ok(readReply({ feedback:'f', caseAnswer:2 }, s).doubt); eq(readReply({ feedback:'f', caseAnswer:0, caseNote:'Two fit.' }, s).doubt, 'Two fit.'); eq(readReply({ feedback:'f' }, s).doubt, '');
});
test('next questions are cleaned, and never repeat this one', () => {
  const r = readReply({ feedback:'f', solid:'yes', next:[{ kind:'deeper', question:'q?' }, { kind:'odd', question:'New?' }, { question:'New?' }, {}] }, { question:'Q?', depth:1 });
  eq(r.next, [{ kind:'challenge', question:'New?', search:'' }]); eq(r.solid, false); eq(readReply({}, { question:'Q?' }), null);
});
test('only going deeper adds depth, and it stops at the last level', () => { eq(nextDepth({ depth:2 }, 'deeper'), 3); eq(nextDepth({ depth:DEPTHS.length }, 'deeper'), DEPTHS.length); eq(nextDepth({ depth:3 }, 'fix'), 3); eq(nextDepth({ depth:3 }, 'across'), 1); });
test('steps from two devices are both kept, and the copy that got further wins', () => {
  const s = { ...newStep('A?'), id:'a', at:1, edited:5 }, a = { id:'q', at:1, edited:9, rev:3, steps:[{ ...s, stage:'done', now:'x' }] }, b = { id:'q', at:1, edited:20, rev:40, keep:true, steps:[{ ...s, stage:'learn', edited:15 }, { ...newStep('B?'), id:'b', at:2 }] };
  const m = mergeQuestion(copy(a), copy(b)), n = mergeQuestion(copy(b), copy(a)); eq(m.steps.map(x => [x.id, x.stage]), [['a', 'done'], ['b', 'guess']]); eq(m, n); ok(m.keep); eq(mergeQuestion(copy(a), copy(m)), m);
});
test('you come back to the unfinished step, and depth counts only what you finished', () => { const q = { steps:[{ id:1, stage:'done', depth:2 }, { id:2, stage:'case', depth:3 }] }; eq(currentStep(q).id, 2); eq(deepest(q), 2); });
test('the two-week try counts days, and only its own fortnight', () => {
  const D = 864e5, t0 = new Date(2026, 0, 1, 12).getTime(), q = [{ at:t0, steps:[{ doneAt:t0 }, { doneAt:t0 + 1000 }, { doneAt:t0 + 3 * D }, { doneAt:t0 + 20 * D }, {}] }];
  eq(questionTrial(q, t0 + 4 * D), { day:5, over:false, days:2, steps:3 }); ok(questionTrial(q, t0 + 30 * D).over); eq(questionTrial([]), null);
});
