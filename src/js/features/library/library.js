/* ---------- Vault ---------- */
const vault = () => load("prism_vault", []);
function saveVault(n) { const ok = save("prism_vault", n); counts(); renderVault(); return ok; }
const MAX_NOTE = 20000;
function renderVault() {
  const q = $("vSearch").value.toLowerCase();
  const all = vault(), notes = all.filter(n => (n.title + " " + n.content).toLowerCase().includes(q));
  $("vaultList").innerHTML = notes.length ? notes.map(n => `
    <div class="item"><div class="spread"><strong>${esc(n.title)}</strong>
      <span class="row"><button class="btn" data-act="explore" data-id="${esc(n.id)}">Study this</button><button class="link" data-act="del-note" data-id="${esc(n.id)}">Delete</button></span></div>
      <p class="small muted clamp">${esc(n.content.slice(0, 400))}</p></div>`).join("")
    : `<div class="empty">${all.length ? "No notes match that search." : "Nothing here yet. Add a note, upload files, or connect an Obsidian folder."}</div>`;
}
async function walkDir(dir, out, depth = 0) {
  for await (const e of dir.values()) {
    if (e.name.startsWith(".") || e.name === "PRISM") continue;
    if (e.kind === "file" && /\.(md|txt)$/i.test(e.name)) out.push(e);
    else if (e.kind === "directory" && depth < 6) await walkDir(e, out, depth + 1);
  }
}
async function writeObsidian(topic, disc, summary, triplets, visuals) {
  if (!S.dirHandle) return;
  try {
    // Notes go in their own folder so a same-named note of yours is never overwritten.
    const dir = await S.dirHandle.getDirectoryHandle("PRISM", { create:true });
    const name = topic.replace(/[^\w\s-]/g, "").trim() || "PRISM-note";
    const fh = await dir.getFileHandle(name + ".md", { create:true }), w = await fh.createWritable();
    let md = `---\ndiscipline: "${disc}"\nupdated: "${new Date().toISOString().slice(0, 10)}"\ntags: [prism]\n---\n\n# ${topic}\n\n## Synthesis\n${summary}\n\n## Links\n`;
    (triplets || []).forEach(t => md += `- [[${t.source}]] — *${t.relation}* → [[${t.target}]]\n`);
    if (visuals.length) { md += "\n## Diagrams and pins\n"; visuals.forEach(v => { md += v.url ? `- ![${v.title}](${v.url})\n` : `- ${v.title}\n`; (v.pins || []).forEach((p, i) => md += `  - Pin ${i + 1}: ${p.label}\n`); }); }
    await w.write(md); await w.close();
  } catch { toast("Couldn't write to your Obsidian folder. Connect it again.", true); }
}

