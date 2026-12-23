/* ---------- Papers from before Go deeper replaced exams ----------
   No new ones are made, but nothing you wrote is thrown away: your answers, the feedback and the worked solutions can all still be read. */
const PAPER_MARKS = [["thesis", "Thesis"], ["evidence", "Evidence"], ["validity", "Reasoning"], ["objection", "Objection answered"], ["resolution", "Conclusion"]];
/* An exam that was part way through when they were retired is kept with the others, as you left it. */
async function keepOpenPaper() {
  const e = load("prism_exam", null); if (!e) return; const list = load("prism_exams", []);
  if (Array.isArray(e.questions) && e.questions.length && !e.result && (e.answers || []).some(a => String(a || "").trim()) && !list.some(x => x.id === e.id)) { const x = { ...e, id:e.id || uid(), date:Date.now(), unfinished:true }; await kv.set("paper:" + x.id, x); save("prism_exams", [{ ...paperIndex(x), unfinished:true }, ...list].slice(0, 20)); syncSoon(); }
  drop("prism_exam");
}
function papersHtml() {
  const list = load("prism_exams", []); if (!list.length) return "";
  return `<details class="item"><summary>Past papers (${list.length})</summary><div class="stack"><p class="small muted">Going deeper on a real problem has replaced exams. Everything you wrote is still here.</p>${list.map(x => `<div class="spread"><div class="grow"><strong>${esc(x.title)}</strong><p class="small muted">${esc(new Date(x.date).toLocaleDateString())}${x.unfinished ? " · Not finished" : x.percent != null ? ` · ${x.percent}%` : ""}</p></div><button class="link" data-act="paper-open" data-id="${esc(x.id)}">Read</button></div>`).join("")}</div></details>`;
}
function paperHtml(e) {
  const r = e.result;
  return `<p class="small muted">${esc((e.topics || []).join(", "))}${r ? ` · ${r.percent}%` : " · Not finished"}</p>${r?.overall ? `<p>${typeset(r.overall)}</p>` : ""}${e.questions.map((q, i) => { const p = r?.parts?.[i], m = q._markScheme || {}, points = [m.finalAnswer, q._workedSolution, ...(m.mustInclude || []), ...(m.defensiblePositions || []), m.firstClassAnswer].filter(Boolean);
    return `<section class="item stack"><h4>${esc(q.number || `Part ${i + 1}`)}${p ? ` <span class="small muted">${p.mark} of ${q.marks}</span>` : ""}</h4>${lessonText(q.text)}<div><span class="eyebrow">You wrote</span>${String(e.answers?.[i] || "").trim() ? answerHtml(e.answers[i]) : `<p class="muted">Nothing</p>`}</div>${p?.feedback ? `<div><span class="eyebrow">Feedback</span>${lessonText(p.feedback)}${p.improve ? lessonText(p.improve) : ""}${p.rubric ? `<p class="small muted">${PAPER_MARKS.map(([k, t]) => `${t} ${p.rubric[k]}/3`).join(" · ")}</p>` : ""}</div>` : ""}${points.length ? `<details><summary>Worked solution</summary>${points.map(t => lessonText(t)).join("")}</details>` : ""}</section>`; }).join("")}`;
}
actions["paper-open"] = async el => { await tidyBodies(); const x = await kv.get("paper:" + el.dataset.id); if (!x?.questions) return toast("That paper isn't stored on this device.", true); $("paperTitle").textContent = x.title; $("paperBody").innerHTML = paperHtml(x); $("paperDlg").showModal(); $("paperDlg").querySelector(".dlg").scrollTop = 0; };
