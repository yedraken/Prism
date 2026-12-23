function showTab(t) {
  S.tab = t;
  document.querySelectorAll("[data-view]").forEach(v => v.hidden = v.dataset.view !== t);
  const navTab = t === "graph" ? "vault" : ["queue","exam"].includes(t) ? "practice" : t==="workbench" ? "guided" : t==="calibration"||t==="ask"?"today":t; // Exams open from Practice, at milestones.
  document.querySelectorAll(".tab").forEach(b => b.dataset.tab === navTab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (t === "graph") { renderGraph(); renderClaims(); }
  if (t === "ask") renderAsk();
  if(t==="guided") guidedRender();
  if(t==="vault"){ $("courseLibrary").innerHTML=courseLibrary(); renderMedia(); renderOlder(); renderVault(); renderPacks(); }
  if (t === "queue") renderQueue();
  if (t === "calibration") renderCal();
  if (t === "exam" || (t === "workbench" && S.view === "exam")) renderExam();
  if (t === "today") renderToday();
  if (t === "practice") renderPractice();
  saveSession();
}
function setPane(p) {
  S.pane = p; $("bench").dataset.pane = p;
  document.querySelectorAll("#panes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.p === p));
  if (matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
}
/* A reminder, never a lock: you can always carry on. */
async function gateOK() {
  const gaps = prereqGaps(); if (!gaps.length || S.gateSig === S.lecture?.sig) return true;
  const go = await ask(`You marked ${gaps.map(p => p.concept).join(", ")} as not yet known, and this topic builds on it. The workout may be hard without it.`, "Continue anyway");
  if (go) S.gateSig = S.lecture.sig; return go;
}
