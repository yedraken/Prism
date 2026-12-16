/* ---------- Calibration ---------- */
function renderCal() {
  renderTopicProgress(); $("metaBox").innerHTML = metaHtml();
  const ms = mistakes().filter(m => !m.fixed).sort((a, b) => b.count - a.count);
  $("mistakeList").innerHTML = ms.length ? ms.map(m => `<div class="item"><div class="spread"><strong>${esc(m.concept)}</strong><span class="row"><span class="chip warn">${m.count}×</span><button class="link" data-act="fix-mistake" data-id="${esc(m.id)}">Mark as fixed</button></span></div><p class="small muted">${esc(m.mistake)} · ${esc(m.discipline)}</p></div>`).join("") : `<div class="empty">Mistakes spotted during grading appear here and shape future lectures.</div>`;
  const l = load("prism_calibration", []);
  if (!l.length) { $("calTiles").innerHTML = ""; $("calList").innerHTML = `<div class="empty">Grade a workout to start your calibration log.</div>`; return; }
  const avg = k => Math.round(l.reduce((a, b) => a + b[k], 0) / l.length), over = l.filter(x => x.delta > 15).length, under = l.filter(x => x.delta < -15).length;
  $("calTiles").innerHTML = [["Average confidence", avg("confidence") + "%"], ["Average score", avg("score") + "%"], ["Blind spots", over], ["Doubted strengths", under]].map(([a, b]) => `<div class="tile"><span class="small muted">${a}</span><b>${b}</b></div>`).join("");
  $("calList").innerHTML = l.map(x => `<div class="item"><div class="spread"><div><strong>${esc(x.topic)}</strong> <span class="small muted">${esc(x.discipline)} · ${esc(x.date)}</span></div>
    <span class="row"><span class="mono muted">${x.confidence}% felt · ${x.score}% scored</span>${calChip(x.delta)}</span></div></div>`).join("");
}
function calChip(d) {
  const s = (d >= 0 ? "+" : "") + d;
  return d > 15 ? `<span class="chip bad">Overconfident ${s}</span>` : d < -15 ? `<span class="chip cool">Underconfident ${s}</span>` : `<span class="chip good">Well calibrated ${s}</span>`;
}