/* ---------- Graph ---------- */
const kg = () => load("prism_kg", { nodes:[], edges:[] });
function saveToGraph(topic, key, summary, triplets, visuals) {
  const g = kg(), d = DISCIPLINES[key];
  const ensure = (label, main) => {
    const id = label.toLowerCase().trim(); let n = g.nodes.find(x => x.data.id === id);
    if (!n) g.nodes.push({ data:{ id, label, discipline:d.name, color:d.color, summary: main ? summary : `Connected through ${topic} (${d.name}).`, visuals: main ? visuals : [] } });
    else if (main) { n.data.summary = summary; n.data.visuals = visuals; n.data.queued = false; n.data.edited = Date.now(); }
    return id;
  };
  ensure(topic, true);
  (triplets || []).forEach(t => {
    if (!t?.source || !t?.target) return;
    const s = ensure(t.source), e = ensure(t.target), id = `${s}__${e}`;
    if (!g.edges.find(x => x.data.id === id)) g.edges.push({ data:{ id, source:s, target:e, label:t.relation || "" } });
  });
  save("prism_kg", g); counts();
}
function counts() {
  const now = Date.now();
  const show = (id, n) => { $(id).textContent = n; $(id).hidden = !n; };
  show("nNodes", kg().nodes.length); show("nNodes2", kg().nodes.length); show("nVault", vault().length);
  show("nQueue", queue().filter(q => !q.flagged && (q.dueAt || 0) <= now).length);
  if (S.tab === "today" && !$("qsTopic")?.value && !$("qsKey")?.value) renderToday();
}
function pickButtons() {
  const n = S.picked.length; $("nSel").textContent = n; $("bridgeBtn").disabled = n !== 2; $("capBtn").disabled = n < 2;
}
function dossier(d) {
  const vis = (d.visuals || []).map(v => {
    const pins = (v.pins || []).map((p, i) => `<div class="small">Pin ${i + 1}: ${esc(p.label)}</div>`).join("");
    if (v.type === "youtube") return `<a href="${esc(safeUrl(v.url))}" target="_blank" rel="noopener">Watch video</a>`;
    return `<div>${v.url ? `<img src="${esc(safeUrl(v.url))}" alt="" style="height:80px;background:#fff;border-radius:5px;object-fit:contain">` : `<div class="small muted">${esc(v.title)}</div>`}${pins}</div>`;
  }).join("");
  $("dossier").innerHTML = `<div class="eyebrow">${esc(d.discipline)}</div><h3>${esc(d.label)}</h3><p>${esc(d.summary)}</p>${vis ? `<div class="stack">${vis}</div>` : ""}<p class="muted">Selected: ${S.picked.length ? esc(S.picked.map(n => n.label).join(" + ")) : "none"}</p>`;
}
async function renderGraph() {
  const g = kg(); S.picked = []; pickButtons();
  S.cy?.destroy(); S.cy = null;
  $("cyEmpty").hidden = g.nodes.length > 0;
  if (!g.nodes.length) return;
  try { await loadScript("https://cdnjs.cloudflare.com/ajax/libs/cytoscape/3.28.1/cytoscape.min.js", "cytoscape"); }
  catch (e) { return toast(e.message, true); }
  const css = getComputedStyle(document.documentElement), fg = css.getPropertyValue("--fg").trim(), muted = css.getPropertyValue("--muted").trim(), line = css.getPropertyValue("--line").trim(), surf = css.getPropertyValue("--surface").trim();
  const ids = new Set(g.nodes.map(n => n.data.id));
  S.cy = cytoscape({
    container:$("cy"), elements:[...g.nodes, ...g.edges.filter(e => ids.has(e.data.source) && ids.has(e.data.target))], autounselectify:true, maxZoom:1.4,
    style:[
      { selector:"node", style:{ "background-color":"data(color)", label:"data(label)", color:fg, "font-size":12, "font-family":"Onest, sans-serif", "font-weight":550, "text-valign":"bottom", "text-margin-y":6, "text-wrap":"wrap", "text-max-width":120, width:26, height:26, "border-width":2, "border-color":surf } },
      { selector:"node[?queued]", style:{ "border-style":"dashed", "border-color":fg, opacity:.55 } },
      { selector:"node.picked", style:{ "border-width":4, "border-color":fg } },
      { selector:"edge", style:{ width:1.5, "line-color":line, "target-arrow-color":line, "target-arrow-shape":"triangle", "curve-style":"bezier", label:"data(label)", "font-size":9, color:muted, "text-rotation":"autorotate", "text-background-color":surf, "text-background-opacity":1, "text-background-padding":2 } }
    ],
    layout:{ name:"cose", padding:40, animate:false }
  });
  S.cy.center();
  S.cy.on("tap", "node", e => {
    const d = e.target.data(), i = S.picked.findIndex(n => n.id === d.id);
    if (i >= 0) { S.picked.splice(i, 1); e.target.removeClass("picked"); } else { S.picked.push(d); e.target.addClass("picked"); }
    pickButtons(); dossier(d);
  });
}

