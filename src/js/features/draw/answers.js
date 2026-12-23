/* A drawing as part of an answer. In the box you type in it is a short marker, [drawing 1], with the drawing itself underneath. When the answer is
   saved or marked, the marker becomes the lines the drawing is made of, which the AI can read as an argument, a chain of causes or a graph. */
const drawnParts = new Map();
const drawnMark = fence => { for (const [k, f] of drawnParts) if (f === fence) return k; const k = `[drawing ${drawnParts.size + 1}]`; drawnParts.set(k, fence); return k; };
const DRAWN_FENCE = /```[\w-]+[^\n]*\n[\s\S]*?\n?[ \t]*```/g;
/* What a saved answer looks like in the box, and what the box says once its drawings are put back. */
const answerShown = text => String(text ?? "").replace(DRAWN_FENCE, f => visualName(/^```([\w-]+)/.exec(f)[1]) ? drawnMark(f) : f); // Code you typed stays as you typed it.
const answerText = el => el ? el.value.replace(/\[drawing \d+\]/g, k => drawnParts.has(k) ? `\n${drawnParts.get(k)}\n` : k).trim() : "";
const drawnIn = el => (el.value.match(/\[drawing \d+\]/g) || []).filter(k => drawnParts.has(k));
const drawnNote = reply => String(reply).includes("```") ? " Part of the answer is a drawing, given as the lines it is made of. In a flowchart \"A -> B | words\" is an arrow from A to B with those words on it, and \"@ x y\" is only where the box sits. Judge what the drawing says, not how neat it is." : "";
/* Goes under any box an answer is written in. */
const answerDraw = id => `<div class="drawn" data-drawn="${id}"></div><div><button class="link" data-act="draw-answer" data-for="${id}">Add a drawing</button></div>`;
const drawnField = id => $(id) || document.querySelector(`[data-answer="${CSS.escape(id)}"]`);
function drawnShow(root = document) { root.querySelectorAll("[data-drawn]").forEach(box => { const el = drawnField(box.dataset.drawn), marks = el ? drawnIn(el) : [], now = marks.join(); if (box.dataset.now === now) return; box.dataset.now = now; box.innerHTML = marks.map(k => `<div>${figureShown(drawnParts.get(k), { bare:true })}<div class="row"><button class="link" data-act="draw-change" data-for="${box.dataset.drawn}" data-k="${esc(k)}">Change</button><button class="link" data-act="draw-remove" data-for="${box.dataset.drawn}" data-k="${esc(k)}">Remove</button></div></div>`).join(""); }); }
function drawnInsert(id, fence, old) { const el = drawnField(id); if (!el) return; const mark = drawnMark(fence); el.value = old && el.value.includes(old) ? el.value.replace(old, mark) : `${el.value.trimEnd()}${el.value.trim() ? "\n" : ""}${mark}`; el.dispatchEvent(new Event("input", { bubbles:true })); drawnShow(); }
/* A finished answer, with any drawing drawn. */
const answerHtml = text => String(text ?? "").includes("```") ? lessonText(text) : `<p>${esc(text)}</p>`;
Object.assign(actions, {
  "draw-answer":el => openDrawing({ kind:"answer", el:el.dataset.for }),
  "draw-change":el => { const d = drawFrom(drawnParts.get(el.dataset.k)); if (d) openDrawing({ kind:"answer", el:el.dataset.for, old:el.dataset.k }, d); },
  "draw-remove":el => { const f = drawnField(el.dataset.for); if (!f) return; f.value = f.value.replace(el.dataset.k, "").replace(/\n{2,}/g, "\n").trim(); f.dispatchEvent(new Event("input", { bubbles:true })); drawnShow(); }
});
document.addEventListener("input", e => { if (e.target.matches?.("textarea") && document.querySelector("[data-drawn]")) drawnShow(); });
/* Answers are drawn by many screens, so the drawings under them are filled in whenever one appears. */
new MutationObserver(list => { if (list.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches?.("[data-drawn]") || n.querySelector?.("[data-drawn]"))))) drawnShow(); }).observe(document.body, { childList:true, subtree:true });
