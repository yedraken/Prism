/* ---------- Private sync through a secret GitHub Gist ---------- */
const SYNC_KEYS = ["prism_questions", "prism_cases", "prism_deep", "prism_media", "prism_activity","prism_rewards","prism_guided_v3","prism_series", "prism_series_offers", "prism_redteam", "prism_waiting", "prism_revlog", "prism_updates", "prism_metacog", "prism_vault", "prism_kg", "prism_calibration", "prism_spaced_queue", "prism_custom_prompts", "prism_misconceptions", "prism_claims", "prism_known", "prism_studied", "prism_exams", "prism_flags", "prism_deleted"];
const SYNC_FILE = "prism-sync.json", GH = "https://api.github.com";
const ghHeaders = () => ({ Authorization:"Bearer " + S.ai.p.github.key, Accept:"application/vnd.github+json", "Content-Type":"application/json" });
/* Deletion records say what was deleted and when. After 90 days a record is dropped, so the list can't grow forever.
   Records from before dates were kept are plain ids, and their 90 days start when this version first reads them. */
const TOMB_DAYS = 90;
function tombs(list) { const m = new Map(); (Array.isArray(list) ? list : []).forEach(t => { const id = String(t?.id ?? t), at = +t?.at || 0; if (!m.has(id) || at > m.get(id)) m.set(id, at); }); return m; }
function tombList(m) { const now = Date.now(), cut = now - TOMB_DAYS * 864e5; return [...m].map(([id, at]) => [id, at || now]).filter(([, at]) => at > cut).sort((a, b) => a[1] - b[1]).slice(-2000).map(([id, at]) => ({ id, at })); }
const goneIds = list => new Set(tombs(list).keys());
const remember = id => { const m = tombs(load("prism_deleted", [])); m.set(String(id), Date.now()); save("prism_deleted", tombList(m)); };
const revive = id => { const m = tombs(load("prism_deleted", [])); if (m.delete(String(id))) save("prism_deleted", tombList(m)); };
const idOf = x => String(x?.id ?? x?.key ?? x?.data?.id ?? x?.concept ?? x?.at ?? JSON.stringify(x));
const stamp = x => Math.max(...[x?.edited, x?.last, x?.at, x?.savedAt, x?.date].map(v => +v || 0));
const forget = list => list.forEach(x => remember(idOf(x)));
/* An edit count beats a clock, so a phone with the wrong time can't overwrite newer work. On a tie, the item listed later wins. */
const isNewer = (x, cur) => (x.rev || 0) !== (cur.rev || 0) ? (x.rev || 0) > (cur.rev || 0) : stamp(x) >= stamp(cur);
function mergeList(a, b, gone, combine = null) {
  const out = new Map(); [...(b || []), ...(a || [])].forEach(x => { const k = idOf(x), cur = out.get(k); if (gone.has(k)) return; if (!cur) out.set(k, x); else if (combine) out.set(k, combine(cur, x)); else if (isNewer(x, cur)) out.set(k, x); });
  return [...out.values()];
}
/* A studied topic has parts that change on different devices: the lecture's details, the Socratic drill and prerequisite credit.
   Each part is merged on its own, so a long drill on the phone can't undo a lecture rebuilt on the laptop, or the other way round. */
