/* ---------- Points, levels, streaks, goals and badges ----------
   Each device keeps one row a day, so two devices add up and nothing is ever counted twice. Points only go up.
   Opening PRISM earns some. Remembering and using what you've learned earns more. */
const POINTS = { open:10, card:2, right:5, saved:10, idea:5, almost:2, skill:15, tried:4, lesson:50, case:25, deep:60, combo:10, goals:30, session:15 };
const levelStart = n => 50 * n * (n - 1); // 0, 100, 300, 600, 1000, 1500…
function levelOf(xp) { let n = 1; while (xp >= levelStart(n + 1)) n++; return { n, at:xp - levelStart(n), of:levelStart(n + 1) - levelStart(n), name:LEVEL_NAMES[Math.min(LEVEL_NAMES.length - 1, Math.floor((n - 1) / 2))] }; }
const LEVEL_NAMES = ["Curious", "Reader", "Questioner", "Thinker", "Reasoner", "Scholar", "Sage", "Polymath"];
const dayBack = (d, n = 1) => { const [y, m, dd] = d.split("-").map(Number), x = new Date(y, m - 1, dd - n), p = v => String(v).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
/* Days in a row up to today. Today still counts as open until it ends. One missed day a week is a rest day and doesn't break it. */
function streakOf(days, today) {
  const set = days instanceof Set ? days : new Set(days), now = set.has(today); let d = now ? today : dayBack(today), n = 0, since = 7, rests = 0;
  for (;;) { if (set.has(d)) { n++; since++; } else if (n && since >= 6 && set.has(dayBack(d)) || !n && !now && since >= 7 && set.has(dayBack(d))) { since = 0; rests++; } else break; d = dayBack(d); }
  return { n, now, rests };
}
const bestStreak = days => { const set = new Set(days); let best = 0; set.forEach(d => { best = Math.max(best, streakOf(set, d).n); }); return best; };
const openPoints = streak => POINTS.open + 2 * Math.min(10, Math.max(0, streak - 1));
/* What the rows add up to. */
function rewardTotals(rows, today, more = []) {
  const n = {}, day = {}, days = new Set(more); let xp = 0, todayXp = 0; const badges = new Set();
  (rows || []).forEach(r => { xp += r.xp || 0; (r.badges || []).forEach(b => badges.add(b)); if (r.day) days.add(r.day); if (r.day === today) todayXp += r.xp || 0; Object.entries(r.n || {}).forEach(([k, v]) => { n[k] = (n[k] || 0) + v; if (r.day === today) day[k] = (day[k] || 0) + v; }); });
  return { xp, today:todayXp, n, day, days, badges, level:levelOf(xp), streak:streakOf(days, today) };
}
/* Today's surprise: usually small, now and then big. The day decides, so it's the same on every device. */
const giftOf = day => { const r = mixText("gift" + day) % 100; return r < 5 ? 100 : r < 20 ? 40 : r < 50 ? 20 : 10; };
/* Three small goals, only from what's possible today. */
function goalsFor(day, { due = 0, ideas = 0, session = false, skills = false }) {
  const all = [due >= 3 && { k:"cards", need:Math.min(10, due), text:`Review ${Math.min(10, due)} cards` }, ideas >= 1 && { k:"idea", need:Math.min(2, ideas), text:`Check ${ideas === 1 ? "one idea" : "two ideas"} in a lesson` }, session && { k:"session", need:1, text:"Finish today's session" }, skills && { k:"skill", need:1, text:"Get one practice question right" }, { k:"xp", need:60, text:"Earn 60 points" }].filter(Boolean);
  const place = g => mixText(day + g.k); return all.length <= 3 ? all : [...all.slice(0, -1).sort((a, b) => place(a) - place(b)).slice(0, 2), all.at(-1)];
}
const goalNow = (g, t) => Math.min(g.need, g.k === "xp" ? t.today : g.k === "cards" ? (t.day.card || 0) : t.day[g.k] || 0);
const BADGES = [
  ["days3", "Three in a row", "Come back 3 days running", s => s.best, 3], ["days7", "A whole week", "A 7-day streak", s => s.best, 7], ["days30", "Part of the day", "A 30-day streak", s => s.best, 30], ["days100", "Hundred days", "A 100-day streak", s => s.best, 100],
  ["cards25", "Warming up", "Review 25 cards", s => s.n.card, 25], ["cards250", "Well drilled", "Review 250 cards", s => s.n.card, 250], ["cards1000", "Thousand up", "Review 1,000 cards", s => s.n.card, 1000],
  ["saved5", "Back from the brink", "Recall 5 cards you'd probably lost", s => s.n.saved, 5], ["combo3", "On a roll", "Get 5 cards right in a row, 3 times", s => s.n.combo, 3],
  ["ideas10", "Ten ideas", "Check 10 ideas in lessons", s => s.n.idea, 10], ["skills10", "Did it yourself", "Get 10 practice questions right", s => s.n.skill, 10], ["skills50", "Second nature", "Get 50 practice questions right", s => s.n.skill, 50],
  ["lesson1", "First lesson", "Finish a lesson", s => s.n.lesson, 1], ["lesson10", "Ten lessons", "Finish 10 lessons", s => s.n.lesson, 10],
  ["case1", "Out in the wild", "Use an idea on a real situation", s => s.n.case, 1], ["case10", "Useful person", "Use ideas on 10 real situations", s => s.n.case, 10], ["deep1", "The deep end", "Take a problem apart", s => s.n.deep, 1],
  ["level5", "Level 5", "Reach level 5", s => s.level.n, 5], ["level10", "Level 10", "Reach level 10", s => s.level.n, 10]
].map(([id, name, how, have, need]) => ({ id, name, how, have, need }));
function badgeState(t) { const s = { ...t, best:bestStreak(t.days) }; return BADGES.map(b => { const have = Math.min(b.need, b.have(s) || 0); return { id:b.id, name:b.name, how:b.how, need:b.need, have, got:t.badges.has(b.id) || have >= b.need }; }); }
