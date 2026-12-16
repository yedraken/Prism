window.__prismBack = () => {
  const d = document.querySelector("dialog[open]");
  if (d) { d.close(); return true; }
  if (S.tab === "workbench" && S.pane === "workout" && matchMedia("(max-width: 899px)").matches) { setPane("sources"); return true; }
  if (S.tab !== "today") { showTab("today"); return true; }
  return false;
};
window.__prismShare = (text, subject) => {
  showTab("workbench"); setPane("sources");
  const url = (text.match(/https?:\/\/\S+/) || [""])[0], only = text.trim() === url;
  if (subject && !$("topic").value) $("topic").value = subject.slice(0, 90);
  S.cards.unshift({ id:uid(), mine:true, checked:true, badge:"SHARED TO PRISM", title:subject || url || "Shared text", text });
  renderCards();
  toast(only ? "Link saved. Search the topic, or share selected text for the full passage." : "Added to your sources");
};
/* Every button names its action in data-act. Each feature adds its own with Object.assign, in actions/. */
const actions = {
  tab: el => showTab(el.dataset.tab),
  pane: el => setPane(el.dataset.p),
  config: () => $("config").classList.toggle("open"),
  view: el => setView(el.dataset.v),
  "go-tab": el => showTab(el.dataset.v),
  "go-review": el => { S.revMode = el.dataset.v; S.deck = null; showTab("queue"); },
  "go-study": el => { showTab("workbench"); setPane("workout"); setView(el.dataset.v); },
  "tp-open": async el => {
    const p = (await packs()).find(x => x.key === el.dataset.k || norm(x.topic) === norm(el.dataset.t));
    if (p) return packOpen(p);
    if (S.lecture && norm(S.lecture.topic) === norm(el.dataset.t)) { showTab("workbench"); setPane("workout"); return setView("lecture"); }
    $("topic").value = el.dataset.t; showTab("workbench"); setPane("sources"); busy($("fetchBtn"), "Searching…", fetchSources);
  },
  close: el => el.closest("dialog").close(),
  disc: el => setDiscipline(el.dataset.k),
  mode: el => { S.mode = el.dataset.mode; document.querySelectorAll("#modeSeg button").forEach(b => b.setAttribute("aria-pressed", b === el)); modeLabel(); renderRedTeam(); saveSession(); },
  expand: el => { $("cb" + el.dataset.i).classList.toggle("clamp"); el.textContent = el.textContent === "Expand" ? "Collapse" : "Expand"; },
  read: () => {
    if (S.view === "lecture" && S.lecture) return speak([S.lecture.overview, ...(S.lecture.sections || []).map(x => `${x.heading}. ${x.teaching}`)].join(" "));
    if (!S.cartridge) return speak("Generate a workout first.");
    speak(S.cartridge.map((c, i) => `Step ${i + 1}. ${c.stepTitle}. ${c.scenarioOrFlawedText || ""} ${c.question}`).join(" "));
  },
  mic: () => setMic(!speech.on),
  sample: () => {
    $("topic").value = SAMPLE.topic; setDiscipline(SAMPLE.discipline);
    S.cartridge = JSON.parse(JSON.stringify(SAMPLE.cartridge)); S.cartFor = { topic:SAMPLE.topic, discipline:SAMPLE.discipline }; S.answers = []; S.isSample = true; S.quality = "";
    renderCartridge(); $("evaluation").hidden = true; setPane("workout"); setView("workout"); saveSession();
  },
};

