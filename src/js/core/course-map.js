/* ---------- The map of a course ----------
   Lessons sit in rows, and every arrow runs down to a lesson that builds on the one above. Two lessons side by side don't need each other.
   Everything is measured in hundredths of the width, so the drawing fits any screen and its boxes can be as tall as their words need. */
const MAP_LANE = 2, MAP_GAP = 4, MAP_ALONE = 68;
/* parents[i] lists the lessons that lesson i builds on, all of them earlier ones. */
function courseMap(parents) {
  const N = parents.length, under = []; parents.forEach(list => { const s = new Set(); list.forEach(p => { s.add(p); under[p].forEach(a => s.add(a)); }); under.push(s); });
  // An arrow that only repeats a longer way round is left out: if 7 builds on 6, and 8 on both, 6 is reached through 7.
  const near = parents.map(list => list.filter(p => !list.some(q => q !== p && under[q].has(p))));
  const row = [], held = []; near.forEach((list, i) => { let r = list.length ? Math.max(...list.map(p => row[p])) + 1 : i ? row[i - 1] : 0; while (held[r] >= 2) r++; row.push(r); held[r] = (held[r] || 0) + 1; });
  const rows = held.map(() => []), cell = new Map(), at = (r, i, lane) => { const k = `${r}|${i}|${lane}`; if (!cell.has(k)) { const c = { i, lane, r, up:[], down:[] }; cell.set(k, c); rows[r].push(c); } return cell.get(k); };
  row.forEach((r, i) => at(r, i, false));
  // A long arrow holds a lane in each row it passes. Arrows from the same lesson share one.
  const joins = new Map(); near.forEach((list, i) => list.forEach(p => { let from = at(row[p], p, false); for (let r = row[p] + 1; r <= row[i]; r++) {
    const to = r === row[i] ? at(r, i, false) : at(r, p, true), k = `${r}|${p}|${to.i}|${to.lane}`; if (!joins.has(k)) { joins.set(k, { r:r - 1, from, to, links:[] }); from.down.push(to); to.up.push(from); } joins.get(k).links.push([p, i]); from = to; } }));
  const links = [...joins.values()], mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const spot = c => rows[c.r].indexOf(c), crossed = () => { let n = 0; links.forEach((a, k) => links.slice(k + 1).forEach(b => { if (a.r === b.r && (spot(a.from) - spot(b.from)) * (spot(a.to) - spot(b.to)) < 0) n++; })); return n; };
  let best = { n:crossed(), rows:rows.map(l => [...l]) };
  for (let s = 0; s < 12 && best.n; s++) {
    (s % 2 ? [...rows].reverse() : rows).forEach(line => { const key = new Map(line.map((c, k) => { const by = s % 2 ? c.down : c.up; return [c, by.length ? mean(by.map(x => spot(x) / Math.max(1, rows[x.r].length - 1))) : k / Math.max(1, line.length - 1)]; })); line.sort((a, b) => key.get(a) - key.get(b)); });
    const n = crossed(); if (n < best.n) best = { n, rows:rows.map(l => [...l]) };
  }
  rows.forEach((line, r) => { line.splice(0, line.length, ...best.rows[r]); });
  rows.forEach(line => { const cards = line.filter(c => !c.lane).length, room = 100 - (line.length - cards) * MAP_LANE - (line.length - 1) * MAP_GAP; let x = 0; line.forEach(c => { c.w = c.lane ? MAP_LANE : cards > 1 ? room / cards : Math.min(MAP_ALONE, room); c.x = x + c.w / 2; x += c.w + MAP_GAP; }); });
  for (let s = 0; s < 14; s++) (s % 2 ? [...rows].reverse() : rows).forEach(line => {
    const by = c => s % 2 ? c.down : c.up, apart = k => (line[k - 1].w + line[k].w) / 2 + MAP_GAP, want = line.map(c => by(c).length ? mean(by(c).map(x => x.x)) : c.lane || line.length > 1 ? c.x : 50);
    line.forEach((c, k) => { c.x = Math.max(want[k], k ? line[k - 1].x + apart(k) : c.w / 2); });
    for (let k = line.length - 1; k >= 0; k--) line[k].x = Math.min(line[k].x, k === line.length - 1 ? 100 - line[k].w / 2 : line[k + 1].x - apart(k + 1));
  });
  const n2 = v => +v.toFixed(2);
  return { under, crossings:best.n, rows:rows.map(line => ({ cards:line.filter(c => !c.lane).map(c => ({ i:c.i, x:n2(c.x), w:n2(c.w) })), lanes:line.filter(c => c.lane).map(c => ({ x:n2(c.x), links:links.filter(l => l.from === c).flatMap(l => l.links) })) })),
    joins:held.slice(1).map((_, r) => links.filter(l => l.r === r).map(l => ({ x1:n2(l.from.x), x2:n2(l.to.x), arrow:!l.to.lane, links:l.links }))) };
}
/* Whether an arrow is part of how one lesson is reached from what it builds on, or of how the next ones are reached from it. */
function mapLit(map, parents, pick, [a, b]) {
  const reach = (from, to) => (a === from || map.under[a].has(from)) && (b === to || map.under[to].has(b));
  return parents[pick].some(p => reach(p, pick)) || parents.some((list, i) => list.includes(pick) && reach(pick, i));
}
/* Lesson one is planned by itself, ahead of the others, so its skills have ids that the finished plan never saw.
   This points the other lessons at them. from and to are the same skills in the same order. */
function relinkSkills(lessons, from, to) {
  const swap = new Map(from.map((id, k) => [id, to[k]]).filter(([, t]) => t));
  lessons.forEach(u => { if (u.requires?.some(id => swap.has(id))) u.requires = [...new Set(u.requires.map(id => swap.get(id) || id))]; });
}
/* Up to 4.8.0 that step was missing, so in saved courses nothing led on from lesson one. The lost ids can be told from those of a
   removed lesson only when they match lesson one's skills in number and no lesson already builds on it. Otherwise nothing is changed. */
function mendFirstLesson(lessons) {
  const first = lessons[0]?.skills?.map(s => s.id) || []; if (!first.length || lessons[0].requires?.length || lessons.some(u => u.requires?.some(id => first.includes(id)))) return;
  const known = new Set(lessons.flatMap(u => (u.skills || []).map(s => s.id))), lost = [...new Set(lessons.flatMap(u => u.requires || []))].filter(id => !known.has(id));
  if (lost.length === first.length) relinkSkills(lessons, lost, first);
}
