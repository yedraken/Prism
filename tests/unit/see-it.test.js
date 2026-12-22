// Choosing pictures and videos: what counts as a match, what is refused, and how results pages are read.
const { loadCore, test, eq, ok } = require('../unit.js');
const { readLooks, seeFit, seeScore, readPicks, wikiThumb, parseYouTube, mergeQuestion, mergeCourse } = loadCore();
test('only specific things to look for are kept, at most 3 pictures and 2 videos', () => {
  const r = readLooks([{ kind:'image', find:'truth table implication', shows:'s' }, { kind:'image', find:'Truth table  implication' }, { find:'' }, { kind:'image', find:'Venn diagram syllogism' }, { kind:'image', find:'logic gates AND OR' }, { kind:'image', find:'fourth one' }, { kind:'video', find:'conditional logic explained' }, null]);
  eq(r.map(x => x.kind[0] + ':' + x.find), ['i:truth table implication', 'i:Venn diagram syllogism', 'i:logic gates AND OR', 'v:conditional logic explained']); eq(readLooks('x'), []);
});
test('short words count, joined file names are split, and "diagram" alone is not a match', () => {
  ok(seeScore({ title:'DNA replication fork' }, 'DNA replication diagram') > 0); ok(seeScore({ title:'TruthTable2' }, 'truth table') > 0);
  eq(seeScore({ title:'Wiring diagram of a house' }, 'truth table diagram'), 0); eq(seeFit({ title:'War' }, 'Cold War'), .5);
});
test('a caption can make a match when the file name says nothing', () => {
  ok(seeScore({ title:'Fig 2', caption:'The nephron, with the loop of Henle dipping into the medulla' }, 'loop of Henle nephron') > 0); eq(seeScore({ title:'Fig 2' }, 'loop of Henle nephron'), 0);
});
test('icons, flags and tiny pictures lose, unless they are what was asked for', () => {
  ok(seeScore({ title:'Heart icon' }, 'heart') <= 0); ok(seeScore({ title:'Roman coin of Augustus' }, 'Roman coin Augustus') > 5); eq(seeScore({ title:'Heart', w:80, h:80 }, 'heart'), 0);
});
test('a choice must be a real result, chosen once, with a reason', () => {
  const r = readPicks({ pictures:[{ id:'P9', section:1, look:'x' }, { id:'P1', section:9, look:'See the third row.' }, { id:'P1', look:'again' }, { id:'P2', look:' ' }], videos:[{ id:'V1', why:'Shows it moving.' }] }, [{ id:'P1' }, { id:'P2' }], [{ id:'V1' }], 3);
  eq(r.pics.map(x => [x.it.id, x.section, x.note]), [['P1', 3, 'See the third row.']]); eq(r.vids.length, 1); eq(readPicks(null, [], [], 1), { pics:[], vids:[] });
});
test('Wikimedia pictures are asked for at a width it serves', () => {
  const u = w => `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.svg/${w}px-X.svg.png`;
  eq(wikiThumb(u(900)), u(960)); eq(wikiThumb(u(960)), u(960)); eq(wikiThumb(u(480)), u(500)); eq(wikiThumb('https://img.test/900px-x.png'), 'https://img.test/900px-x.png');
  eq(wikiThumb('https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.pdf/page1-900px-X.pdf.jpg'), 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.pdf/page1-960px-X.pdf.jpg');
});
test('a YouTube results page is read from its data, in either layout, whatever the order', () => {
  const d = { contents:[{ videoRenderer:{ lengthText:{ simpleText:'9:59' }, ownerText:{ runs:[{ text:'Wi-Phi' }] }, viewCountText:{ simpleText:'1,204 views' }, title:{ runs:[{ text:'If "P" then {Q}' }] }, videoId:'AAAAAAAAAAA', detailedMetadataSnippets:[{ snippetText:{ runs:[{ text:'About ' }, { text:'conditionals' }] } }] } },
    { lockupViewModel:{ contentId:'BBBBBBBBBBB', contentType:'LOCKUP_CONTENT_TYPE_VIDEO', metadata:{ lockupMetadataViewModel:{ title:{ content:'Truth tables' }, metadata:{ contentMetadataViewModel:{ metadataRows:[{ metadataParts:[{ text:{ content:'A Channel' } }] }] } } } }, contentImage:{ x:[{ text:'12:30' }] } } }, { lockupViewModel:{ contentId:'PLxxxxxxxxx', contentType:'LOCKUP_CONTENT_TYPE_PLAYLIST' } }] };
  const r = parseYouTube(`<script>var ytInitialData = ${JSON.stringify(d)};</script>`);
  eq(r.map(x => [x.id, x.title, x.by, x.len, x.views, x.about]), [['AAAAAAAAAAA', 'If "P" then {Q}', 'Wi-Phi', '9:59', 1204, 'About conditionals'], ['BBBBBBBBBBB', 'Truth tables', 'A Channel', '12:30', 0, '']]);
  eq(parseYouTube('ytInitialData = {broken'), []);
});
test('two devices: pictures found on either are kept, and one you removed stays removed', () => {
  const see = (at, n, x) => ({ at, pics:Array.from({ length:n }, (_, i) => ({ full:'p' + i })), vids:[], ...x }), step = (s, x) => ({ id:'q', at:1, edited:1, steps:[{ id:'s', at:1, edited:1, stage:'learn', answer:'a', see:s, ...x }] });
  eq(mergeQuestion(step(see(5, 2)), step(undefined, { stage:'done' })).steps[0].see.pics.length, 2); eq(mergeQuestion(step(see(5, 2)), step(see(5, 1, { edited:9 }))).steps[0].see.pics.length, 1);
  const course = (s, x) => ({ id:'c', at:0, edited:1, lessons:[{ name:'L', skills:[{ id:'k' }], edited:1, body:{ generation:'g', sections:[], see:s }, ...x }] });
  eq(mergeCourse(course(see(5, 2)), course(undefined, { edited:8 })).lessons[0].body.see.pics.length, 2); eq(mergeCourse(course(see(5, 2), { edited:8 }), course(see(5, 1, { edited:9 }))).lessons[0].body.see.pics.length, 1);
});
