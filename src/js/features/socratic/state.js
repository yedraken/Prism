/* ---------- Socratic drill: application practice between the lecture and the workout ----------
   The tutor never explains first and never asks for recall: every question hands you a case to work on. It checks your answer
   on the device (by truth table, value or key terms) and narrows the question when you get stuck. It usually costs 2 AI calls:
   one writes the question tree (thinking low, or high for formal topics, with each answer worked out first) and one audits Level 5.
   A third is used only if the free checks catch a recall question in disguise, and you can spend up to 3 small checks when you
   think your own phrasing was right. Everything else is free. */
const SOC_LEVELS = ["Micro-application", "Guided application", "Unprompted application", "Defend it, or catch a misuse", "Fix a flawed attempt"];
const SOC_APPEALS = 3;
const SOC_MAX_TURNS = 24;
const studiedKey = l => `${l.discipline || S.discipline}|${norm(l.topic)}`;
const socNeed = s => s.level === 4 ? Math.min(2, s.devils.length) : 2;

/* Kept with the topic in your studied list, so it syncs with everything else and survives a reload. */
function socLoad(l) { const s = load("prism_studied", []).find(x => x.key === studiedKey(l))?.socratic; return s && s.lectureId === l.id ? s : null; }
function socSave() {
  const s = S.soc; if (!s) return;
  let all = load("prism_studied", []), e = all.find(x => x.key === s.key);
  if (!e && S.lecture) { saveStudied(S.lecture); all = load("prism_studied", []); e = all.find(x => x.key === s.key); }
  if (!e) return;
  s.history = s.history.slice(-40); s.audit = s.audit.slice(-12);
  // The drill keeps its own edit count, so sync can merge it without touching the rest of the topic.
  s.rev = (s.rev || 0) + 1; s.edited = Date.now(); e.socratic = s; save("prism_studied", all);
}

/* 4 to 8 subskills, built from the lecture with no AI call: its core ideas, its two clearest pitfalls and its disputes. */
function socSkills(l) {
  const secs = l.sections || [], out = [];
  const secFor = text => { const w = new Set(stemsOf([text])); let best = -1, top = 0; secs.forEach((x, i) => { const n = stemsOf([`${x.heading} ${x.teaching}`]).filter(v => w.has(v)).length; if (n > top) { top = n; best = i; } }); return best; };
  (l.coreIdeas || []).slice(0, 6).forEach((k, i) => out.push({ id:`K${i + 1}`, kind:"core", text:String(k.idea || ""), terms:(k.terms || []).slice(0, 3).map(String), section:secFor(`${k.idea} ${(k.terms || []).join(" ")}`) }));
  secs.map((x, i) => [x, i]).filter(([x]) => x.pitfall?.mistake).slice(0, 2).forEach(([x, i], j) => out.push({ id:`P${j + 1}`, kind:"pitfall", text:`${x.pitfall.correct || x.heading}. The common mistake: ${x.pitfall.mistake}`, terms:[], section:i, mistake:x.pitfall.mistake }));
  const disputes = [...(l.conflicts || []).filter(c => Array.isArray(c.positions) && c.positions.length > 1).map(c => ({ text:c.issue, section:(+c.section || 0) - 1 })), ...(Array.isArray(l.debates) ? l.debates : []).map(d => ({ text:d.issue, section:-1 }))];
  disputes.slice(0, 2).forEach((d, j) => out.push({ id:`D${j + 1}`, kind:"dispute", text:String(d.text || ""), terms:[], section:d.section >= 0 ? d.section : secFor(d.text) }));
  if (out.length < 4) secs.forEach((x, i) => { if (out.length < 4 && !out.some(o => o.section === i)) out.push({ id:`S${i + 1}`, kind:"section", text:`${x.heading}: ${String(x.teaching).split(/(?<=[.!?])\s/)[0]}`, terms:[], section:i }); });
  return out.slice(0, 8).filter(s => s.text).map(s => ({ ...s, diag:null, pass:0, fails:0, asked:0 }));
}
/* The diagnostic reuses the lecture's own check questions and one tap step from the workout, so it costs nothing. */
function socDiag(l) {
  const items = (l.sections || []).map((x, i) => x.check?.question ? { kind:"check", section:i, q:x.check.question, a:x.check.answer, result:x.checkResult === "got" ? 1 : x.checkResult === "missed" ? 0 : null, given:!!x.checkResult } : null).filter(Boolean).slice(0, 4);
  const step = (S.cartFor?.id === l.id ? S.cartridge || [] : []).find(c => ["order", "switchboard", "sniper"].includes(typeOf(c)));
  if (step) {
    const w = JSON.parse(JSON.stringify(step.widget)), done = step.st?.done;
    items.push({ kind:"step", type:step.type, widget:w, q:`${step.scenarioOrFlawedText || ""} ${step.question || ""}`.trim(), result:done ? (step.st.wrong ? 0 : 1) : null, given:!!done,
      order:step.type === "order" ? w.items.map((_, j) => j).sort(() => Math.random() - .5) : null, sel:[] });
  }
  return items;
}
const weakRank = sk => sk.diag === 0 ? 0 : sk.diag === null ? 1 : 2;
function socApplyDiag(s) {
  s.diag.forEach(it => {
    if (it.result === null) return;
    let hits = it.kind === "check" ? s.skills.filter(sk => sk.section === it.section) : [];
    if (it.kind === "step") { const w = new Set(stemsOf([it.q])); const best = s.skills.map(sk => [sk, stemsOf([sk.text, ...sk.terms]).filter(v => w.has(v)).length]).sort((a, b) => b[1] - a[1])[0]; if (best?.[1]) hits = [best[0]]; }
    hits.forEach(sk => { sk.diag = sk.diag === null ? it.result : Math.min(sk.diag, it.result); });
  });
}
