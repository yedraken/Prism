/* Tools for particular subjects, added on top of the general diagrams. Each one is a visualForm with when:/words in the lesson's title/,
   so it is only offered where it fits: to the writer in the prompt, and to you under "Add a diagram or model". To add one, register it
   here with a drawing in visualDraw. It then works everywhere the general ones do. */
const visualLive = {}; // form -> what to redraw when a slider moves. Anything not listed is a general model.
const econFields = { market:["demand", "supply"], ceiling:["demand", "supply", "control"], floor:["demand", "supply", "control"], frontier:["position"] };
const SLIDER_NAMES = { demand:"Demand shift", supply:"Supply shift", control:"Price control", position:"Share spent on X" };
const specialSliders = v => (econFields[v.form] ? econFields[v.form].map(k => [k, SLIDER_NAMES[k], ...(k === "position" ? [0, 100, 1] : [-3, 3, 1])]) : modelFields[v.form === "chance" ? "probability" : v.form]).map(([k, label, lo, hi, step]) => `<label class="vz-slide"><span>${esc(label)}</span><output>${v.at[k]}</output><input type="range" data-vz-slide="${k}" min="${lo}" max="${hi}" step="${step}" value="${v.at[k]}"></label>`).join("");
const oldFigure = v => parseFigure({ kind:v.form === "chance" ? "probability" : v.form, title:v.title || "Diagram", ...v.at }, { sections:[1] }, true);
function legacyTool(form, x) {
  visualForm(form, { ...x, read(lines) {
    const { set } = vSettings(lines, ["demand", "supply", "control", "position", "a", "b", "c", "prior", "hit", "other", "z"]), at = {}, fields = econFields[form]?.map(k => [k, "", k === "position" ? 0 : -3, k === "position" ? 100 : 3, 1, k === "position" ? 50 : k === "control" ? (form === "ceiling" ? -2 : 2) : 0]) || modelFields[form === "chance" ? "probability" : form];
    for (const [k, , lo, hi, , start] of fields) { const n = vNumber(set[k]?.[0]); at[k] = Number.isFinite(n) ? plotLimit(n, lo, hi) : start; }
    return { at };
  } });
  visualLive[form] = v => figureSvg(oldFigure(v)); visualDraw[form] = v => `<div class="vz-live vz-paper">${visualLive[form](v)}</div>${specialSliders(v)}`;
}
legacyTool("market", { name:"Supply and demand", for:"what a shift in demand or supply does to price and quantity", when:/supply|demand|market equilib|price mechanism/i, how:"demand: 2\nsupply: 0\n" });
legacyTool("ceiling", { name:"Price ceiling", for:"a maximum price, and the shortage it causes", when:/price ceiling|rent control|maximum price|price control/i, how:"control: -2\n" });
legacyTool("floor", { name:"Price floor", for:"a minimum price, and the surplus it causes", when:/price floor|minimum (price|wage)|price control/i, how:"control: 2\n" });
legacyTool("frontier", { name:"Production possibilities", for:"trading one good off against another", when:/production possib|opportunity cost|comparative advantage|scarcity/i, how:"position: 50\n" });
legacyTool("normal", { name:"Area under the normal curve", for:"how much of a normal distribution lies below z", when:/normal distribution|standard normal|z.score|gaussian|hypothesis test/i, how:"z: 1\n" });
legacyTool("chance", { name:"Probability tree", for:"how a test result changes the odds", when:/bayes|conditional prob|base rate|probability tree|medical test|false positive/i, how:"prior: 0.01\nhit: 0.9\nother: 0.05\n" });
/* The earlier hands-on models that suit one subject. The heart, a list of causes and an argument went: the general forms draw those for any topic. */
[["tax", 0, "Who really pays a tax", "how a tax splits between buyer and seller", /\btax|elasticity|deadweight|tax incidence/i],
 ["slope", 1, "Slope and area under a curve", "how a derivative and an integral move together", /calculus|derivative|differentiat|integra(l|tion)/i],
 ["interval", 2, "Confidence interval", "how sample size changes certainty", /confidence interval|sampling|sample size|standard error|inferential/i],
 ["forces", 3, "Forces on a block", "how unbalanced forces accelerate something", /\bforces?\b|newton|mechanics|free.body/i],
 ["gain", 4, "Feedback strength", "whether a disturbance dies away or grows", /feedback|homeostasis|control theory|regulation of/i],
 ["circuit", 5, "Logic circuit and truth table", "A and not B, as a circuit", /logic gate|boolean|logic circuit|digital logic|truth.table/i],
 ["payoff", 6, "Payoff matrix", "each player's best response", /game theory|prisoner|nash|payoff|strategic interaction/i],
 ["triangle", 7, "Right-angled triangle", "how the sides and angles depend on each other", /geometry|triangle|pythagor|trigonometr/i],
 ["heatmap", 8, "Averages over an area", "how grouping hides the hottest place", /heat island|spatial (scale|data|analysis)|modifiable areal|choropleth/i]
].forEach(([form, i, name, use, when]) => { visualForm(form, { name, for:use, when, read:() => ({ lab:i }) }); visualDraw[form] = v => `<div class="vz-paper" data-lab-box>${labPanel(v.lab)}</div>`; });
