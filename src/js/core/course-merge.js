/* ---------- Guided courses that merge lesson by lesson ----------
   A course is studied on more than one device, so its parts are merged separately: the lesson with more work done wins, then the
   one edited last, and skill results from both sides are joined. Nothing finished on either device is lost.
   Throughout, a is the other copy and b is this device's. On a tie, this device's copy is kept as it is. */
const lessonKey = u => u.joined?.length ? "join:" + u.joined.map(lessonKey).join("+") : String(u.skills?.[0]?.id ?? `${u.name}#0`);
function lessonMap(c) {
  const m = new Map();
  (c?.lessons || []).forEach(u => { let k = lessonKey(u), n = 1; while (m.has(k)) k = `${lessonKey(u)}~${++n}`; m.set(k, u); });
  return m;
}
const lessonWork = u => u?.done ? 2 : u?.body ? 1 : 0;
const sameJson = (x, y) => JSON.stringify(x) === JSON.stringify(y);
/* Only a real change is written, so an unchanged course stays identical and a preview doesn't call it updated. */
const putIf = (o, k, v) => { if (v !== undefined && !sameJson(o[k], v)) o[k] = v; };
const gapTime = g => g ? Math.max(+g.at || 0, +g.resolved || 0, +g.delayed?.at || 0) : -1;
function mergeSkill(other, base) {
  const out = { ...base }, id = h => `${h.at}|${h.kind}|${h.pass}`, mine = base.history || [], have = new Set(mine.map(id)), extra = (other.history || []).filter(h => !have.has(id(h)));
  if (extra.length) out.history = [...mine, ...extra].sort((x, y) => x.at - y.at).slice(-24);
  if ((other.errors || 0) > (base.errors || 0)) out.errors = other.errors;
  if (gapTime(other.gap) > gapTime(base.gap)) out.gap = other.gap;
  if ((other.lastRepair?.at || 0) > (base.lastRepair?.at || 0)) out.lastRepair = other.lastRepair;
  return out;
}
const sameLecture = (x, y) => !!x.body && !!y.body && x.body.generation === y.body.generation && (x.body.generation != null || x.body.why === y.body.why);
function mergeLesson(a, b, aNewer) {
  const wa = lessonWork(a), wb = lessonWork(b), ea = +a.edited || 0, eb = +b.edited || 0;
  const takeA = wa !== wb ? wa > wb : ea !== eb ? ea > eb : !ea && aNewer, base = takeA ? a : b, other = takeA ? b : a, out = { ...base };
  if (base.skills) putIf(out, "skills", base.skills.map(s => { const o = other.skills?.find(x => x.id === s.id); return o ? mergeSkill(o, s) : s; }));
  putIf(out, "uses", mergeUses(other.uses, base.uses));
  if (a.completedAt && b.completedAt) putIf(out, "completedAt", Math.min(a.completedAt, b.completedAt));
  if ((other.attempts || 0) > (base.attempts || 0)) out.attempts = other.attempts;
  if (sameLecture(a, b)) { // The same lecture on both devices, so answers to the same questions can be joined.
    const sameQ = i => sameJson(base.body.sections?.[i]?.check?.question, other.body.sections?.[i]?.check?.question);
    const responses = { ...base.responses }, recall = { ...base.recall }, focus = { ...base.focus };
    Object.entries(other.responses || {}).forEach(([i, r]) => { if (sameQ(i) && (!responses[i] || r.rated && !responses[i].rated)) { responses[i] = r; if (other.recall?.[i] !== undefined) recall[i] = other.recall[i]; } });
    Object.entries(other.focus || {}).forEach(([i, f]) => { if (sameQ(i) && (f.at || 0) > (focus[i]?.at || 0)) focus[i] = f; });
    if (Object.keys(responses).length) putIf(out, "responses", responses);
    if (Object.keys(recall).length) putIf(out, "recall", recall);
    if (Object.keys(focus).length) putIf(out, "focus", focus);
    if (!base.body.tasks?.length && other.body.tasks?.length && !base.phase) { out.body = { ...base.body, tasks:other.body.tasks }; putIf(out, "mixed", other.mixed); }
    if (other.seen?.length) putIf(out, "seen", [...new Set([...(base.seen || []), ...other.seen])].sort((x, y) => x - y));
    const see = newerSee(other.body.see, base.body.see); if (see !== base.body.see) out.body = { ...out.body, see };
    if (!base.dialogue?.length && other.dialogue?.length) out.dialogue = other.dialogue;
    if (b.draft && !out.passed && (out.phase || 0) === (b.phase || 0)) putIf(out, "draft", b.draft); // What you're typing here stays.
  }
  if (Math.max(ea, eb)) putIf(out, "edited", Math.max(ea, eb));
  return out;
}
function mergeCourse(a, b) {
  const aNewer = (+a.edited || 0) > (+b.edited || 0), out = { ...(aNewer ? a : b) }, A = lessonMap(a), B = lessonMap(b), all = new Map();
  [...new Set([...B.keys(), ...A.keys()])].forEach(k => all.set(k, A.has(k) && B.has(k) ? mergeLesson(A.get(k), B.get(k), aNewer) : B.get(k) || A.get(k)));
  // The order comes from the side whose plan changed last. A lesson only the other side has goes after the one it followed there.
  const pa = +a.planned || 0, pb = +b.planned || 0, planA = pa !== pb ? pa > pb : aNewer, plan = [...(planA ? A : B).keys()], rest = [...(planA ? B : A).keys()], first = new Set(plan);
  let keys = [...plan];
  rest.forEach((k, i) => { if (keys.includes(k)) return; let j = i - 1; while (j >= 0 && !keys.includes(rest[j])) j--; keys.splice(j < 0 ? 0 : keys.indexOf(rest[j]) + 1, 0, k); });
  // Removed lessons stay removed, unless they were studied again after that.
  const removed = new Map(); [...(a.removed || []), ...(b.removed || [])].forEach(r => { if (r.at > (removed.get(r.id) || 0)) removed.set(r.id, r.at); });
  const left = keys.filter(k => !removed.has(k) || (+all.get(k).edited || 0) > removed.get(k)); if (left.length) keys = left;
  // Two lessons combined on one device and kept apart on the other: whichever has been studied stays.
  keys.filter(k => all.get(k).joined?.length).forEach(k => {
    const parts = all.get(k).joined.map(lessonKey), here = parts.filter(p => keys.includes(p)); if (!here.length) return;
    const studied = here.some(p => lessonWork(all.get(p)));
    if (lessonWork(all.get(k))) keys = keys.filter(x => !here.includes(x) || lessonWork(all.get(x)));
    else if (studied || !first.has(k)) { all.get(k).joined.forEach((u, i) => { if (!all.has(parts[i])) all.set(parts[i], u); }); keys = keys.filter(x => !parts.includes(x)); keys.splice(keys.indexOf(k), 1, ...parts); }
    else keys = keys.filter(x => !here.includes(x));
  });
  const lessons = keys.map(k => all.get(k)); putIf(out, "lessons", lessons);
  // You stay on the lesson you had open here, unless it has since been finished on the other device.
  const cur = [...B.keys()][b.at], i = keys.indexOf(cur), next = lessons.findIndex(u => !u.done);
  putIf(out, "at", i >= 0 && (!lessons[i].done || B.get(cur).done) ? i : next < 0 ? lessons.length : next);
  const gone = [...removed].filter(([id]) => !keys.includes(id)).map(([id, at]) => ({ id, at })).sort((x, y) => x.at - y.at).slice(-100); if (gone.length || out.removed) putIf(out, "removed", gone);
  if (Math.max(pa, pb)) putIf(out, "planned", Math.max(pa, pb));
  if (a.edited || b.edited) putIf(out, "edited", Math.max(+a.edited || 0, +b.edited || 0));
  if (a.rev || b.rev) putIf(out, "rev", Math.max(a.rev || 0, b.rev || 0));
  return out;
}
/* Dates the lessons that changed since "old", so a merge knows which are newer. A half-typed answer or a change of view doesn't count. */
function stampLessons(c, old, now) {
  const sign = ({ edited, draft, viewMode, ...work }) => JSON.stringify(work), was = lessonMap(old), is = lessonMap(c);
  is.forEach((u, k) => { if (!was.has(k) || sign(was.get(k)) !== sign(u)) u.edited = now; });
  if (!old || !sameJson([...was.keys()], [...is.keys()])) c.planned = now;
  const inside = new Set(c.lessons.flatMap(u => (u.joined || []).map(lessonKey)));
  const removed = [...(c.removed || []).filter(r => !is.has(r.id)), ...[...was.keys()].filter(k => !is.has(k) && !inside.has(k) && !(c.removed || []).some(r => r.id === k)).map(id => ({ id, at:now }))];
  if (removed.length || c.removed) c.removed = removed.slice(-100);
  return c;
}
