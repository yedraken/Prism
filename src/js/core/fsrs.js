const DAY = 864e5, FSRS_W = [0.4872,1.4003,3.7145,13.8206,5.1618,1.2298,0.8975,0.031,1.6474,0.1367,1.0461,2.1072,0.0793,0.3246,1.587,0.2272,2.8755];
const clampD = d => Math.min(10, Math.max(1, d));
const fsrsD0 = g => clampD(FSRS_W[4] - (g - 3) * FSRS_W[5]);
const fsrsR = (t, st) => Math.pow(1 + 19 / 81 * t / st, -0.5);
/* grade: 1 again, 2 hard, 3 good, 4 easy. Returns the new memory state and the days to wait for 90% recall. */
/* One-fact cards aim for 90% recall. Longer cards aim for 85%, which spaces them a little further apart. */
const retentionFactor = c => { const R = isFact(c) ? tune("factRetention") : tune("longRetention"); return 81 / 19 * (Math.pow(R, -2) - 1); };
const relearnMs = () => tune("relearnMinutes") * 60000;
const median = (a, d) => { if (!a?.length) return d; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
function fsrsNext(card, grade, now = Date.now()) {
  let st, d, w = FSRS_W;
  if (!card.st) { st = w[grade - 1]; d = fsrsD0(grade); }
  else {
    const t = Math.max(0, (now - (card.last || now)) / DAY), r = fsrsR(t, card.st);
    d = clampD(w[7] * fsrsD0(3) + (1 - w[7]) * (card.d - w[6] * (grade - 3)));
    st = grade === 1
      ? w[11] * Math.pow(card.d, -w[12]) * (Math.pow(card.st + 1, w[13]) - 1) * Math.exp(w[14] * (1 - r))
      : card.st * (Math.exp(w[8]) * (11 - card.d) * Math.pow(card.st, -w[9]) * (Math.exp(w[10] * (1 - r)) - 1) * (grade === 2 ? w[15] : 1) * (grade === 4 ? w[16] : 1) + 1);
  }
  return { st, d, last:now, days:Math.max(1, Math.round(Math.min(365, st * retentionFactor(card)))) };
}
const isFact = c => c.kind === "fact";
