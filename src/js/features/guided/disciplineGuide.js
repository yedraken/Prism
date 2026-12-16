const subjectGuide={
 philosophy:"Distinguish a formal task from evaluating an argument. For formal logic, build from a concrete case through notation and scope to independent translation or derivation. Explicitly teach notation before testing it. For arguments, reconstruct the inference charitably, give an objection that actually threatens it, and credit a justified alternative verdict.",
 history:"Establish chronology with a dated event or record. Distinguish an enabling condition from a trigger. Separate a source's testimony from inference and account for perspective. Never fabricate quotations. If using a constructed source label it invented.",
 lifesci:"Explain the function of a biological system at the relevant scale. Follow a change through intermediate causes and predict the direction of an observable effect. State what is assumed constant and where the explanation stops.",
 physsci:"Begin with a physical prediction. State the model and its limits, explain what each quantity measures and track units. Check the result against a limiting case or an everyday observation.",
 maths:"Build the mathematical object from a small intelligible case. Name the domain and assumptions, derive the rule before using it and show why each transformation is valid. Check a boundary or counterexample. Accept equivalent expressions and valid alternative proofs.",
 psychology:"Separate the psychological construct from its measurement. Give a study design or clearly hypothetical observation, distinguish prediction from result and test a rival explanation. Match causal language to the design.",
 wellbeing:"Separate a population-level association from an individual prediction. Use a hypothetical example to explain evidence quality, uncertainty and a plausible confounder. Avoid personal diagnoses or treatment recommendations.",
 socsci:"Name the actors, constraints and assumptions of the model. Trace incentives or institutions through to a prediction and vary one assumption. Separate evidence about the world from an illustrative model.",
 geography:"Locate the phenomenon, choose a spatial scale and explain the process behind a pattern. Supply the map description or small dataset needed to reason. Test how a different location or scale affects the inference.",
 literature:"Supply a short passage to examine, clearly labelled if invented. Move from a particular word, sound or structural choice to its effect. Test another plausible reading against the same detail. Reward supported readings rather than agreement with a preferred thesis.",
 artmedia:"Provide a concrete description of an image, scene or sequence. Trace an observable choice such as framing, light or rhythm to a possible effect. Compare a changed composition and credit different readings tied to evidence.",
 religion:"Name the tradition and historical setting. Distinguish an insider account, a text and a scholarly interpretation. Acknowledge variation within traditions. Avoid unsupported claims about what every adherent believes."
};
const trialSubjects=[
 ["philosophy","Predicate logic","formal","Check whether the course advances from meaning to symbolic notation, scope and independent translation."],
 ["history","Why the French Revolution began","history","Can the learner distinguish a long-term pressure from a trigger using dated evidence?"],
 ["lifesci","How the heart responds to exercise","mechanism","Does each link explain the next, and can a learner predict the effect of changing one link?"],
 ["literature","Unreliable narrators","interpretation","Can a second reading earn credit when supported by a specific phrase?"],
 ["maths","Conditional probability","formal application","Is the denominator justified, and does a new case test the same decision?"],
 ["philosophy","Kant’s categorical imperative","argument interpretation","Does an objection challenge a specific premise, with room for a reasoned reply?"],
 ["physsci","Conservation of energy","formal mechanism application","Are the system boundary and units clear, and does the prediction fit the assumptions?"],
 ["psychology","Working memory experiments","application mechanism","Are the construct, measurement and rival explanations distinct?"],
 ["socsci","Supply and demand","mechanism application formal","Is the prediction tied to stated assumptions about what else stays fixed?"],
 ["geography","Urban heat islands","mechanism application","Can the learner relate a local pattern to a physical process and spatial scale?"],
 ["artmedia","Framing in film","interpretation application","Can the learner explain an effect from a visible compositional choice?"],
 ["religion","Pilgrimage in medieval Christianity","history interpretation","Are the time, tradition and limits of the account clear?"],
 ["wellbeing","How to interpret sleep and wellbeing studies","application mechanism","Does the explanation separate an association from an individual causal claim?"]
];
function teachingBrief(key,mode){
 const format={
  formal:"Show the decisive operation. Say what a new symbol means once. Use a compact table or a single line of data for repeated cases.",
  mechanism:"Reveal the intermediate link that makes the prediction possible. Vary one input and trace the result.",
  history:"Give dated evidence. Show what that evidence permits and what it leaves unresolved.",
  interpretation:"Show the detail first. Contrast two plausible readings and explain which detail shifts the balance.",
  argument:"Make the premise doing the work explicit. Show how an objection changes the force of the conclusion.",
  application:"Explain how to recognise when to use this method, then demonstrate it under a new set of conditions."
 };
 return [subjectGuide[key],format[mode]].filter(Boolean).join(" ");
}
function repetitionFlags(b){
 const text=b.sections.map(x=>x.text).join("\n");
 const full=[text,b.example,b.contrast].join("\n");
 const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+|[∀∃¬∧∨→↔≠=<>+−×÷]/gu)||[];
 const base=tokens(text).join(" "),ex=tokens(b.example);
 const flags=[];
 if((full.match(/\bin words\s*:/ig)||[]).length>=3)flags.push("Explain new notation once. Remove repeated 'In words' labels.");
 if(ex.some((_,i)=>i+14<=ex.length&&(" "+base+" ").includes(" "+ex.slice(i,i+14).join(" ")+" ")))flags.push("The worked example repeats a long passage from the teaching. Use new inputs and show a different decision.");
 const task=b.tasks[0];
 const start=task.question.match(/(?:start|finish this|given start)\s*:\s*(.+)/i)?.[1];
 if(start){
  const key=" "+tokens(task.answer).join(" ")+" ",hint=tokens(start);
  if(hint.some((_,i)=>i+4<=hint.length&&key.includes(" "+hint.slice(i,i+4).join(" ")+" ")))flags.push("The starter supplies part of the keyed conclusion. Give a method cue and leave the decisive evidence to the student.");
 }
 return flags;
}
