/* How a flashcard looks, front and back, wherever one is shown. x comes from recallPair. */
const flashMath = t => (String(t).match(/\$/g) || []).length % 2; // A gap inside a formula can't be split out of it.
function flashQuestion(x, shown = false) {
  const q = x.stem || x.front, at = x.kind === "gap" ? FLASH_GAP.exec(q) : null;
  if (!at || flashMath(q.slice(0, at.index))) return typeset(q);
  return `${typeset(q.slice(0, at.index))}<span class="flash-gap${shown ? " filled" : ""}">${shown ? typeset(x.back) : `<span class="sr">blank</span>`}</span>${typeset(q.slice(at.index + at[0].length))}`;
}
const flashKind = x => { const [name, sign] = FLASH_KINDS[x.kind] || ["Recall", "•"]; return `<span class="flash-kind"><i aria-hidden="true">${sign}</i>${name}</span>`; };
/* Before the answer shows, each option is a button. Afterwards the right one is marked, and yours if it was another. */
function flashOptions(x, act, data = "", picked = -1, shown = false) {
  if (!x.options) return "";
  return `<div class="flash-options">${x.options.map((o, n) => { const right = o === x.back, mine = n === picked;
    return shown ? `<div class="flash-option${right ? " right" : mine ? " wrong" : ""}"><span>${typeset(o)}</span>${right ? `<small>✓ ${mine ? "You got it" : "This one"}</small>` : mine ? "<small>✕ Your choice</small>" : ""}</div>` : `<button type="button" class="flash-option" data-act="${act}" data-n="${n}" ${data}>${typeset(o)}</button>`; }).join("")}</div>`;
}
/* The answer. A filled gap and a marked option already show it, so only the reason is added. */
const flashAnswer = x => `${x.options || x.kind === "gap" && !flashMath((x.stem || x.front).split(FLASH_GAP)[0]) ? "" : `<p class="flash-a">${typeset(x.back)}</p>`}${x.why ? `<p class="flash-why">${typeset(x.why)}</p>` : ""}`;

/* ---------- Livelier versions of plain or slippery cards ----------
   Two calls for up to 12 cards: one writes them, one answers them blind. A card that fails keeps its old words. */
const FRESH_MAX = 12;
const plainCards = () => queue().filter(c => !c.flagged && !c.figure && !c.pic && flashPlain(c)).sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
async function freshenCards(list) {
  const log = load("prism_revlog", []), was = list.slice(0, FRESH_MAX).map((c, i) => { const p = recallPair(c); return { c, n:i + 1, old:{ front:p.front, back:p.back, more:String(p.detail || "").slice(0, 500) }, was:p.kind || "plain", missed:flashSlips(c, log) }; });
  if (!was.length) return 0; await reserveCalls(2, "Rewriting your cards");
  const r = await ai(freshPrompt(was.map(({ n, old, was, missed }) => ({ n, topic:list[n - 1].topic, ...old, was, missed }))), { job:"lecture", fresh:true });
  const made = was.map(x => ({ ...x, f:readFlash((Array.isArray(r?.cards) ? r.cards : []).find(y => +y?.n === x.n)) })).filter(x => x.f?.kind); if (!made.length) throw new AIError("The new versions weren't usable, so your cards stay as they were. Try again.");
  const seen = await ai(freshCheckPrompt(made.map(({ n, old, f }) => ({ n, old, front:flashText(f), back:f.back, why:f.why || "" }))), { job:"check", fresh:true });
  const good = made.filter(x => (Array.isArray(seen?.checks) ? seen.checks : []).find(y => +y?.n === x.n)?.ok === true), all = queue(); let done = 0;
  good.forEach(({ c, f }) => { const now = all.find(y => y.id === c.id); if (!now || (now.rev || 0) !== (c.rev || 0) || now.scenario !== c.scenario || now.expertKey !== c.expertKey) return; now.fresh = f; now.freshAt = Date.now(); now.rev = (now.rev || 0) + 1; done++; }); // One you changed meanwhile is left alone.
  if (done && !save("prism_spaced_queue", all)) throw new Error("Couldn't save the new versions."); syncSoon(); return done;
}
const freshTold = (done, of) => toast(done === of ? `${done} card${done === 1 ? "" : "s"} rewritten. Your schedule hasn't changed.` : done ? `${done} of ${of} rewritten. The rest didn't pass the check, so they stay as they were.` : "The new version didn't pass the check, so your card stays as it was.");
const freshButton = n => n && isReady(provCfg(S.ai.active)) ? `<button type="button" class="btn" data-act="flash-freshen">Make ${n === 1 ? "1 plain card" : `${Math.min(n, FRESH_MAX)} plain cards`} livelier · 2 AI calls</button>` : "";
/* Offered on the back of a card you've missed three times or more. */
function slipLine(c) {
  const n = flashSlips(c, load("prism_revlog", [])); if (n < 3 || !isFact(c) || c.figure || c.pic || !isReady(provCfg(S.ai.active))) return "";
  return `<div class="flash-slip"><p class="small">You've missed this ${n} times. It may be the card, not you.</p><button type="button" class="btn" data-act="flash-again" data-id="${esc(c.id)}">Ask it another way · 2 AI calls</button></div>`;
}
Object.assign(actions, {
  "flash-freshen":el => busy(el, "Rewriting and checking…", async () => { const list = plainCards().slice(0, FRESH_MAX), done = await freshenCards(list); freshTold(done, list.length); if (S.tab === "queue") renderQueue(); }),
  "flash-again":el => busy(el, "Finding another way…", async () => { const c = queue().find(x => String(x.id) === el.dataset.id); if (!c) return; const done = await freshenCards([c]); freshTold(done, 1); if (done && S.tab === "queue" && S.deck?.[0] === c.id) { S.flip = false; S.picked = -1; renderQueue(); } }),
  "flash-old":el => { const q = queue(), c = q.find(x => String(x.id) === el.dataset.id); if (!c?.fresh) return; delete c.fresh; c.rev = (c.rev || 0) + 1; if (!save("prism_spaced_queue", q)) return; syncSoon(); toast("The old wording is back."); renderQueue(); },
  "flash-pick":el => { if (S.flip) return; S.picked = +el.dataset.n; S.flip = true; S.flipAt = Date.now(); renderQueue(); }
});
