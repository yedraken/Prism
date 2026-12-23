/* ---------- Use it: a lesson applied to something real ----------
   Two calls: one finds three cases, one replies to what you did. Bringing your own material skips the first. */
let useWork = null, useOpen = "";
const usedOn = u => (u?.uses || []).filter(x => x.reply?.sound);
const findUnit = (cid, key) => { const c = courses().find(x => x.id === cid); return { c, u:c?.lessons.find(u => lessonKey(u) === key) }; };
/* Changes the latest saved copy in place, so it's safe while something else in the course is being prepared. */
function changeLesson(cid, key, fn) {
  const list = courses(), c = list.find(x => x.id === cid), u = c?.lessons.find(x => lessonKey(x) === key); if (!u) return null;
  fn(u, c); c.edited = Date.now(); c.rev = (c.rev || 0) + 1;
  if (!saveCourses(list)) toast("Couldn't save your work. Your storage may be full.", true);
  return u;
}
const changeUse = (cid, key, id, fn) => changeLesson(cid, key, (u, c) => { const x = u.uses?.find(y => y.id === id); if (x) { fn(x, u, c); x.edited = Date.now(); } });
const useHere = () => { const [c, u] = currentUnit(); return { c, u, key:u ? lessonKey(u) : "", x:u?.uses?.find(y => y.id === useOpen) }; };
async function useCall(label, prompt, opt, done) {
  if (useWork) return; const { c, u, key, x } = useHere(); if (!u) return; markSeen(c.id, key, u.body.sections.map((_, i) => i));
  const work = useWork = { key:`${c.id}|${key}`, label, ctrl:new AbortController() }; useDraw();
  try { const raw = await ai(prompt(c, u, x), { ...opt, signal:work.ctrl.signal }); if (!work.ctrl.signal.aborted) done(raw, c.id, key, x?.id); }
  catch (e) { if (e.name !== "AbortError" && !e.quiet) toast(e.message, true); }
  finally { useWork = null; useDraw("nearest"); }
}
/* Only this panel is redrawn, so your place in the lesson stays where it is. */
function useDraw(show = "") {
  const box = $("usePanel"); if (!box || S.tab !== "guided" || courseWorking) return;
  const { c, u } = useHere(); if (!u) return; box.outerHTML = usePanel(c, u); if (show) $("usePanel")?.scrollIntoView({ block:show });
}
const useBtn = (act, label, primary = false, extra = "") => `<button class="btn${primary ? " primary" : ""}" data-act="${act}" ${extra}>${label}</button>`;
function useCaseHtml(x) {
  const r = x.reply;
  return `<div class="spread"><strong>${esc(x.where)}</strong><button class="link" data-act="use-close">All cases</button></div>
    <blockquote class="use-material">${askParas(x.material)}</blockquote><p class="lessonCopy"><b>${typeset(x.task)}</b></p>
    ${r ? `<div class="stack" role="status"><strong class="${r.sound ? "use-good" : "use-again"}">${r.sound ? r.fits ? "That works." : "Right: it doesn't really fit here." : "Not yet."}</strong><p>${typeset(r.feedback)}</p>${r.redo ? `<p><b>Look again:</b> ${typeset(r.redo)}</p>` : ""}${r.shows && r.sound ? `<p class="ask-key"><span class="eyebrow">What using it shows</span>${typeset(r.shows)}</p>` : ""}${r.doubt ? `<p class="small sample-tag">The solution written with this case may be wrong, so it isn't counted. ${typeset(r.doubt)}</p>` : ""}</div>` : ""}
    ${r?.sound ? `<details class="small"><summary>What you did</summary>${answerHtml(x.answer)}</details>` : `<label class="field"><span>${r ? "Change your answer" : "What would you do?"}</span><textarea id="useAnswer" rows="5" maxlength="6000">${esc(answerShown(x.draft ?? x.answer ?? ""))}</textarea></label>${answerDraw("useAnswer")}<div class="row">${useBtn("use-check", r ? "Check again" : "Check it", true)}</div>`}
    ${x.worked && (r?.sound || (x.tries || 0) >= 2) ? `<details class="small"><summary>One way to do it</summary>${askParas(x.worked)}</details>` : ""}
    ${r?.sound ? `<div class="row">${useBtn("use-close", "Use it somewhere else")}</div>` : ""}`;
}
/* Where this idea has come back since, and when it will next. */
function usedAgain(c, u) {
  const id = `L|${c.id}|${lessonKey(u)}`, idea = ideasNow().find(i => i.id === id); if (!idea?.used.length) return "";
  const back = cases().filter(y => y.doneAt && y.ideas.includes(id)), due = againState(idea, cases()).due;
  return `<p class="small muted">${back.length ? `It came back in: ${back.slice(0, 4).map(y => `${esc(y.where)}${y.reply?.sound ? "" : " (missed)"}`).join(" · ")}. ` : ""}${due <= Date.now() ? "It's ready to come back as a new situation, in today's five minutes." : `It comes back as a new situation around ${new Date(due).toLocaleDateString(undefined, { day:"numeric", month:"long" })}.`}</p>`;
}
function usePanel(c, u) {
  if (!u?.body || u.body.blocked) return "";
  const x = u.uses?.find(y => y.id === useOpen), list = u.uses || [], busyHere = useWork?.key === `${c.id}|${lessonKey(u)}`;
  const body = busyHere ? `<p role="status" class="muted">${esc(useWork.label)}</p><div>${useBtn("use-cancel", "Cancel")}</div>` : x ? useCaseHtml(x)
    : `<p>${u.use ? esc(u.use) : "Knowing an idea and using it are different. Try this one on something real."}</p>
    ${list.length ? `<div class="stack">${list.map(y => `<button class="ask-next" data-act="use-open" data-id="${esc(y.id)}"><span class="small muted">${y.reply?.sound ? "Used" : y.reply ? "Not yet, try again" : y.own ? "Yours" : "New"}</span>${esc(y.where)}</button>`).join("")}</div>` : ""}
    <div class="row">${useBtn("use-find", list.length ? "Find three more" : "Find me something real", !list.length)}</div>
    <details id="useOwn"><summary>Use something of my own</summary><div class="stack"><label class="field"><span>Paste or describe it: an argument you read, a decision, a rule, a problem at work</span><textarea id="useMaterial" rows="4" maxlength="2400"></textarea></label><div class="row">${useBtn("use-own", "Work on this")}</div></div></details>`;
  return `<section id="usePanel" class="item stack use-panel" aria-label="Use it"><h3>Use it</h3>${body}${x || busyHere ? "" : usedAgain(c, u) + deepLine(fromLesson(c, u), "One problem, taken apart in short steps, to find out what you really understand.")}</section>`;
}
Object.assign(actions, {
  "use-find": () => useCall("Finding places this turns up…", useCasesPrompt, { strong:true, job:"workout", formal:useHere().u?.mode === "formal", fresh:true }, (raw, cid, key) => {
    const found = readUses(raw, findUnit(cid, key).u?.skills?.length || 0); if (!found.length) throw new AIError("No usable cases came back. Try again.");
    changeLesson(cid, key, u => { u.uses = [...(u.uses || []), ...found.map((x, i) => ({ id:uid(), at:Date.now() + i, edited:Date.now(), ...x }))].slice(-24); });
  }),
  "use-own": () => {
    const t = $("useMaterial").value.trim(), { c, u, key } = useHere(); if (!t) return $("useMaterial").focus();
    const id = uid(); changeLesson(c.id, key, x => { x.uses = [...(x.uses || []), { id, at:Date.now(), edited:Date.now(), own:true, where:t.replace(/\s+/g, " ").slice(0, 60) + (t.length > 60 ? "…" : ""), material:t, task:`Use “${u.name}” on this. What does it let you see, decide or fix? If it doesn't fit, say why.`, worked:"", covers:[] }]; });
    useOpen = id; useDraw("start");
  },
  "use-open": el => { useOpen = el.dataset.id; useDraw("start"); }, "use-close": () => { useOpen = ""; useDraw("start"); }, "use-cancel": () => useWork?.ctrl.abort(),
  "use-check": () => {
    const t = answerText($("useAnswer")), { c, key, x } = useHere(); if (!t) return $("useAnswer").focus();
    changeUse(c.id, key, x.id, y => { y.answer = y.draft = t; });
    return useCall("Working through it…", useReplyPrompt, { strong:true, job:"check", fresh:true }, (raw, cid, k, id) => {
      const r = readUseReply(raw); if (!r) throw new AIError("The reply came back incomplete. Try again.");
      changeUse(cid, k, id, (y, u) => {
        y.reply = r; y.tries = (y.tries || 0) + 1; if (r.sound) delete y.draft;
        // The first attempt is what shows whether you can do it unaided. Later ones had help. A doubtful case counts for nothing.
        const skills = y.covers?.length ? mappedSkills(u, y) : r.sound ? u.skills || [] : []; // A miss on your own material doesn't say which skill failed.
        if (!r.doubt && r.fits && skills.length && (r.sound || y.tries === 1)) traceSkill(skills, y.tries === 1 ? "transfer" : "supported", r.sound, `${y.where}: ${r.redo || r.feedback}`, 4, "unclassified");
      });
    });
  }
});
$("guidedView").addEventListener("input", e => {
  if (e.target.id !== "useAnswer") return; const { c, x } = useHere(); if (!x) return; x.draft = answerText(e.target) || e.target.value; saveDraft(c);
});
