/* ---------- Using a lesson on something real ----------
   Each lesson keeps the cases you used it on: the material, what you did with it, and what that showed about the theory. */
const useText = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
function readUses(raw, skillCount = 0) {
  const seen = new Set();
  return (Array.isArray(raw?.uses) ? raw.uses : []).map(x => ({ where:useText(x?.where, 90), material:useText(x?.material, 2400), task:useText(x?.task, 600), worked:useText(x?.worked, 1800), covers:(Array.isArray(x?.covers) ? x.covers : []).filter(n => Number.isInteger(n) && n > 0 && n <= skillCount) }))
    .filter(x => x.where && x.material && x.task && x.worked && !seen.has(norm(x.where)) && seen.add(norm(x.where))).slice(0, 3);
}
function readUseReply(raw) {
  const feedback = useText(raw?.feedback, 1600); if (!feedback || typeof raw.sound !== "boolean") return null;
  return { sound:raw.sound, fits:raw.fits !== false, feedback, redo:raw.sound ? "" : useText(raw.redo, 500), shows:useText(raw.shows, 700), doubt:useText(raw.doubt, 500) };
}
const useRank = x => x?.reply?.sound ? 3 : x?.reply ? 2 : x?.answer ? 1 : 0;
/* Cases from two devices are both kept. The same case keeps the attempt that got further, then the later one. b wins a tie. */
function mergeUses(a, b) {
  if (!a?.length) return b; if (!b?.length) return a;
  const map = new Map(b.map(x => [x.id, x]));
  a.forEach(x => { const mine = map.get(x.id); if (!mine || useRank(x) > useRank(mine) || (useRank(x) === useRank(mine) && (+x.edited || 0) > (+mine.edited || 0))) map.set(x.id, x); });
  return [...map.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
}
