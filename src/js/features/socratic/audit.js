/* ---------- Call 2: the Level 5 audit, with the confused student's quiz in the same call ---------- */
async function socAudit(syn, teach, conf) {
  const s = S.soc, l = S.lecture, k = s.discipline, d = DISCIPLINES[k], open = s.audit.filter(a => !a.verdict), f = s.cart.flawed;
  const prompt = socAuditPrompt({ l, d, k, open, s, syn, f, teach });
  const r = await ai(prompt, { strong:true, fresh:true, job:"strong" }), v = x => String(x?.verdict || "").toLowerCase().trim();
  const items = Array.isArray(r.items) ? r.items : [];
  open.forEach(a => { const x = items.find(i => i.id === a.id); if (x) Object.assign(a, { verdict:v(x), why:String(x.why || ""), fix:String(x.fix || "") }); });
  const qs = (Array.isArray(r.student?.questions) ? r.student.questions : []).slice(0, 3), right = qs.filter(q => q.right === true).length, synV = v(r.synthesis);
  // The latest audited reply to each challenge decides it, so a failed defence can be redone.
  const latest = {}; s.audit.filter(a => a.kind === "devil" && a.verdict).forEach(a => { latest[a.devil] = a.verdict; });
  const weakDefence = Object.entries(latest).filter(([, x]) => x === "fail").map(([j]) => +j);
  logMeta([{ conf, score:synV === "pass" ? 100 : synV === "partial" ? 50 : 0 }], s.topic, d.name);
  const fixV = f ? v(r.fix) : "", found = s.fixTap?.found === true;
  // 2.0: a defence the audit rejects is feedback, never a demotion. Being sent back from Level 5 to Level 4 after finishing made you
  // rehearse the weak answer again with no correction. Each one now shows what was missing and goes to Review as a card instead.
  const weakNotes = weakDefence.map(j => { const a = [...s.audit].reverse().find(x => x.kind === "devil" && x.devil === j && x.verdict); return { devil:j, q:s.devils[j]?.q || "", why:a?.why || "", fix:a?.fix || "" }; });
  if (weakNotes.length && !s.l5?.weakCarded) addCards(weakNotes.map(w => ({ kind:"card", topic:s.topic, disciplineName:d.name, lectureTitle:l.title || l.topic, packKey:studiedKey(l), scenario:`${l.topic}: ${w.q}`, expertKey:[w.why, w.fix].filter(Boolean).join(" ") || "Name the challenge's weakest point, and say why your explanation survives it." })));
  s.l5 = { at:Date.now(), syn:syn.slice(0, 2000), teach:teach.slice(0, 2000), conf, synthesis:{ verdict:synV, why:String(r.synthesis?.why || ""), missing:(r.synthesis?.missing || []).map(String).slice(0, 5) }, student:{ questions:qs, verdict:String(r.student?.verdict || "") }, right, tries:(s.l5?.tries || 0) + 1, weakDefence, weakNotes, weakCarded:s.l5?.weakCarded || weakNotes.length > 0,
    ...(f ? { flawed:true, found, fix:{ verdict:fixV, why:String(r.fix?.why || "") } } : {}) };
  if (f ? found && fixV === "pass" && synV === "pass" : right === 3 && qs.length === 3 && synV === "pass") { s.level = 5; s.mastered = true; socReward(s, 5); socFinish(s); }
  else if (f && !found) { socFinish(s); s.last = { pass:false, msg:`You didn't find the faulty line, so Level 5 isn't reached this time. Line ${f.wrong + 1} was the one: ${f.why} Review it, then drill again.`, notes:[], reveal:f.fix }; }
  socSave(); return s.l5;
}
