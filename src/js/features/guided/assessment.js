// Pick an observable performance for this discipline. Free recall is always available.
const assessmentMethods={
 maths:["Derivation","Solve a new instance. Show the decisive step and check a boundary or counterexample."],
 physsci:["Prediction and calculation","Predict a change, derive the result with units and test a limiting case."],
 lifesci:["Mechanism","Predict the outcome of one hypothetical change. Explain the intermediate links and what stays fixed."],
 psychology:["Study critique","Identify the measure and a rival explanation. Propose a comparison that distinguishes them."],
 socsci:["Model application","Change one assumption in a concrete case. Explain the causal chain and what an observation cannot establish."],
 philosophy:["Argument analysis","Reconstruct the inference, challenge its key premise and defend a reply."],
 history:["Source analysis","Use dated evidence to weigh two causes. Distinguish testimony from inference and discuss provenance."],
 geography:["Spatial reasoning","Interpret a supplied pattern or dataset and explain how a change of scale could affect the conclusion."],
 literature:["Close reading","Use a precise phrase from a supplied passage to support a reading and test a competing interpretation."],
 artmedia:["Visual analysis","Connect a concrete formal choice to its effect and contrast it with an alternative composition."],
 religion:["Contextual interpretation","Interpret a source in its historical tradition. Compare insider and scholarly accounts without generalising."],
 wellbeing:["Evidence appraisal","Distinguish association from causation and explain the limits of applying a group finding to an individual."]
};
function assessmentMethod(key,mode,topic=""){
 if(key==="socsci"&&/supply|demand|market equilibrium|price shift/i.test(topic))return ["Market analysis","Use a fresh market shock. Identify the shifting curve and the movement along the other. Justify price and quantity predictions, state what is held fixed and what cannot be inferred. A sellout alone does not show higher sales. Specify normal goods when using income."];
 if(key==="philosophy"&&(mode==="formal"||/predicate logic|propositional logic/i.test(topic)))return ["Formal reasoning","Translate a new statement or justify a derivation. Check scope or construct a countermodel."];
 return assessmentMethods[key]||["Application",paths[mode]||"Apply the idea to a fresh case and justify each step."];
}
function assessmentBrief(key,mode,topic){
 const [title,action]=assessmentMethod(key,mode,topic);
 return title+". "+action+" Adapt this method to the specific skill taught. Supply every datum or text needed. Accept alternative defensible answers. "+(subjectGuide[key]||"");
}
function lessonProgress(u){
 const n=u.body?.sections?.length||0;
 const answered=Object.values(u.responses||{}).filter(r=>typeof r.pass==="boolean").length;
 const count=u.body?.tasks?.length||0;
 const passed=u.done?count:Math.max(0,(u.phase||0)-1)+(u.passed?1:0);
 return [answered&&`${answered} of ${n} checks done`,u.done?"practice passed":passed&&`${passed} of ${count} practice questions passed`].filter(Boolean).join(" · ");
}
function checkContext(c,u){
 return {discipline:c.discipline,part:c.lessons.indexOf(u)+1,total:c.lessons.length,topic:c.title};
}
// Said to the learner while the written questions are on their way, or when there are none.
const ownExamples={
 maths:"Make up a small case of your own and work it through. Then push one number to an extreme and check that the answer still makes sense.",
 physsci:"Pick something you could measure. Say what would change, roughly how much and in what units.",
 lifesci:"Pick a living thing you know and change one thing about its world. What happens next, step by step, and what stays the same?",
 psychology:"Think of a claim you've heard about people. What else could explain it, and what would you compare to find out?",
 socsci:"Think of a real case near you and change one thing in it. What follows, and why? What couldn't you tell just by watching?",
 philosophy:"Think of an argument you've heard that turns on this. What does it take for granted, and is that right?",
 history:"Think of another turning point you know about. What had been building, what set it off, and how do we know?",
 geography:"Think of a place you know well. What would this explain about it, and would it still hold if you zoomed out?",
 literature:"Think of a line you remember. Which word does the work, and how else could someone read it?",
 artmedia:"Think of a picture, film or building you know. Which choice makes it work, and what would be lost without it?",
 religion:"Think of a practice or a text you know of. How would someone inside the tradition read it, and how might a historian?",
 wellbeing:"Think of some advice you've been given. What evidence would it need, and would it fit you?"
};
function freePrompt(s,u,c){
 const [label]=assessmentMethod(c.discipline,u.mode,c.title+" "+u.name);
 const task=label==="Formal reasoning"?"Take a rule or a promise from everyday life and put it in symbols. What would break it, and what does it stay silent about?":label==="Market analysis"?"Think of something whose price moved lately. Which side changed, buyers or sellers, and how could you tell?":ownExamples[c.discipline]||"Think of something real this applies to. What does it tell you there, and where would it stop working?";
 return {format:label,question:"Try “"+s.title+"” on something of your own. "+task,
  answer:s.text,criteria:["Explain the connection to the passage.","Justify the result and identify an assumption."],covers:[],fallback:true};
}