/* ---------- Offline packs: one topic's sources, diagrams, lecture and workout, kept in IndexedDB ---------- */
/* One shared connection, opened by the storage layer, for packs, long texts and study data alike. */
function idb(mode, fn, store = "packs") {
  return openDb().then(db => new Promise((ok, no) => {
    const tx = db.transaction(store, mode), req = fn(tx.objectStore(store));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = tx.onabort = () => no(new Error("Your device is out of storage space."));
  }), () => { throw new Error("This browser won't allow offline storage."); });
}
/* Large items live here, outside the 5 MB limit: the AI cache, exam papers, lecture text for exams and the AI log. */
const kv = {
  get: k => idb("readonly", st => st.get(k), "kv").catch(() => undefined),
  set: (k, v) => idb("readwrite", st => st.put(v, k), "kv").catch(e => noteError("storage", e)),
  del: k => idb("readwrite", st => st.delete(k), "kv").catch(() => {}),
  all: async prefix => { try { const r = IDBKeyRange.bound(prefix, prefix + "￿"), [keys, vals] = await Promise.all([idb("readonly", st => st.getAllKeys(r), "kv"), idb("readonly", st => st.getAll(r), "kv")]); return keys.map((k, i) => [k, vals[i]]); } catch { return []; } },
  clear: () => idb("readwrite", st => st.clear(), "kv").catch(() => {})
};
let CACHE = {};
const cacheReady = (async () => {
  await storeReady; CACHE = (await kv.get("cache")) || {};
  const old = load(CACHE_KEY, null); if (old) { CACHE = { ...old, ...CACHE }; drop(CACHE_KEY); kv.set("cache", CACHE); }
})();
function clearCache() { CACHE = {}; drop(CACHE_KEY); return kv.del("cache"); }
const paperIndex = x => ({ id:x.id, title:x.title, percent:x.percent, grade:x.grade, date:x.date, topics:x.topics, disciplines:x.disciplines, lectureId:x.lectureId, minutes:x.minutes });
/* Moves long text out of the small store. Safe to run any time, including after a restore or a sync from an older version. */
async function tidyBodies() {
  const st = load("prism_studied", []); let moved = false;
  for (const x of st) if (x.material) { await kv.set("material:" + x.key, { text:x.material, at:x.date || Date.now() }); delete x.material; moved = true; }
  if (moved) save("prism_studied", st);
  const ex = load("prism_exams", []);
  if (ex.some(x => x.questions)) { for (const x of ex) if (x.questions) { x.id ||= uid(); await kv.set("paper:" + x.id, x); } save("prism_exams", ex.map(paperIndex)); }
}
async function pruneBodies() {
  const papers = new Set(load("prism_exams", []).map(x => "paper:" + x.id)), mats = new Set(load("prism_studied", []).map(x => "material:" + x.key));
  for (const [k] of await kv.all("paper:")) if (!papers.has(k)) await kv.del(k);
  for (const [k] of await kv.all("material:")) if (!mats.has(k)) await kv.del(k);
}
const bodies = async () => [...await kv.all("paper:"), ...await kv.all("material:")].map(([key, value]) => ({ key, value, at:value?.date || value?.at || 0 }));
async function putBodies(list) { for (const b of Array.isArray(list) ? list : []) { if (!/^(paper|material):/.test(b?.key || "")) continue; const have = await kv.get(b.key); if (!have || (b.at || 0) > (have.date || have.at || 0)) await kv.set(b.key, b.value); } }
/* Each data change gets a number, so an update knows what an older install still needs. */
const SCHEMA = 2;
async function migrate() {
  const from = +load("prism_schema", 1);
  if (from < 2) await cacheReady; // v2: cache, exam papers and lecture text moved to IndexedDB.
  await tidyBodies(); if (from !== SCHEMA) save("prism_schema", SCHEMA);
}
async function wipeStores() { try { await idb("readwrite", st => st.clear()); } catch {} await kv.clear(); CACHE = {}; MEM.clear(); dirty.clear(); try { await idb("readwrite", st => st.clear(), "data"); } catch {} }
const packs = () => idb("readonly", st => st.getAll()).catch(() => []);
const packKey = () => `${S.discipline}|${norm($("topic").value)}`;
/* Diagrams are stored as data, so they still show offline. Any that can't be copied are left out of the pack's images. */
async function storeImage(v) {
  if (!/^https?:/.test(v.url || "")) return v;
  try {
    const blob = await (await fetchT(wikiThumb(v.url), 9000)).blob();
    if (!blob.type.startsWith("image/") || blob.size > 1500000) return v;
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
    return { ...v, url, sourceUrl:v.url };
  } catch { return v; }
}
async function packSave(fromLecture = false) {
  const l = S.lecture;
  if (fromLecture && l) {
    const cards = l.cards || (lectureState() === "other" ? [] : S.cards);
    const pack = { key:`${l.discipline || S.discipline}|${norm(l.topic)}`, topic:l.topic, discipline:l.discipline || S.discipline, notes:l.notes || "", cards, visuals:lectureState() === "other" ? [] : await Promise.all(chosenVisuals().map(v => v.type === "image" ? storeImage(v) : v)), lecture:l, cartridge:S.isSample ? null : S.cartridge, cartFor:S.cartFor, answers:[...S.answers], savedAt:Date.now() };
    revive(pack.key); await idb("readwrite", st => st.put(pack)); renderPacks(); return pack;
  }
  // A lecture built from the topic alone has no sidebar sources to save, so save the lecture itself.
  if (l && lectureState() !== "other" && !S.cards.length && !$("notes").value.trim()) return packSave(true);
  const topic = $("topic").value.trim(), same = lectureState() === "fresh" || lectureState() === "changed";
  if (!topic || (!S.cards.length && !$("notes").value.trim())) throw new Error("Find some sources or add notes first.");
  const visuals = await Promise.all(chosenVisuals().map(v => v.type === "image" ? storeImage(v) : v));
  const pack = { key:packKey(), topic, discipline:S.discipline, notes:$("notes").value, cards:S.cards, visuals, lecture:same ? l : null, cartridge:same && !S.isSample ? S.cartridge : null, cartFor:same ? S.cartFor : null, answers:same ? [...S.answers] : [], savedAt:Date.now() };
  revive(pack.key); await idb("readwrite", st => st.put(pack)); renderPacks(); return pack;
}
/* Keeps an already saved pack up to date. No network or AI use beyond copying any new diagrams. */
async function packRefresh() {
  try {
    const l = S.lecture, key = l ? `${l.discipline || S.discipline}|${norm(l.topic)}` : packKey();
    if ((await packs()).some(p => p.key === key)) await packSave(!!l);
  } catch {}
}
function packOpen(p) {
  setDiscipline(p.discipline); $("topic").value = p.topic; $("notes").value = p.notes || "";
  S.cards = p.cards || []; S.visuals = (p.visuals || []).map(v => ({ ...v, sel:true, mine:true })); S.lecture = p.lecture || null; S.cartridge = p.cartridge || null; S.cartFor = p.cartFor || null; S.answers = p.answers || []; S.isSample = false; S.quality = ""; S.lecKey = null; S.sideTopic = p.topic; renderStudyHead();
  showTab("workbench"); renderCards(); renderGallery(); renderCartridge(); renderLecture(); $("evaluation").hidden = true;
  setPane(p.lecture ? "workout" : "sources"); setView("lecture"); saveSession(); toast(`Opened ${p.topic}`);
}
async function renderPacks() {
  renderSeriesLib();
  const box = $("packList"); if (!box) return;
  const all = (await packs()).sort((a, b) => b.savedAt - a.savedAt);
  box.innerHTML = all.length ? all.map(p => `<div class="item"><div class="spread"><strong>${esc(p.topic)}</strong><span class="row"><button class="btn" data-act="pack-open" data-k="${esc(p.key)}">Open</button><button class="link" data-act="pack-del" data-k="${esc(p.key)}">Delete</button></span></div>
    <p class="small muted">${esc(DISCIPLINES[p.discipline]?.name || "")} · ${(p.cards || []).length} source${(p.cards || []).length === 1 ? "" : "s"}${p.lecture ? " · lecture" : ""}${p.cartridge ? " · workout" : ""} · saved ${esc(new Date(p.savedAt).toLocaleDateString())}</p></div>`).join("")
    : `<div class="empty">Tap Save for offline after a search, and its sources, diagrams, lecture and workout are kept here.</div>`;
}
function renderOnline() { $("offlineBar").hidden = navigator.onLine !== false; }
addEventListener("online", renderOnline); addEventListener("offline", renderOnline);

