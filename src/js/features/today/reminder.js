/* ---------- One question a day (Android app) ----------
   An optional reminder at a time you choose, and a home screen widget. Both show one line, written here while PRISM is open,
   because the app can't work anything out while it's closed. Tomorrow's line can mention your streak. If you've done today's session it stays quiet,
   and if you stop opening PRISM the lines run out after two weeks, so it stops too. */
const DAILY_DAYS = 14;
function dailyLines(now = Date.now()) {
  const asked = new Set(questions().flatMap(q => [q.title, ...q.steps.map(s => s.question)]).map(norm)), ideas = ideasNow(), list = cases(), c = courses()[0], u = c?.lessons[c.at];
  const follow = questions().flatMap(q => (q.steps.at(-1)?.reply?.next || []).map(n => n.question)).filter(t => !asked.has(norm(t))).map(t => ({ t, q:1 }));
  const fresh = STARTERS.filter(x => !asked.has(norm(x[0]))).map(x => ({ t:x[0], q:1 })), kept = questions().filter(q => q.keep).map(q => ({ t:`Can you still explain it? ${q.title}` }));
  const left = u?.body && !u.body.blocked ? sectionsLeft(u).map(i => ({ t:`Next in ${c.title}: ${u.body.sections[i].title}` })) : u ? [{ t:`Next in ${c.title}: ${u.name}` }] : [];
  const wide = [left, follow.length ? follow : fresh, kept, fresh], used = new Set(), out = [], run = rewardsOn() ? rewardState().streak.n : 0;
  for (let d = 0; d < DAILY_DAYS; d++) {
    const at = now + d * DAY, due = ideas.some(i => againState(i, list).due <= at) && d % 3 !== 2; let line = due && d % 3 === 0 ? { t:"A real situation is waiting. It needs something you've learned, but it won't say what." } : null;
    for (let k = 0; !line && k < wide.length; k++) line = wide[(d + k) % wide.length].find(x => !used.has(x.t));
    line ||= { t:"What are you curious about today?" }; if (!/^A real situation/.test(line.t)) used.add(line.t); if (d === 1 && !line.q && run >= 2) line = { ...line, t:`${line.t} · Day ${run + 1} of your streak` }; out.push({ d:localDay(new Date(at)), ...line });
  }
  return out;
}
const dailyPrefs = () => ({ on:false, hour:18, minute:30, ...S.ai.daily });
/* Hands the next two weeks to the Android app. Nothing happens on a computer. */
function dailyTell(askFirst = false) {
  if (!NATIVE?.setDaily) return; const p = dailyPrefs(), d = daily();
  try { NATIVE.setDaily(JSON.stringify({ on:p.on, hour:p.hour, minute:p.minute, ask:askFirst, done:d?.finished ? d.day : "", lines:dailyLines() })); } catch (e) { noteError("daily reminder", e); }
}
/* Opened from the reminder or the widget. A question opens that question, and anything else opens today's session. */
window.__prismDaily = (text = "") => {
  const go = () => {
    const line = dailyLines().find(x => x.q && x.t === text), had = questions().find(q => norm(q.title) === norm(text));
    if (had) return openQuestion(had.id); if (line) return startQuestion(text);
    showTab("today"); window.scrollTo(0, 0); const parts = daily() ? [] : dailyParts(); if (parts.some(p => p.kind !== "new" || p.from === "section")) dailyStart(parts);
  };
  window.prismReady ? go() : window.addEventListener("prismready", go, { once:true });
};
function reminderHtml() {
  const p = dailyPrefs(), state = NATIVE.dailyState?.() || "";
  return `<h3>One question a day</h3><label class="check"><input id="dailyOn" type="checkbox"${p.on ? " checked" : ""}><span>Remind me once a day, with one question, and nothing if you've already done today's session.</span></label>
    <label class="field">At<input id="dailyAt" type="time" value="${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}"></label>
    ${p.on && state === "blocked" ? `<p class="small sample-tag">Android is blocking PRISM's notifications. Allow them in your phone's settings, under Apps, PRISM, Notifications.</p>` : ""}
    <p class="small muted">Android may show it a little later than this to save battery. If you don't open PRISM for two weeks, it stops.</p>
    <div class="row"><button class="btn" type="button" data-act="daily-widget">Add the home screen widget</button></div>`;
}
window.addEventListener("prismready", () => {
  if (!NATIVE?.setDaily) return;
  $("studyLevel").closest("[data-s]").insertAdjacentHTML("beforeend", `<div id="dailySettings" class="stack">${reminderHtml()}</div>`);
  $("dailySettings").addEventListener("change", e => {
    const p = dailyPrefs(), [h, m] = $("dailyAt").value.split(":").map(Number); S.ai.daily = { on:$("dailyOn").checked, hour:Number.isFinite(h) ? h : p.hour, minute:Number.isFinite(m) ? m : p.minute };
    persistAI(); dailyTell(e.target.id === "dailyOn" && S.ai.daily.on);
  });
  dailyTell();
}, { once:true });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && window.prismReady) dailyTell(); else if ($("dailySettings") && window.prismReady) $("dailySettings").innerHTML = reminderHtml(); });
Object.assign(actions, { "daily-widget":() => { if (NATIVE.addWidget?.() === false) toast("Your home screen can't add it from here. Press and hold the home screen, choose Widgets, then PRISM.", true); } });
