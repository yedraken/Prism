const { loadCore, test, eq, ok } = require('../unit.js'), C = loadCore();
const tb = C.parseTable('Pressure,GFR,"Note, quoted"\n60,40,low\n80,90,"a ""mid"" one"\n100,120,high');
test('parseTable reads quoted fields and doubled quotes', () => eq([tb.cols, tb.rows[1][2], tb.rows.length], [['Pressure', 'GFR', 'Note, quoted'], 'a "mid" one', 3]));
test('parseTable reads tab-separated files', () => eq(C.parseTable('a\tb\n1\t2').cols, ['a', 'b']));
test('a table needs a header and a row', () => { let e = ''; try { C.parseTable('only'); } catch (x) { e = x.message; } ok(/header row/.test(e)); });
test('number columns are told apart from text', () => eq([C.isNumCol(tb, 0), C.isNumCol(tb, 2)], [true, false]));
test('the summary gives each column\'s range', () => ok(/GFR: numbers from 40 to 120/.test(C.tableSummary(tb, 'T'))));
test('chart axes use round steps', () => eq((C.chartSvg(C.parseTable('x,y\n1,10\n2,20\n3,25'), { x:'x', y:['y'], kind:'line' }).match(/class="yl"[^>]*>[^<]*/g) || []).map(s => s.split('>')[1]), ['0', '10', '20', '30']));
test('a chart of a text column is refused', () => eq(C.chartSvg(tb, { x:'Pressure', y:['Note, quoted'] }), ''));
const SRC = 'Aldosterone raises sodium reabsorption. Sodium reabsorption raises blood volume. Blood volume raises blood pressure. Aldosterone raises potassium secretion.';
const D = { kind:'causal', title:'t', nodes:[['a', 'Aldosterone'], ['b', 'Sodium reabsorption'], ['c', 'Blood volume'], ['d', 'Blood pressure'], ['k', 'Potassium secretion'], ['z', 'Unrelated box']].map(([id, label]) => ({ id, label })),
  edges:[['a', 'b'], ['b', 'c'], ['c', 'd'], ['a', 'k']].map(([from, to]) => ({ from, to, sign:'+' })) };
const r = C.checkDiagram(D, SRC.toLowerCase(), SRC), d = r.d;
test('checkDiagram keeps a grounded map and drops a loose box', () => ok(r.ok && d.nodes.length === 5 && !d.nodes.some(n => n.id === 'z'), JSON.stringify(r).slice(0, 300)));
test('a three-box chain is refused: the sentence says as much', () => eq(C.checkDiagram({ kind:'causal', title:'t', nodes:D.nodes.slice(0, 3), edges:D.edges.slice(0, 2) }, SRC.toLowerCase(), SRC).ok, false));
test('blocking a box lowers everything downstream along + links', () => { const k = C.knockEffects(d, 'a', -1); eq(['b', 'c', 'd', 'k'].map(k.effect), [-1, -1, -1, -1]); });
test('a negative link flips the effect, and a feedback loop back to the start is offset', () => {
  const g = { edges:[{ from:'a', to:'b', sign:'+' }, { from:'b', to:'c', sign:'-' }, { from:'c', to:'a', sign:'+' }] }, k = C.knockEffects(g, 'a', 1);
  eq([k.effect('b'), k.effect('c')], [1, -1]);
});
test('two routes of opposite sign make the outcome mixed', () => {
  const g = { edges:[{ from:'a', to:'b', sign:'+' }, { from:'a', to:'c', sign:'+' }, { from:'b', to:'d', sign:'+' }, { from:'c', to:'d', sign:'-' }] };
  eq(C.knockEffects(g, 'a', 1).effect('d'), 0);
});
