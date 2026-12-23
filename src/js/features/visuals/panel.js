/* "Add a diagram or model" under a lesson: choose the shape of the idea, or let PRISM choose, then draw it with one call or write it
   yourself. What you add is text in the lesson, so it is edited, synced and removed like the rest. */
const VISUAL_EXAMPLES = { flow:"First step | a short note\nIs it ready?\n  yes -> Carry on\n  no -> Wait\nLast step", cycle:"First\nSecond\nThird | leads back to the first", tree:"The whole\n  One kind\n    An example\n  Another kind", nested:"Country\n  Region\n    City", timeline:"1905 | What happened | why it mattered\n1919 | What came next", layers:"Top\nMiddle\nBottom", network:"Rain -> Crops | + helps them grow\nCrops -> Prices | - more to sell", spectrum:"from: Never\nto: Always\n20 | One thing\n75 | Another", quadrant:"x: Cheap -> Dear\ny: Poor -> Good\n20, 80 | A bargain\n85, 30 | A rip-off", sets:"Cats | purr\nDogs | bark\nCats + Dogs | pets", argument:"claim: What is being argued\nbecause: The main reason\nbut: The best objection\nreply: The answer to it", worked:"$2x + 3 = 11$ | the start\n$2x = 8$ | take 3 from both sides\n$x = 4$ | halve both sides", annotate:"The [key words] in a sentence.\nkey words | what they do", share:"Nitrogen | 78%\nOxygen | 21%\nThe rest | 1%", bars:"First | 12\nSecond | 30\ny: What is measured", line:"1950 | 2.5\n1980 | 4.4\n2020 | 7.8\nx: Year\ny: Billions", scatter:"160 | 5\n172 | 8\n180 | 10\nx: Height (cm)\ny: Shoe size", graph:"slider: r = 5 | 0 to 12 | Interest rate (%)\ncurve: y = 100*(1+r/100)^x | Savings\nx: 0 to 40 | Years\ny: Value (£)\nout: T = 72/r | Years to double | years", sketch:"line 10 60 90 60 | ground\nrect 40 40 20 20 | block\narrow 60 50 85 50 blue | push", compare:"| | One | Other |\n|---|---|---|\n| Cost | low | high |" };
const VISUAL_FENCE = /(^|\n)[ \t]*```([\w-]+)[ \t]*:?[ \t]*([^\n]*)\n([\s\S]*?)\n?[ \t]*```(?=\n|$)/g;
/* Every diagram in a lesson, with where it is. */
function lessonVisuals(b) {
  const out = [];
  (b.sections || []).forEach((s, i) => { for (const m of String(s.text).matchAll(VISUAL_FENCE)) if (visualName(m[2])) out.push({ section:i, form:visualName(m[2]), title:m[3].trim(), body:m[4], raw:m[0] }); });
  return out;
}
function setSection(u, i, text) { u.body.sections[i].text = text.replace(/\n{3,}/g, "\n\n").trim(); u.body.why = u.body.sections.map(s => s.title + "\n" + s.text).join("\n\n"); }
const visualOptions = topic => { const own = specialVisuals(topic), opt = ([k, x]) => `<option value="${k}">${esc(x.name)}</option>`; return `<option value="">Whatever fits best</option>${own.length ? `<optgroup label="Made for this topic">${own.map(opt).join("")}</optgroup>` : ""}<optgroup label="For any topic">${[...visualForms].filter(([, x]) => !x.when).map(opt).join("")}</optgroup>`; };
function visualPanel(c, u) {
  const b = u.body, topic = `${c.title} ${u.name} ${u.goal}`, here = lessonVisuals(b), old = parseFigure(b.diagram, b, true);
  return `<details class="item" id="visualPanel"><summary>Add a diagram or model</summary><div class="stack">
    <label class="field">Kind<select id="visualKind">${visualOptions(topic)}</select></label><p class="small muted" id="visualUse">PRISM picks the shape that shows this lesson best.</p>
    <label class="field">What should it show?<input id="visualWish" type="text" maxlength="200" placeholder="Optional, e.g. how the three causes connect"></label>
    <label class="field">Put it at the end of<select id="visualSection">${b.sections.map((s, i) => `<option value="${i}">${i + 1}. ${esc(plainMath(s.title))}</option>`).join("")}</select></label>
    <div class="row"><button class="btn primary" data-act="visual-make">Draw it · 1 AI call</button></div>
    <details id="visualHand"><summary>Write it yourself</summary><div class="stack"><label class="field">Title<input id="visualTitle" type="text" maxlength="110"></label><label class="field">Lines<textarea id="visualText" rows="7" spellcheck="false" maxlength="4000"></textarea></label><div id="visualPreview" aria-live="polite"></div><div class="row"><button class="btn" data-act="visual-add">Add to lesson</button></div></div></details>
    ${here.length || old ? `<div class="stack" id="visualHere"><strong>In this lesson</strong>${here.map((x, i) => `<div class="spread"><span>${typeset(x.title || visualForms.get(x.form).name)}</span><span class="row"><button class="link" data-act="visual-edit" data-i="${i}">Edit</button><button class="link" data-act="visual-remove" data-i="${i}">Remove</button></span></div>`).join("")}${old ? `<div class="spread"><span>${esc(old.title)}</span><button class="link" data-act="remove-figure">Remove</button></div>` : ""}</div>` : ""}</div></details>`;
}
let visualEditing = null; // The diagram being changed, so saving replaces it instead of adding another.
const visualFence = (form, title, body) => "```" + form + ": " + title.replace(/\n/g, " ").trim() + "\n" + body.replace(/```/g, "").trim() + "\n```";
function visualPreview() { const k = $("visualKind").value, t = $("visualText").value, box = $("visualPreview"); if (!k || (!t.trim() && !visualForms.get(k).when)) { box.innerHTML = ""; return null; } const v = readVisual(k, $("visualTitle").value, t); box.innerHTML = v ? visualHtml(v) : `<p class="small muted">Nothing to draw yet. Follow the example's pattern, one item on each line.</p>`; return v; }
$("guidedView").addEventListener("change", e => {
  if (e.target.id !== "visualKind") return; const k = e.target.value, x = visualForms.get(k), box = $("visualText");
  $("visualUse").textContent = x ? `Good for ${x.for}.` : "PRISM picks the shape that shows this lesson best.";
  if (!box.value.trim() || box.dataset.example === box.value) box.value = box.dataset.example = x ? (x.how || VISUAL_EXAMPLES[k] || "").trim() : "";
  if (x?.when) $("visualHand").open = true; visualPreview();
});
$("guidedView").addEventListener("input", e => { if (["visualText", "visualTitle"].includes(e.target.id)) visualPreview(); });
function placeVisual(c, u, i, fence, old) {
  const s = u.body.sections[i]; if (!s) return;
  setSection(u, i, old && s.text.includes(old) ? s.text.replace(old, () => (old.startsWith("\n") ? "\n" : "") + fence) : s.text + "\n\n" + fence);
  if (old && !s.text.includes(fence)) return; visualEditing = null; rememberCourse(c); guidedRender();
  [...document.querySelectorAll(".journal > section")][i]?.querySelector(".vz:last-of-type")?.scrollIntoView({ block:"center" });
}
Object.assign(actions, {
  "visual-make":el => busy(el, "Drawing…", async () => {
    const [c, u] = currentUnit(); if (!u?.body || courseWorking) return; const k = $("visualKind").value, i = +$("visualSection").value || 0, wish = $("visualWish").value.trim(), s = u.body.sections[i];
    const r = await ai(`Draw one diagram for a lesson that is already written. ${SOURCE_RULE}\n${visualGuide()}${specialGuide(`${c.title} ${u.name}`)}\n${k ? `Use the kind "${k}".` : "Choose the kind that makes the hardest or most connected idea easiest to see."} Use only what the lesson teaches, and don't repeat a diagram it already has.\nReturn JSON {"kind":"${k || "the kind"}","title":"what to notice","lines":"the lines that go inside the fence, separated by \\n"}.\n${JSON.stringify({ lesson:u.name, goal:u.goal, whatToShow:wish || "whatever most needs a picture", section:s.title, text:taughtText(u.body).slice(0, 9000) })}`, { fresh:true });
    const form = visualName(r?.kind) || k, v = form && readVisual(form, r?.title, r?.lines); if (!v) throw Error("That didn't come out as a drawing. Try again, or choose another kind.");
    const [now, unit] = currentUnit(); if (now?.id !== c.id || unit?.name !== u.name || !unit.body) return; placeVisual(now, unit, i, visualFence(form, String(r.title || ""), String(r.lines || "")));
  }),
  "visual-add":() => { const [c, u] = currentUnit(); if (!u?.body || courseWorking) return; const v = visualPreview(); if (!v) return toast("Choose a kind and add a few lines first.", true); placeVisual(c, u, visualEditing ? visualEditing.section : +$("visualSection").value || 0, visualFence(v.form, $("visualTitle").value, $("visualText").value), visualEditing?.raw); },
  "visual-edit":el => { const x = lessonVisuals(currentUnit()[1].body)[+el.dataset.i]; if (!x) return; visualEditing = x; $("visualKind").value = x.form; if (!$("visualKind").value) return toast("This one can only be removed."); $("visualTitle").value = x.title; $("visualText").value = x.body; $("visualSection").value = x.section; $("visualHand").open = true; visualPreview(); $("visualTitle").scrollIntoView({ block:"center" }); },
  "visual-remove":el => { const [c, u] = currentUnit(), x = lessonVisuals(u.body)[+el.dataset.i]; if (!x || courseWorking) return; setSection(u, x.section, u.body.sections[x.section].text.replace(x.raw, "")); visualEditing = null; rememberCourse(c); guidedRender(); $("visualPanel").open = true; }
});
