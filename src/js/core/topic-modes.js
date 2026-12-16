/* ---------- Topic modes: what a student must be able to DO with a topic, decided in the lecture call at no extra cost ----------
   The discipline says where a topic lives; the mode says how to question it. Propositional logic filed under philosophy
   is still a formal procedure, so it gets translation, execution and countermodel questions, not essay prompts. */
const TOPIC_MODES = {
  formal_procedural:{ name:"Formal procedure", short:"something you work through step by step, such as truth tables, proofs or algorithms" },
  transfer_tool:{ name:"Tool to apply elsewhere", short:"a method whose value is using it on other problems, such as a logic for arguments or a statistical test" },
  mechanistic:{ name:"Mechanism", short:"a causal process in the world, such as a pathway or an economic mechanism" },
  discursive:{ name:"Debate and interpretation", short:"positions, readings and arguments to weigh" }
};
const MODE_DEFAULT = { maths:"formal_procedural", physsci:"mechanistic", lifesci:"mechanistic", geography:"mechanistic", socsci:"mechanistic", psychology:"mechanistic", wellbeing:"mechanistic",
  philosophy:"discursive", history:"discursive", literature:"discursive", artmedia:"discursive", religion:"discursive" };
const normMode = (m, key) => { const v = String(m || "").toLowerCase().trim().replace(/[\s-]+/g, "_"); return TOPIC_MODES[v] ? v : MODE_DEFAULT[key] || "discursive"; };
/* Your own choice on the lecture page wins over the AI's. */
const topicMode = l => l ? normMode(l.modeSet || l.topicMode, l.discipline || S.discipline) : "discursive";
const appliedMode = l => ["formal_procedural", "transfer_tool"].includes(topicMode(l));