function socNewer(x, cur) { if (!x) return false; if (!cur) return true; return (x.rev || 0) !== (cur.rev || 0) ? (x.rev || 0) > (cur.rev || 0) : (x.edited || x.at || 0) > (cur.edited || cur.at || 0); }
function mergeStudied(a, b) {
  const base = (+b.date || 0) > (+a.date || 0) ? b : a, out = { ...base }, credit = Math.max(+a.creditAt || 0, +b.creditAt || 0), soc = socNewer(b.socratic, a.socratic) ? b.socratic : a.socratic;
  if (credit) out.creditAt = credit; else delete out.creditAt;
  const tr = Math.max(+a.transferAt || 0, +b.transferAt || 0); if (tr) out.transferAt = tr; else delete out.transferAt; // Transfer cards unlocked on either device stay unlocked.
  if (soc) out.socratic = soc; else delete out.socratic;
  delete out.rev; return out;
}
const COMBINE = { prism_studied:mergeStudied, prism_guided_v3:mergeCourse, prism_questions:mergeQuestion, prism_cases:mergeCase, prism_deep:mergeDeep };
function mergeData(local, remote) {
  const all = tombs(local.prism_deleted); tombs(remote.prism_deleted).forEach((at, id) => { if (!all.has(id) || at > all.get(id)) all.set(id, at); });
  const kept = tombList(all), gone = new Set(kept.map(t => t.id)), out = {};
  SYNC_KEYS.forEach(k => {
    const a = local[k], b = remote[k];
    if (k === "prism_deleted") out[k] = kept;
    else if (a == null && b == null) return;
    else if (k === "prism_kg") out[k] = { nodes:mergeList(a?.nodes, b?.nodes, gone), edges:mergeList(a?.edges, b?.edges, gone) };
    else if (Array.isArray(a) || Array.isArray(b)) out[k] = mergeList(a, b, gone, COMBINE[k]).sort((x, y) => stamp(y) - stamp(x));
    else out[k] = { ...(b || {}), ...(a || {}) };
  });
  out.packs = mergeList(local.packs, remote.packs, gone); out.bodies = [...(remote.bodies || []), ...(local.bodies || [])];
  return out;
}
async function syncBundle() {
  const data = Object.fromEntries(SYNC_KEYS.map(k => [k, load(k, null)]));
  // Diagram copies stay on the device, which keeps the synced file small.
  await tidyBodies(); data.packs = (await packs()).map(p => ({ ...p, visuals:(p.visuals || []).filter(v => !/^data:/.test(v.url || "")) }));
  data.bodies = await bodies();
  return data;
}
/* Merging can't delete, so a reset replaces the synced copy and leaves a date the other devices obey. */
async function wipeSynced(stamp) {
  if (!S.ai.p.github?.key) return true;
  try {
    if (!S.ai.gistId) S.ai.gistId = (await ghFetch("/gists?per_page=100")).find(g => g.files?.[SYNC_FILE])?.id || "";
    if (S.ai.gistId) await ghFetch("/gists/" + S.ai.gistId, { method:"PATCH", body:JSON.stringify({ files:{ [SYNC_FILE]:{ content:JSON.stringify({ prism_reset:stamp }) } } }) });
    return true;
  } catch { return false; }
}
async function ghFetch(path, opts = {}) {
  const r = await fetchT(GH + path, 20000, { ...opts, headers:ghHeaders() });
  if (!r.ok) throw new Error(r.status === 401 ? "GitHub rejected the token." : r.status === 403 ? "That token can't use Gists." : `GitHub returned ${r.status}.`);
  return r.json();
}
function syncNow() {
  if(driveBusy)return Promise.reject(Error("Finish the linked file sync first."));
  if (S.syncing) return S.syncing;
  S.syncing = runSync().finally(() => { S.syncing = null; });
  return S.syncing;
}
/* A sync can finish while you're reading or typing, so the page is redrawn only when what you're looking at changed. */
function studyView() { const c = courses()[0], u = c?.lessons[c.at]; return { tab:S.tab, at:c ? `${c.id}|${u ? lessonKey(u) : ""}` : "", course:JSON.stringify(c || null) }; }
const midAnswer = () => [...document.querySelectorAll("textarea, input[type=text], input:not([type])")].some(x => x.offsetParent && x.value !== x.defaultValue);
function keepFirst(merged, id) { const l = merged.prism_guided_v3, i = l?.findIndex(c => c.id === id); if (i > 0) l.unshift(...l.splice(i, 1)); }
function refreshAfterSync(was) {
  if (S.tab === "ask" && askWork) return; // An answer is being written. The page is redrawn when it arrives.
  if (S.tab === "guided") { const now = studyView(); if (courseWorking || (was.tab === "guided" && (now.course === was.course || (now.at === was.at && midAnswer())))) return; }
  else if (midAnswer()) return;
  showTab(S.tab);
}
async function runSync() {
  if (!S.ai.p.github?.key || S.ai.syncOff) return null;
  if (navigator.onLine === false) throw new Error("You're offline, so nothing was synced.");
  if (!S.ai.gistId) { const list = await ghFetch("/gists?per_page=100"); S.ai.gistId = list.find(g => g.files?.[SYNC_FILE])?.id || ""; persistAI(); }
  const local = await syncBundle(); let merged = local;
  if (S.ai.gistId) {
    const g = await ghFetch("/gists/" + S.ai.gistId), f = g.files?.[SYNC_FILE];
    if (f) {
      const text = f.truncated ? await (await fetchT(f.raw_url, 20000)).text() : f.content, remote = JSON.parse(text);
      if (!S.ai.lastSync) S.ai.resetSeen = Math.max(S.ai.resetSeen || 0, +remote.prism_reset || 0); // A device joining for the first time keeps its own work.
      if (+remote.prism_reset > (S.ai.resetSeen || 0)) { // Another device reset everything, so this one follows.
        await wipeStores(); [...SYNC_KEYS, "prism_exam", "prism_session", "prism_drawing", "prism_drawing_change"].forEach(drop); await flushStore();
        S.ai.resetSeen = +remote.prism_reset; persistAI(); location.reload(); return null;
      }
      // Deletion records last 90 days. A device away for longer may bring back things deleted elsewhere, so it says so.
      if (S.ai.lastSync && Date.now() - S.ai.lastSync > TOMB_DAYS * 864e5) toast("This device hadn't synced for over 90 days. Check for anything you deleted on another device, as it may be back.", true);
      SYNC_KEYS.forEach(k => { local[k] = load(k, null); }); // Read again, so work saved during the download isn't overwritten.
      merged = mergeData(local, remote);
    }
  }
  const view = studyView(); if (S.tab === "guided") keepFirst(merged, courses()[0]?.id);
  await applyMerged(merged); merged.bodies = await bodies();
  merged.prism_reset = S.ai.resetSeen || 0;
  const body = JSON.stringify({ description:"PRISM sync", files:{ [SYNC_FILE]:{ content:JSON.stringify(merged) } } });
  if (S.ai.gistId) await ghFetch("/gists/" + S.ai.gistId, { method:"PATCH", body });
  else { const made = await ghFetch("/gists", { method:"POST", body:JSON.stringify({ description:"PRISM sync", public:false, files:{ [SYNC_FILE]:{ content:JSON.stringify(merged) } } }) }); S.ai.gistId = made.id; }
  S.ai.lastSync = Date.now(); persistAI(); counts(); renderPacks();
  if (!["workbench", "today", "deep"].includes(S.tab)) refreshAfterSync(view);
  return merged;
}
/* Saves a merged copy on this device. Shared by sync and by merging a backup file. */
async function applyMerged(merged) {
  SYNC_KEYS.forEach(k => { if (merged[k] != null) save(k, merged[k]); });
  await putBodies(merged.bodies); await tidyBodies(); await pruneBodies();
  const mine = await packs(), keep = new Set((merged.packs || []).map(p => p.key));
  for (const p of mine) if (!keep.has(p.key)) await idb("readwrite", st => st.delete(p.key));
  for (const p of merged.packs || []) {
    const have = mine.find(x => x.key === p.key);
    if (have && (p.savedAt || 0) <= (have.savedAt || 0)) continue;
    // Diagram copies stored on this device are kept, without doubling ones the other copy also has.
    const seen = new Set(), visuals = [...(have?.visuals || []).filter(v => /^data:/.test(v.url || "")), ...(p.visuals || [])].filter(v => !seen.has(v.url) && seen.add(v.url));
    await idb("readwrite", st => st.put({ ...p, visuals }));
  }
}

