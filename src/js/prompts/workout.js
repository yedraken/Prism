/* ---------- Prompts. Workouts: what a good question looks like per subject, the tap-exercise spec, generating and marking. ----------
   Each builder returns the text sent to the model. Code that calls the AI passes in what it knows; the wording lives here. */
/* What a good question looks like in each subject. Sent with every workout request. */
const QUESTION_RULES = {
  philosophy:{ rule:"Name the exact thinker, argument or position. Make the student reconstruct, attack or defend a specific inference, not summarise a view.", bad:"What is utilitarianism?", good:"Mill says higher pleasures are those competent judges prefer. Does that make his hedonism circular, and how would he reply?" },
  history:{ rule:"Anchor every question in named people, places, dates and sources. Ask about causation, evidence and historians' disagreements.", bad:"Why was the French Revolution important?", good:"Lefebvre stresses the 1789 harvest while Furet stresses political discourse. Which explains the Great Fear better, and what evidence would settle it?" },
  lifesci:{ rule:"Use named structures, molecules, pathways and real values with units. Ask the student to predict what happens when one step changes.", bad:"What do the kidneys do?", good:"A patient loses 2 L of isotonic fluid. How do ECF volume, ICF volume and plasma osmolality each change, and which hormone responds first?" },
  physsci:{ rule:"Use named laws, quantities and units. Require reasoning from a conservation law or limit case, with numbers or an estimate where possible.", bad:"What is entropy?", good:"Two equal copper blocks at 300 K and 400 K touch inside an insulated box. Find the final temperature and the sign of the entropy change, then justify it." },
  maths:{ rule:"State precise definitions and hypotheses. Ask for a proof idea, a counterexample, or a worked result, and never accept a verbal description alone.", bad:"What is a limit?", good:"Find a sequence of continuous functions on [0,1] converging pointwise to a discontinuous function. Which step of the uniform limit theorem fails?" },
  psychology:{ rule:"Name the study, effect or theory. Ask about design, confounds, effect size and replication, then prediction in a specific scenario.", bad:"What is cognitive dissonance?", good:"Festinger and Carlsmith paid $1 or $20. What rival explanation does self-perception theory give, and what design would separate the two?" },
  wellbeing:{ rule:"Use the named therapy technique, physiological signal or evidence base from the sources. Ask for a concrete plan that the student could test within 24 hours.", bad:"Why is sleep important?", good:"Using stimulus control from CBT-I, design one week of rules for someone who lies awake for 40 minutes. Which rule will they resist, and why?" },
  socsci:{ rule:"Name the actors, incentives and institutions. Ask for second-order effects, with a model or real case behind each claim.", bad:"What is inflation?", good:"A city caps rents 10% below market. Trace who gains and loses after one year and ten years, and name the mechanism behind each change." },
  geography:{ rule:"Use named places, landforms, routes and measurements. Link the physical setting to a specific human outcome.", bad:"Why are rivers important?", good:"How does the Strait of Malacca's width and depth shape China's energy security, and what would a Kra canal change?" },
  literature:{ rule:"Quote or point to specific words, lines or scenes. Ask how form, syntax or narration creates the meaning, not what happens in the plot.", bad:"What are the themes of Hamlet?", good:"Hamlet's 'To be' speech never says 'I'. How does that impersonal grammar change what the soliloquy is doing?" },
  artmedia:{ rule:"Name the work, artist, medium and context. Ask about specific visual or formal choices and who they serve.", bad:"Why is the Mona Lisa famous?", good:"Velázquez puts the mirror at the back of Las Meninas. Whose viewpoint does that create, and how does it flatter the patron?" },
  religion:{ rule:"Name the text, myth, rite or tradition. Ask what social or cosmological work a specific element does, and compare it with a named parallel.", bad:"What is a creation myth?", good:"Compare the separation of sky and earth in Enuma Elish and Hesiod's Theogony. What does violence do for divine order in each?" }
};
/* What every workout step and exam part must do in each discipline, as yes-or-no checks a fast model can follow.
   "anchor" is a cheap test in code: a workout where fewer than 2 of 3 steps pass it is sent back once. */
