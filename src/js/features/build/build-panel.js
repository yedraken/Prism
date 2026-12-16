/* A broad picture of a lecture build. "Connected" only appears once the provider has really answered. */
const BUILD_STAGES = { read:[5, 8], connect:[10, 20], think:[22, 38], write:[40, 80], improve:[81, 86], check:[87, 96], done:[100, 100] };
const buildName = () => S.build?.cfg?.def?.name || "the AI";
function buildDraw() {
  const b = S.build, box = $("buildBox"); if (!b) { box.hidden = true; return; }
  const secs = Math.round(((b.end || Date.now()) - b.at) / 1000), who = `${buildName()}, ${b.cfg?.model || "model"}`;
  const head = b.cancelled ? "Cancelled" : b.fail ? (b.linked ? `Connected to ${who}` : `Couldn't connect to ${buildName()}`) : b.saved ? "No AI call needed" : b.linked ? `Connected to ${who}` : b.stage === "read" ? "Getting ready" : `Connecting to ${who}…`;
  box.hidden = false; box.className = `build ${b.fail ? "bad" : ""}`;
  box.innerHTML = `<div class="spread"><p class="small"><span class="dot ${b.linked || b.saved ? "on" : b.fail ? "" : "wait"}"></span> <b>${esc(head)}</b></p><span class="small muted">${secs}s</span></div>
    <div class="bar"><i style="width:${Math.round(b.pct)}%"></i></div>
    <div class="spread"><p class="small muted">${esc(b.detail)}</p>${b.fail ? `<button class="link" data-act="build-hide">Dismiss</button>` : b.end ? "" : b.stage === "check" ? `<button class="link" data-act="build-hide">Hide</button>` : `<button class="link" data-act="build-cancel">Cancel</button>`}</div>`;
}
/* A failure that's worth one more try: the connection dropped, not a refusal from the provider. */
const netDrop = e => /failed to fetch|network|socket|connection (?:abort|reset|closed)|software caused|timed? ?out|ECONN|EOF|load failed|stream ended/i.test(String(e?.message || e));
const STAGE_NAMES = { read:"Preparing", connect:"Waiting for the AI", think:"Thinking", write:"Writing", improve:"Fixing", check:"Checking disagreements" };
function buildStage(stage, detail) {
  const b = S.build; if (!b || b.fail) return;
  if (b.stage !== stage || !b.stamps) (b.stamps ||= []).push([stage, Date.now()]);
  b.stage = stage; b.pct = Math.max(b.pct, BUILD_STAGES[stage][0]); b.detail = detail; buildDraw();
}
/* Guessing first, then reading, sticks better than reading cold, and the wait is otherwise dead time. */
function showWarmup(topic) {
  const box = $("priorBox"); if (!S.ai.warmup || !topic) { box.hidden = true; return; }
  box.hidden = false; S.priorGuess = null;
  box.innerHTML = `<b>While you wait.</b> <span class="small">In a sentence or two, what do you already think ${esc(topic)} is, or how does it work? A guess is fine.</span><textarea id="priorIn" rows="2" aria-label="Your guess"></textarea><div class="row"><button class="btn" data-act="prior-save">Save my guess</button><button class="link" data-act="prior-skip">Skip</button></div>`;
}
async function comparePrior(l) {
  const g = S.priorGuess; if (!g || norm(g.topic) !== norm(l.topic)) return;
  try {
    const r = await ai(priorPrompt({ l, g }), { job:"quick", background:true });
    l.prior = { guess:g.text, right:String(r.right || ""), rethink:String(r.rethink || ""), level:/begin/i.test(r.level) ? "beginner" : /advan/i.test(r.level) ? "advanced" : "intermediate" };
    if (S.lecture?.id === l.id) { S.lecKey = null; renderLecture(); saveSession(); }
  } catch {}
}
const priorHtml = l => !l.prior ? "" : `<div class="scn-box small stack" style="gap:4px"><b>Your guess before the lecture:</b> <span class="muted">“${esc(l.prior.guess)}”</span>${l.prior.right ? `<span><b>You had right:</b> ${esc(l.prior.right)}</span>` : ""}${l.prior.rethink ? `<span><b>Worth rethinking:</b> ${esc(l.prior.rethink)}</span>` : ""}${l.prior.level && l.prior.level !== (l.level || "intermediate") ? `<button class="link" data-act="prior-level" data-l="${l.prior.level}">Switch to the ${l.prior.level} version</button>` : ""}</div>`;
function buildStart(cfg, detail) {
  clearInterval(S.buildTick); S.build = { at:Date.now(), cfg, stage:"read", pct:0, detail, linked:false }; keepAwake(true);
  buildStage("read", detail);
  S.buildTick = setInterval(() => { const b = S.build; if (!b || b.end) return clearInterval(S.buildTick); b.pct = Math.min(BUILD_STAGES[b.stage][1], b.pct + .4); buildDraw(); }, 1000);
}
function buildFinish(error) {
  keepAwake(false); const b = S.build; if (!b) return; clearInterval(S.buildTick); b.end = Date.now();
  if (error) { b.fail = true; b.detail = error; return buildDraw(); }
  const st = b.stamps || [], parts = st.map(([k, t], n) => [STAGE_NAMES[k], ((st[n + 1]?.[1] || b.end) - t) / 1000]).filter(([, x]) => x >= .1);
  b.pct = 100; b.detail = `Lecture ready in ${Math.round((b.end - b.at) / 1000)}s: ${parts.map(([k, x]) => `${k} ${x.toFixed(1)}s`).join(" › ")}.${S.ai.splitCards ? " Making your cards in the background." : ""}`; buildDraw();
  setTimeout(() => { if (S.build === b) { S.build = null; buildDraw(); } }, 6000);
}
function buildEvent(kind, c) {
  const b = S.build; if (!b) return; if (c) b.cfg = c;
  if (kind === "saved") { b.saved = true; return buildStage("write", "Using the lecture you already built"); }
  if (kind === "connect") return buildStage("connect", `Waiting for ${buildName()} to reply`);
  b.linked = true;
  if (kind === "linked") return buildStage("connect", `${buildName()} has picked up your request`);
  if (kind === "think" && b.stage === "connect") return buildStage("think", `${buildName()} is working out the lecture`);
  if (kind === "reply") buildStage("write", "Reply received");
}