/* ---------- Backups that merge like sync ----------
   Restoring compares the file with what's here, shows what would change, and by default merges item by item:
   new things are added, newer versions replace older ones, and nothing only on this device is lost. */
const BACKUP_KEYS = [...SYNC_KEYS, "prism_scores", "prism_pace"];
const DATA_NAMES = { prism_questions:"Questions", prism_cases:"Situations to use ideas in", prism_deep:"Problems you went deeper on", prism_media:"Saved pictures and videos", prism_activity:"Study activity", prism_rewards:"Points and badges", prism_guided_v3:"Guided courses", prism_waiting:"Topics waiting on a prerequisite", prism_vault:"Notes", prism_kg:"Knowledge graph topics", prism_spaced_queue:"Review cards", prism_misconceptions:"Recorded mistakes", prism_claims:"Disputes you're watching", prism_studied:"Studied topics", prism_exams:"Past papers", prism_flags:"Flagged errors", prism_calibration:"Confidence log", prism_metacog:"Answer confidence ratings", prism_known:"Things you know", prism_updates:"Literature updates", prism_custom_prompts:"Custom prompts", prism_scores:"Model scores", prism_pace:"Study pace", prism_revlog:"Review history", prism_redteam:"Red team results", prism_series:"Lecture series", prism_series_offers:"Planned series", packs:"Saved lectures" };
const itemName = x => String(x?.title || x?.topic || x?.front || x?.issue || x?.concept || x?.where || x?.data?.label || x?.label || x?.name || x?.q || (x?.at ? new Date(+x.at).toLocaleDateString() : "") || idOf(x)).replace(/\s+/g, " ").slice(0, 70);
async function backupBundle() {
  const d = Object.fromEntries(BACKUP_KEYS.map(k => [k, load(k, null)]));
  await tidyBodies(); d.prism_packs = await packs(); d.prism_bodies = await bodies();
  d.prism_backup = { v:2, at:Date.now(), app:APP_VERSION };
  return d;
}
/* A backup file names packs and long texts differently from the sync file. Both are accepted. */
const asSync = d => ({ ...d, packs:d.prism_packs || d.packs || [], bodies:d.prism_bodies || d.bodies || [] });
const listsOf = d => [...BACKUP_KEYS.filter(k => !["prism_deleted", "prism_kg"].includes(k)).map(k => [k, d[k]]), ["prism_kg", d.prism_kg?.nodes], ["packs", d.packs]];
/* What merging "there" into "here" would do, per kind of data. Ties keep this device's copy, as the merge does. */
function compareData(here, there) {
  const goneHere = goneIds(here.prism_deleted), goneThere = goneIds(there.prism_deleted), rows = [], theirLists = Object.fromEntries(listsOf(there));
  for (const [k, a] of listsOf(here)) {
    const b = theirLists[k], r = { key:k, name:DATA_NAMES[k] || k, added:[], updated:[], kept:[], removed:[], stillDeleted:[] };
    if ((a && !Array.isArray(a)) || (b && !Array.isArray(b))) { // Settings-like objects: new entries are added, and this device's own entries win.
      const mine = a || {}; Object.keys(b || {}).forEach(id => { if (!(id in mine)) r.added.push({ name:id }); else if (JSON.stringify(mine[id]) !== JSON.stringify(b[id])) r.kept.push({ name:id }); });
    } else {
      const mine = new Map((a || []).map(x => [idOf(x), x]));
      for (const x of b || []) {
        const id = idOf(x), cur = mine.get(id);
        if (goneHere.has(id)) { if (!cur) r.stillDeleted.push(x); continue; }
        if (goneThere.has(id)) continue;
        if (!cur) r.added.push(x);
        else if (JSON.stringify(cur) !== JSON.stringify(x)) {
          const won = COMBINE[k] ? JSON.stringify(COMBINE[k](x, cur)) !== JSON.stringify(cur) : isNewer(x, cur) && !isNewer(cur, x);
          (won ? r.updated : r.kept).push(x);
        }
      }
      const theirs = new Set((b || []).map(idOf)); mine.forEach((x, id) => { if (goneThere.has(id) && !theirs.has(id)) r.removed.push(x); });
    }
    if (r.added.length || r.updated.length || r.kept.length || r.removed.length || r.stillDeleted.length) rows.push(r);
  }
  return rows;
}
/* Adds the file's model scores and study pace without overwriting this device's own. */
function mergeExtras(d) {
  if (d.prism_scores && typeof d.prism_scores === "object") { const mine = load("prism_scores", {}); save("prism_scores", { ...d.prism_scores, ...mine }); }
  if (d.prism_pace && typeof d.prism_pace === "object" && load("prism_pace", null) === null) save("prism_pace", d.prism_pace);
}
async function mergeBackup(d) {
  const here = asSync(await backupBundle()), there = asSync(d);
  await applyMerged(mergeData(here, there)); mergeExtras(d);
  counts(); renderPacks(); syncSoon();
}
/* The old way: everything in the file replaces what's here. Kept for going back to an exact earlier state. */
async function replaceBackup(d) {
  let n = 0;
  BACKUP_KEYS.forEach(k => { if (d[k] != null) { save(k, d[k]); n++; } });
  if (Array.isArray(d.prism_packs)) for (const p of d.prism_packs) { await idb("readwrite", st => st.put(p)); n++; }
  await putBodies(d.prism_bodies); await tidyBodies();
  if (!n) throw new Error("no PRISM data in that file");
  counts(); renderPacks();
}
/* Each download remembers a fingerprint of every item, so Settings can say what changed since. */
async function rememberBackup(d) {
  const fp = {};
  for (const [k, list] of listsOf(asSync(d))) fp[k] = Array.isArray(list) ? Object.fromEntries(list.map(x => [idOf(x), hashText(JSON.stringify(x))])) : list ? { "*":hashText(JSON.stringify(list)) } : {};
  await kv.set("backup:last", { at:d.prism_backup.at, fp });
}
async function sinceBackup() {
  const last = await kv.get("backup:last"); if (!last) return null;
  const now = asSync(await backupBundle()), parts = [];
  for (const [k, list] of listsOf(now)) {
    const old = last.fp[k] || {}; let n = 0;
    if (Array.isArray(list)) { const ids = new Set(); list.forEach(x => { const id = idOf(x); ids.add(id); if (old[id] !== hashText(JSON.stringify(x))) n++; }); n += Object.keys(old).filter(id => !ids.has(id)).length; }
    else if (list && old["*"] !== hashText(JSON.stringify(list))) n = 1;
    if (n) parts.push([DATA_NAMES[k] || k, n]);
  }
  return { at:last.at, parts };
}
async function backupLine() {
  const e = $("backupLine"); if (!e) return;
  try {
    const s = await sinceBackup();
    e.textContent = !s ? "You haven't downloaded a backup on this device yet." : !s.parts.length ? `Nothing has changed since your last backup on ${new Date(s.at).toLocaleString()}.`
      : `Changed since your last backup on ${new Date(s.at).toLocaleString()}: ${s.parts.map(([n, c]) => `${n.toLowerCase()} (${c})`).join(", ")}.`;
  } catch { e.textContent = ""; }
}
function showMergePreview(d, fileName) {
  const rows = S.restore.rows, made = d.prism_backup?.at ? `made on ${new Date(d.prism_backup.at).toLocaleString()}${d.prism_backup.app ? ` with PRISM ${esc(d.prism_backup.app)}` : ""}` : `from ${esc(fileName)}`;
  const list = (xs, verb) => xs.length ? `<details><summary>${xs.length} ${verb}</summary><ul class="small">${xs.slice(0, 12).map(x => `<li>${esc(itemName(x))}</li>`).join("")}${xs.length > 12 ? `<li class="muted">and ${xs.length - 12} more</li>` : ""}</ul></details>` : "";
  const changes = rows.filter(r => r.added.length || r.updated.length || r.removed.length);
  $("mergeBody").innerHTML = `<p class="small muted">Backup ${made}.</p>
    ${changes.length ? `<p>Merging adds what's new and takes the newer version of anything changed in both places. Anything only on this device stays.</p>` : `<p>This backup has nothing newer than what's already here.</p>`}
    <div class="list">${rows.map(r => `<div class="item stack" style="gap:4px"><strong>${esc(r.name)}</strong>${list(r.added, "new, will be added")}${list(r.updated, "newer in the backup, will be updated")}${list(r.removed, "deleted on the other device, will be removed")}${list(r.kept, "newer here, kept as they are")}${list(r.stillDeleted, "you deleted here since, will stay deleted")}</div>`).join("") || `<p class="small muted">Everything in the backup is already here.</p>`}</div>
    <p class="small muted">To go back to exactly what the backup holds, including things you've deleted or changed since, use Replace instead.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-act="close">Cancel</button><button class="btn" data-act="restore-replace">Replace everything</button>${changes.length ? `<button class="btn primary" data-act="restore-merge">Merge changes</button>` : ""}</div>`;
  $("mergeDlg").showModal();
}
const syncLine = () => { const e = $("syncLine"); if (e) e.textContent = S.ai.syncOff ? "Sync is paused because your synced copy couldn't be cleared when you reset. Sync now will bring that copy back." : S.ai.lastSync ? `Last synced ${new Date(S.ai.lastSync).toLocaleString()}.` : "Not synced yet."; };
let syncTimer;
const syncSoon = () => { if (!S.ai.p.github?.key || S.ai.syncOff) return; clearTimeout(syncTimer); S.syncPending = true; syncTimer = setTimeout(() => { S.syncPending = false; syncNow().then(syncLine).catch(() => {}); }, 20000); };
document.addEventListener("visibilitychange", () => { if (document.hidden && S.syncPending) { clearTimeout(syncTimer); S.syncPending = false; syncNow().catch(() => {}); } });