const CRITERIA = {
  philosophy:{ checks:["It sets out one named argument, with its premises in order.", "It asks the student to do something to that argument: find the weakest premise, give a counterexample, or apply it to a new case.", "It never asks only what a thinker said, or whether the student agrees.", "Any argument you invent is labelled as invented."],
    mark:"Credit a fair statement of the position, a valid objection aimed at a named premise, and a reply to that objection. The conclusion alone earns nothing, and either side can earn full marks.",
    anchor:/premise|argument|objection|counterexample|infer|conclu|valid|thought experiment/i, need:"set out a named argument and ask the student to work on it" },
  religion:{ checks:["It names the text, tradition, rite or scholarly hypothesis.", "It gives a concrete passage, feature or piece of evidence to explain.", "Its answer never depends on whether a belief is true.", "It never only retells the story."],
    mark:"Credit evidence cited from the text or practice, and keeping what scholars argue separate from what believers hold. Never credit or penalise a view about whether the faith is true.",
    anchor:/text|passage|verse|gospel|scripture|myth|rite|ritual|tradition|hypothes|scholar|chapter|tablet|\d+:\d+/i, need:"name the text, tradition or hypothesis and give a passage or feature to explain" },
  psychology:{ checks:["It describes one study: who took part, what they did, and what was measured.", "It asks for a prediction, a confound or a rival explanation, not a definition.", "On an effect the lecture says is disputed, it asks the student to weigh the evidence and has no fixed answer.", "It names the study, or says that it is invented."],
    mark:"The design facts must be right: sample, conditions and measure. The evaluation is marked on reasoning: a named threat to validity, a rival explanation, and what would separate them.",
    anchor:/participant|study|experiment|sample|condition|group|trial|replicat|measur|design|effect size|meta-analy/i, need:"describe a study's participants, task and measure" },
  lifesci:{ checks:["It uses a named pathway, structure or molecule, with its parts in the right order.", "It changes one named part, by removing, blocking or doubling it, and asks what follows.", "It asks for the direction of change and the mechanism, not a label.", "An order step has at least four items."],
    mark:"There is one right answer. The key lists each component that must change and its direction. Credit each correct link in the chain, and cap the part at half marks if the central mechanism is wrong.",
    anchor:/block|inhibit|knock|remov|deficien|mutat|doubl|increas|decreas|loss|excess|activat|→|->/i, need:"change one named component and ask what follows" },
  wellbeing:{ checks:["It states the protocol, the population and how long the evidence ran.", "It asks whether a claim carries over to a different person, protocol or time span.", "It never gives or asks for personal medical advice.", "It never asks whether something is simply good or bad for you."],
    mark:"Credit matching the claim to the strength and length of the evidence, and naming what the studies did not test. Penalise claims that outrun the evidence.",
    anchor:/week|month|year|day|trial|protocol|participant|patient|adult|people|population|study|evidence|sample/i, need:"state the protocol, population and length of the evidence" },
  maths:{ checks:["The problem is fully specified and has one checkable answer, or it is a proof with exactly one flawed step.", "A planted flaw is a real error of reasoning, such as an inequality turned the wrong way, a missed case or dividing by something that could be zero, never a typo or an arithmetic slip.", "No answer depends on an assumption the problem doesn't state.", "The answer key gives the exact value, and a decimal value where there is one."],
    mark:"Check the final answer against the key, allowing equivalent forms such as π²/6 and 1.6449. For a proof, credit naming the flawed step and giving a correct repair.",
    anchor:/\d|[=+×÷^√∑∫πζ<>≤≥]|prove|proof|lemma|theorem|converg/i, need:"give a fully specified problem or proof" },
  physsci:{ checks:["It gives every quantity with its unit.", "It asks for a calculation or a prediction, or changes one variable and asks for the direction and the reason.", "It never fixes one right answer on a measurement the lecture says is disputed.", "Any value it relies on comes from the lecture or is given in the question."],
    mark:"The answer must be right, with units, within the tolerance. Give half marks for the right method with an arithmetic slip, and none for a right number with no reasoning.",
    anchor:/\d+(?:\.\d+)?\s*(?:[a-zµ°%Ω]|[A-Z][a-z]?\b)|doubl|halv|increas|decreas|rais|lower/i, need:"give quantities with units or change one variable" },
  geography:{ checks:["It names a real place and a process.", "It changes one driver and asks how an outcome somewhere else changes.", "It never treats a trend the lecture calls contested as settled.", "It asks for the chain of cause, link by link."],
    mark:"Credit each correct link of the causal chain in order, and naming the condition that makes it happen in that place.",
    anchor:/\b(?:in|at|of|across|over|near|off|from)\s+(?:the\s+)?[A-Z][a-z]+/, need:"name a real place and the process at work there" },
  history:{ checks:["It gives a dated event or a short source extract.", "When it asks about interpretation, it names at least one historian or school.", "It asks about cause, consequence or how far a source can be trusted, never only for a date or a story.", "Any extract you invent is labelled as invented."],
    mark:"Credit specific evidence such as names, dates and places, a counter-view named by its historian or school, and a judgement that follows from them. Narrative earns nothing.",
    anchor:/\b1\d{3}\b|\b20\d{2}\b|\b\d{1,2}(?:st|nd|rd|th)[- ]century\b|\bBCE?\b|\bAD\b|["“][^"”]{12,}["”]/, need:"give a dated event or a quoted source extract" },
  literature:{ checks:["It quotes a short passage or names a technique in a specific scene.", "It asks what the words or form do to the reader, not what happens.", "Where critics are split, it never fixes one correct reading.", "Any passage you invent is labelled as invented."],
    mark:"Credit a quotation, the technique named correctly, and its effect explained. Any reading the text can support earns full marks.",
    anchor:/["“‘][^"”’]{8,}["”’]|chapter|scene|line|passage|sentence|narrat|prologue|frame|stanza/i, need:"quote a passage or name a technique in a specific scene" },
  artmedia:{ checks:["It names one work, its maker and its date.", "It points to one feature a viewer can see or hear.", "It asks what that feature does or what it broke with, never for a matter of taste.", "A described work that is invented is labelled as invented."],
    mark:"Credit a visible feature, its context, and a link between the two that is argued, not asserted.",
    anchor:/\b1\d{3}\b|\b20\d{2}\b|painting|sculpture|canvas|film|print|photograph|object|light|colou?r|composition|frame|shot/i, need:"name the work and a feature you can see or hear" },
  socsci:{ checks:["It states the model's assumption, such as competitive or monopsony employers, before it asks for a prediction.", "It names the study, place or group when it uses an empirical result.", "Where the result depends on the model, or the lecture records a dispute, it has no single fixed answer.", "It asks who gains and who loses, not only the average effect."],
    mark:"The prediction must follow from the stated assumption. Credit saying which group or region the result applies to, and naming what makes the effect hard to measure.",
    anchor:/assum|competitive|monopson|model|elastic|identif|treatment|comparison|control|region|group|teen|worker|firm|employer/i, need:"state the model's assumption or the group affected" }
};
const ANCHOR_CHECK = "It names a specific study, person, place, text, value or passage, so it couldn't be answered by someone who hasn't studied this topic.";
const criteriaBrief = (k, what = "step") => { const c = CRITERIA[k]; return c ? `Checks for every ${DISCIPLINES[k].name} ${what}. Each must be true:\n${[...c.checks, ANCHOR_CHECK].map((x, i) => `${i + 1}. ${x}`).join("\n")}` : ""; };
const WIDGET_SPEC = {
  order:`type "order": a sequence the student taps into place. "widget":{"items":["first","second","third","fourth"]} with 4 short items in the CORRECT order.`,
  switchboard:`type "switchboard": something changes and the student predicts each result. "widget":{"event":"what changed","labels":["↑ Rises","↓ Falls","— No change"],"rows":[{"name":"variable","answer":0,"why":"one line"}]} with 3 rows, where answer is the index of the correct label. If the question is about policy effects, use the labels "Intended result" and "Backfire" instead.`,
  choice:`type "choice": "widget":{"options":[{"text":"option","correct":false,"why":"one line on why it's right or wrong"}]} with exactly 3 plausible options and exactly 1 correct.`,
  sniper:`type "sniper": the student taps the exact faulty sentence or line. "widget":{"segments":[{"text":"one sentence or proof line","flaw":false,"why":"one line, required for the flawed one"}]} with 4 segments and exactly 1 where flaw is true. For a close reading of an unseen passage, the segments are its clauses and the one marked flaw is the clause that does the work the question asks about.`,
  match:`type "match": "widget":{"pairs":[{"left":"term or symbol","right":"what it means or does"}]} with 3 or 4 pairs.`,
  text:`type "text": a short written answer of 2 or 3 sentences. "widget":{}.`,
  debugger:`type "debugger": a Step Debugger. "widget":{"lines":["each line of a derivation, proof, calculation, code trace or argument, in order"],"badLine":3,"reasons":[{"text":"why that line is invalid","correct":true},{"text":"a plausible wrong reason","correct":false}]} with 4 to 6 lines, "badLine" the number of the FIRST invalid line counting from 1, and exactly 3 reasons with exactly 1 correct. Every line before badLine must be valid.`,
  toggle:`type "toggle": a Counterexample Toggle. "widget":{"vars":[{"sym":"P","means":"what P stands for in the scenario"}],"premises":["P → Q","Q"],"conclusion":"P"} with 2 to 4 letters from P, Q, R, S, premises and conclusion written with only those letters and the symbols ¬ ∧ ∨ → ↔ and brackets. The argument must be INVALID, so that some true/false setting makes every premise true and the conclusion false. The student finds that setting.`
};
const widgetBrief = types => `Step types:\n${types.map((t, i) => `Step ${i + 1} must be ${WIDGET_SPEC[t]}`).join("\n")}\nKeep every option and sentence short enough to read on a phone. Follow the recipe for each step using its type.`;
function evaluatePrompt({ own, d, key, topic, pins, answers }) {
  return `${own ? studyPrefix(own) : `${TEACHING_STYLE}\n\n`}You are an Oxford tutor grading a student's 3-step workout and extracting semantic triplets for their knowledge graph. ${SOURCE_RULE}
Discipline: ${d.name} (${d.model})
Instructions: ${discTeach(key)}
Topic: ${topic}
${own ? "The workout came from the sources and lecture above." : "There is no lecture for this workout."}

Known recurring mistakes: ${relevantMistakes(key).map(m => `${m.id}: ${m.concept}`).join("; ") || "None"}
Student's diagram pins: ${pins || "None"}
Submissions:
${JSON.stringify(answers, null, 1)}

Each step's plantedFlawOrMechanism is the answer the question was built around, so check whether the student found it. Credit a different answer if it is correct. Steps marked autoMarked were tap exercises marked in the app, so don't rescore them, but use them when writing feedback. numericScore must rate only the written steps. Score honestly. A blank answer earns nothing for that step.
Respond in strict JSON:
{"numericScore":0-100,"stepCritiques":[{"step":"string","verdict":"sharp praise, the nuance they missed, and the ideal expert answer"}],"masterySummary":"2-sentence synthesis of the topic","misconceptions":[{"concept":"short concept name","mistake":"what the student got wrong"}],"fixedMistakes":["ids of known mistakes the student has now clearly overcome"],"triplets":[{"source":"Concise Concept","relation":"active verb phrase","target":"Concise Concept"}],"spacedTransferChallenge":{"futureScenario":"a novel real-world case to test transfer in 7 days. Name the topic and give every fact needed, so it makes complete sense alone. Never refer to this workout, the sources or the lecture","expertKey":"the answer key for self-grading"}}`;
}
function capstonePrompt({ nodes }) {
  return `The user selected ${nodes.length} concepts for a capstone synthesis essay:
${nodes.map(n => `- ${n.label} (${n.discipline}): ${n.summary}`).join("\n")}
Create one Oxford viva prompt that requires weaving ALL of them into a coherent thesis or diagnosis.
Respond in strict JSON: {"capstonePrompt":"string","gradingRubric":"what a top-tier synthesis must connect"}`;
}
function bridgePrompt({ a, b }) {
  return `Forge a cross-disciplinary connection between:
Node 1: "${a.label}" (${a.discipline}): ${a.summary}
Node 2: "${b.label}" (${b.discipline}): ${b.summary}
Respond in strict JSON: {"structuralParallel":"string","edgeRelation":"short active verb, max 4 words","synthesisQuestion":"string"}`;
}
function analysisPrompt({ d, topic, key, src }) {
  return `You are an elite ${d.name} scholar. ${SOURCE_RULE}
Topic: ${topic}
Discipline instructions: ${discTeach(key)}
Reference material:
${src.slice(0, +S.ai.budget)}

Give a dense, expert-level breakdown following the instructions. Respond in JSON: {"analysis":"string"}`;
}
function workoutPrompt({ d, topic, key, rules, mode, types }) {
  return `${studyPrefix(S.lecture)}You are a ${d.name} examiner writing a 3-step deep-learning workout on one exact topic. ${SOURCE_RULE}
Treat "${topic}" strictly as a ${d.name} topic. If the name has other meanings, use only the ${d.name} meaning.
Apex model: ${d.model}
Discipline instructions: ${discPrompt(key)}
${MODE_RULES[topicMode(S.lecture)].workout}
${downstreamLine(S.lecture)}
${movesLine(S.lecture)}
What good ${d.name} questions look like: ${rules.rule}
Too generic: "${rules.bad}"
The standard to reach (style only, do not reuse this content): "${rules.good}"
${mode}
Student level: ${LEVEL_TEXT[S.lecture?.level || effectiveLevel()]}
${prereqGaps().length ? `The student isn't yet secure in: ${prereqGaps().map(p => p.concept).join("; ")}. Keep the full standard, but make the hints bridge these gaps.` : ""}
${relevantMistakes(key).length ? `Test these recurring mistakes where they fit: ${relevantMistakes(key).map(m => m.concept).join("; ")}.` : ""}
${(S.lecture?.sections || []).filter(x => x.checkResult === "missed").length ? `The student missed these lecture checks: ${S.lecture.sections.filter(x => x.checkResult === "missed").map(x => x.check.question).join(" | ")}.` : ""}
Rules for every step:
- Ground the rule, mechanism or analytical idea the step uses in the reference packet, and copy the exact words that state it, 6 to 25 words long, into "sourceEvidence".
- The case the student works on should be new: a fresh study design, patient, policy, passage, frame, ritual, clause, circuit or argument. Label it as invented. Never present an invented passage, quote or study as real.
- Give every step a concrete case or input that the lecture doesn't already use. Never reuse the lecture's own examples or worked examples.
- Never disguise recall as application, such as "a colleague asks you to define X". The answer must not be a sentence the lecture already states.
- Use the discipline's own terms and name the specific things involved.
- A student who knows only general ideas and has not studied this topic must not be able to answer it.
- No definition or recall questions.
- Present anything you invent, such as a quote, study, law or character, clearly as invented. Never pass it off as a real source.
- Across the 3 steps, range over different angles from the lecture so the workout tests the breadth of the topic.
- Where the lecture records a disagreement between sources, use it in at least one step, and have that step ask the student to explain or weigh the disagreement. Never build a step with one fixed right answer, such as a choice, an order, a switchboard or a sniper step, on a point the sources dispute.
${criteriaBrief(key)}
Topic: ${topic}
${S.lecture && !S.lecture.aiOnly ? "Lecture the student has been taught: the lecture above, cross-checked from the sources. The reference packet is the sources above." : "Reference packet: the lecture above, which is what the student has been taught."}

Steps to cover:
1. ${modeSteps(S.lecture, d)[0]}
2. ${modeSteps(S.lecture, d)[1]}
3. ${modeSteps(S.lecture, d)[2]}

Respond in strict JSON:
{"challenges":[{"sourceEvidence":"exact quote from the packet","_secretFlawOrMechanism":"2 sentences written before anything else. First, the exact flaw, broken link or hidden assumption this step plants. Second, the wrong answer a student who half-knows the topic would give, and why it tempts. Never restate the question here","_check":"one short line per numbered check above, saying how this step meets it, such as '1: Hagger 2016 multi-lab study; 2: asks for a confound'","stepTitle":"string","type":"the type for this step","scenarioOrFlawedText":"the concrete context or setup in 1 to 3 sentences","question":"a direct instruction for what to do","_worked_solution":"work the step out fully before writing its options or key: each move from the input to the answer","widget":{},"hint1":"which part to look at, without the answer","hint2":"the rule or mechanism to apply"}]}
${widgetBrief(types)}
Fill in each key in that order. Decide the secret flaw before writing the scenario, and work the solution before writing the widget, and never reveal it in the scenario, question or hints. If a step can't meet a check, change the step, not the check.`;
}
