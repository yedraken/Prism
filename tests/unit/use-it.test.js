// Using a lesson on something real: what counts as a usable case or reply, and how two devices' cases are joined.
const { loadCore, test, eq, ok } = require('../unit.js');
const { readUses, readUseReply, mergeUses, mergeCourse } = loadCore();
const c = (where, x = {}) => ({ where, material:'m', task:'t', worked:'w', covers:[1], ...x });
test('only complete, different cases are kept, with skill numbers that exist', () => {
  const r = readUses({ uses:[c('A', { covers:[1, 9, 'x'] }), c('a'), c('B', { worked:'' }), c('C'), c('D'), c('E')] }, 2);
  eq(r.map(x => x.where), ['A', 'C', 'D']); eq(r[0].covers, [1]); eq(readUses(null), []);
});
test('a reply needs a verdict and a reason', () => {
  eq(readUseReply({ feedback:'f' }), null); eq(readUseReply({ sound:true }), null);
  const r = readUseReply({ sound:true, feedback:'f', redo:'hint', shows:'s' }); eq(r.redo, ''); ok(r.fits); eq(readUseReply({ sound:false, feedback:'f', redo:'hint', fits:false }).fits, false);
});
test('cases from two devices are both kept, and the better attempt wins', () => {
  const a = [{ id:'1', at:1, edited:5, answer:'x', reply:{ sound:true } }, { id:'2', at:2, edited:5 }], b = [{ id:'1', at:1, edited:90, answer:'y' }, { id:'3', at:3, edited:1 }], m = mergeUses(a, b);
  eq(m, mergeUses(b, a)); eq(m.map(x => x.id), ['1', '2', '3']); ok(m[0].reply.sound);
  const L = uses => ({ id:'c', at:0, edited:1, lessons:[{ name:'L', skills:[{ id:'s' }], edited:1, uses }] }); eq(mergeCourse(L(a), L(b)).lessons[0].uses.length, 3); eq(mergeCourse(L(undefined), L(b)).lessons[0].uses.length, 2);
});
