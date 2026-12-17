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
 const marked=Object.values(u.responses||{}).filter(r=>r.feedback&&typeof r.pass==="boolean");
 const count=u.body?.tasks?.length||0;
 const passed=u.done?count:Math.max(0,(u.phase||0)-1)+(u.passed?1:0);
 return answered+"/"+n+" section checks attempted · "+(marked.length?marked.filter(r=>r.pass).length+"/"+marked.length+" correct on latest AI marks · ":"")+(u.done?"Graded practice passed":count?passed+"/"+count+" graded questions passed":"Graded practice not started");
}
function checkContext(c,u){
 return {discipline:c.discipline,part:c.lessons.indexOf(u)+1,total:c.lessons.length,topic:c.title};
}
function freePrompt(s,u,c){
 const [label,task]=assessmentMethod(c.discipline,u.mode,c.title+" "+u.name);
 return {format:label,question:"Use the reasoning from “"+s.title+"” in an example of your own. "+task,
  answer:s.text,criteria:["Explain the connection to the passage.","Justify the result and identify an assumption."],covers:[],fallback:true};
}
