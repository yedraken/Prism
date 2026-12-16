/* The inverse of the normal distribution, for d′. Accurate to about 4 decimal places. */
function zInv(p) {
  p = Math.min(.9999, Math.max(.0001, p));
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-.00778489400243029, -.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [.00778469570904146, .32246712907004, 2.445134137143, 3.75440866190742];
  const lo = .02425, q = p < lo ? Math.sqrt(-2 * Math.log(p)) : p > 1 - lo ? Math.sqrt(-2 * Math.log(1 - p)) : 0;
  if (p < lo) return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p > 1 - lo) return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  const r = p - .5, t = r * r; return (((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) * r / (((((b[0] * t + b[1]) * t + b[2]) * t + b[3]) * t + b[4]) * t + 1);
}
/* d′ with the usual correction, so a perfect score stays finite: hits and false alarms each get half a count. */
const dPrime = (hits, flaws, fa, clean) => +(zInv((hits + .5) / (flaws + 1)) - zInv((fa + .5) / (clean + 1))).toFixed(2);
/* 2.0: one passage has only 2 flaws, so one tap moves d′ by 1.5 or more. Every checked passage is kept, and the score that means
   something is pooled over your last 10, once they hold at least 20 flaws. */
const RED_WINDOW = 10, RED_MIN_FLAWS = 20;
function redTally(x) { const hits = x.flaws.filter(f => x.picked.includes(f.i)).length, fa = x.picked.filter(i => !x.flaws.some(f => f.i === i)).length; return { hits, flaws:x.flaws.length, fa, clean:x.sents.length - x.flaws.length }; }
/* Criterion c: negative means you flag freely, positive means you hold back. */
const redCriterion = (hits, flaws, fa, clean) => +(-(zInv((hits + .5) / (flaws + 1)) + zInv((fa + .5) / (clean + 1))) / 2).toFixed(2);
