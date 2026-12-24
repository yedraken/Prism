// Finding lectures: what is searched for, and which results are kept. The shapes are cut down from a real YouTube page, December 2026.
const { loadCore, test, eq, ok } = require('../unit.js');
const { watchIdeas, watchQuery, watchSent, watchUrl, parseYouTubeLists, parseYouTube, watchPick, watchViews } = loadCore();
const TERMS = 'truth-functional connectives, inclusive disjunction, exclusive disjunction, propositional logic';
const lockup = (kind, id, title, by, badge) => ({ lockupViewModel:{ contentId:id, contentType:'LOCKUP_CONTENT_TYPE_' + kind, contentImage:{ collectionThumbnailViewModel:{ primaryThumbnail:{ thumbnailViewModel:{ image:{ sources:[{ url:'https://i.ytimg.com/vi/AVl3wK2yTEc/hq720.jpg?x=1' }] }, overlays:[{ thumbnailBadges:[{ thumbnailBadgeViewModel:{ text:badge } }] }] } } } },
  metadata:{ lockupMetadataViewModel:{ title:{ content:title }, metadata:{ contentMetadataViewModel:{ metadataRows:[{ metadataParts:[{ text:{ content:by } }, { text:{ content:'Playlist' } }] }, { isSpacerRow:true }, { metadataParts:[{ text:{ content:'Truth tables · 9:12' } }] }, { metadataParts:[{ text:{ content:'View full playlist' } }] }] } } } } } });
const page = list => `<script>var ytInitialData = ${JSON.stringify({ contents:list })};</script>`;
test('a lesson searches for one idea at a time, with its course', () => {
  eq(watchIdeas('Propositional logic', TERMS), ['truth-functional connectives', 'inclusive disjunction', 'exclusive disjunction']);
  eq(watchQuery('Propositional logic', 'inclusive disjunction'), 'Propositional logic inclusive disjunction');
  eq(watchQuery('Heart', 'heart anatomy'), 'heart anatomy'); eq(watchQuery('Heart', ''), 'Heart'); eq(watchQuery('Heart', 'heart'), 'Heart');
});
test('the kind of video is asked for once', () => {
  eq(watchSent('bayes theorem', 'lecture'), 'bayes theorem lecture'); eq(watchSent('bayes theorem explained', 'short'), 'bayes theorem explained');
  eq(watchUrl('a & b', 'series'), 'https://www.youtube.com/results?search_query=a%20%26%20b%20lectures&sp=EgIQAw%3D%3D');
});
test('playlists and courses are read, and automatic mixes are not', () => {
  const text = page([lockup('PLAYLIST', 'PLgu5coy8cFCHEBhwVNso1GTux6DnUUkvP', 'Propositional Logic: The Complete Crash Course', 'andreas', '7 videos'), lockup('COURSE', 'PLKI1h_nAkaQq5MDWlKXu0jeZmLDt-51on', 'Logic 101 Full Course', 'William Spaniel', '50 lessons'), lockup('PLAYLIST', 'RDAVl3wK2yTEcAAAA', 'Mix', 'YouTube', '50+ videos'), lockup('VIDEO', 'AVl3wK2yTEc', 'One video', 'x', '9:00')]), r = parseYouTubeLists(text);
  eq(r.map(x => [x.title, x.by, x.count, x.course]), [['Propositional Logic: The Complete Crash Course', 'andreas', 7, false], ['Logic 101 Full Course', 'William Spaniel', 50, true]]);
  eq(r[0].about, 'Truth tables · 9:12'); ok(r[0].thumb.startsWith('https://i.ytimg.com/vi/')); eq(parseYouTube(text).map(x => x.title), ['One video']); eq(parseYouTubeLists('nothing here'), []);
});
test('only the right length is kept, best first, each once', () => {
  const v = (url, title, secs, score, x = {}) => ({ url, title, by:'c', secs, score, ...x }), list = [v('a', 'Short', 300, 9), v('b', 'Long', 3000, 8), v('b', 'Long', 3000, 8), v('c', 'Better', 4000, 12), v('d', 'Off topic', 3000, 0), v('e', 'Live, no length', 0, 9)];
  eq(watchPick(list, 'lecture').map(x => x.url), ['c', 'b']); eq(watchPick(list, 'short').map(x => x.url), ['a']);
  eq(watchPick([v('p', 'P', 0, 5, { count:12 }), v('q', 'Q', 0, 9, { count:1 })], 'series').map(x => x.url), ['p']);
});
test('views are short to read', () => eq([1353543, 235810, 297, 0, 23000000].map(watchViews), ['1.4M views', '236K views', '297 views', '', '23M views']));
