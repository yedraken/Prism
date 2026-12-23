const tempoNames=["","Focused","Standard","Accelerated"];
const demandNames={apply:"Application",analyse:"Analysis",synthesise:"Synthesis"};
const demandRules={
 apply:"Apply the taught method independently to a changed case. The learner must choose and execute a relevant step.",
 analyse:"Require a justified inference, prediction or diagnosis of an error. Give credible alternatives or a changed constraint, so matching a word or reading off a value cannot earn credit.",
 synthesise:"Set an unfamiliar problem combining the concepts. Require a defended decision or derivation under a changed assumption and credit alternative sound reasoning."
};
function tempoDefaults(){
 const d=S.ai.guidedStudy||{};
 return {depth:Object.hasOwn(depthGuide,d.depth)?d.depth:"standard",visual:["off","often"].includes(d.visual)?d.visual:"auto",adaptive:d.adaptive!==false,breadth:[1,2,3].includes(d.breadth)?d.breadth:2,questions:[1,2,3].includes(d.questions)?d.questions:2,demand:Object.hasOwn(demandNames,d.demand)?d.demand:"analyse"};
}
function tempoSummary(p){
 return `${tempoNames[p.breadth]} · ${p.depth||"standard"} depth${p.adaptive?" · adaptive":""} · ${p.questions} question${p.questions===1?"":"s"} · ${demandNames[p.demand]}`;
}
function renderTempoSettings(){
 const p=tempoDefaults();
 $("studyLevel").value=S.ai.level;
 $("studyBreadth").value=p.breadth;
 $("studyChecks").value=p.questions;
 $("studyDemand").value=p.demand;
 $("studyDepth").value=p.depth;$("studyVisual").value=p.visual;$("studyAdaptive").checked=p.adaptive;
 updateTempoNote();
}
function updateTempoNote(){
 const p=tempoDefaults();
 $("tempoNote").textContent=[
  "","Explore a narrower question with more support.","Connect related ideas and show how they interact.","Cover more ground and compress familiar background."][p.breadth]+" "+depthGuide[p.depth]+" "+demandRules[p.demand]+` Each lesson requires ${p.questions} successful answer${p.questions===1?"":"s"}. Each attempt uses one AI call.`;
 document.querySelectorAll("[data-tempo-summary]").forEach(x=>x.textContent=tempoSummary(p));
}
actions["study-settings"]=()=>{openSettings("study");stabShow("study");};
function tempoLink(){
 return `<button class="menu-row" data-act="study-settings"><span>Pace, depth and practice<small class="muted" data-tempo-summary>${esc(tempoSummary(tempoDefaults()))}</small></span></button>`;
}
function paceBrief(level,p){
 const prior={
  beginner:"Assume no specialist knowledge. Build from an intelligible case, define new terms in context and retain the real disciplinary problem.",
  intermediate:"Assume an educated adult who knows everyday vocabulary, basic numeracy and how to read data. Teach at undergraduate depth. Introduce technical terms economically in context. Start with a disciplinary puzzle requiring explanation, not a vocabulary drill.",
  advanced:"Assume fluency in the field’s core vocabulary and standard methods. Open with a demanding problem, competing models, an exception or a contested inference. Make assumptions and limitations explicit."
 };
 return `${prior[level]||prior.intermediate} ${tempoNames[p.breadth]} pace. ${breadthGuide[p.breadth]} ${depthGuide[p.depth]||depthGuide.standard}`;
}
const breadthGuide=["","Give difficult ideas more space and limit new material.","Connect related ideas into a coherent progression.","Cover more ground, compress familiar material and integrate related ideas."];
function planFits(r,single){return validCoursePlan(r,single)&&r.lessons.every(x=>Array.isArray(x.concepts)&&x.concepts.length&&x.concepts.every(hasText));}
function testBrief(p,concepts){
 return `Write exactly ${p.questions} fresh practice question(s). ${p.questions===1?"Use one independent problem.":p.questions===2?"Start with a method cue on a fresh case. Finish with an independent problem.":"Start with guided application, then diagnose a misconception, then give an independent problem combining the ideas."} ${demandRules[p.demand]} Each question must require subject knowledge. Change reasoning demands as well as names and numbers. Never reveal the deciding evidence in a starter. Number the concepts from 1 in this order: ${JSON.stringify(concepts)}. In each task include covers, a list of integer concept numbers genuinely needed to answer it. Across the tasks assess every concept. When only one question is requested it must integrate the full set. State the expected reasoning explicitly in the question when the key requires it. Accept defensible alternatives.`;
}
function lessonIssues(b,u,p,concepts){
 const flags=draftIssues(b,u.mode);
 if(!focusedLesson(b))return flags;
 if(b.tasks.length!==p.questions)flags.push(`Exactly ${p.questions} tasks required.`);
 const covered=new Set();
 for(const t of b.tasks){
   if(!Array.isArray(t.covers)||!t.covers.length||t.covers.some(n=>!Number.isInteger(n)||n<1||n>concepts.length))flags.push("Each question needs a nonempty covers list of valid 1-based concept numbers.");
   else t.covers.forEach(n=>covered.add(n));
 }
 if(covered.size!==concepts.length)flags.push("Some concepts have no assessment. Change the problems to exercise every concept and update covers.");
 return [...new Set(flags)];
}
function practiceCount(c,u){return u.body.tasks.length||c.pace?.questions||2;}
function coveragePanel(c,u){
 if(!u.concepts?.length)return "";
 const tasks=u.body?.tasks||[];
 return `<details class="item"><summary>Skills in this lesson</summary><div class="stack">${(u.skills?.map(s=>s.name)||u.concepts).map((name,i)=>{
   const mapped=tasks.map((t,j)=>!t.origin&&t.covers?.includes(i+1)?j+1:0).filter(Boolean);
   const passed=mapped.filter(n=>u.done||u.phase>n||u.phase===n&&u.passed).length;
   return `<div class="spread"><span>${esc(name)} ${u.skills?.[i]?skillLabel(u.skills[i]):""}</span><span class="small muted">${mapped.length?`Q${mapped.join(", Q")} · ${passed}/${mapped.length} passed`:u.body?.reviewed?"Taught":"Planned"}</span></div>`;
 }).join("")}</div></details>`;
}
const academicExamples={
 formal:["Conditional probability → base rates and likelihoods → posterior odds → sensitivity to assumptions","A test can identify most defective parts and still be wrong about most parts it flags. The apparent contradiction comes from conditioning on two different groups. Sensitivity counts defects that trigger the alarm. A technician looking at an alarm needs the fraction of alarms attributable to defects. Rare defects can contribute fewer alarms than a low false-positive rate applied to a much larger pool of sound parts.","Hold the test characteristics fixed and explain why a second factory with a lower defect rate gets less informative positive results."],
 mechanism:["Equilibrium → shocks and adjustment → competing mechanisms → policy counterfactuals","A high price alone cannot tell us whether a crop failed or demand surged. Both shocks can push the clearing price up. Under ordinary slopes, however, a supply contraction reduces the quantity traded while a demand increase expands it. The second observation lets us distinguish the mechanisms, provided only one curve shifted.","Given rising prices and flat sales, construct two simultaneous shifts consistent with both observations."],
 history:["Institutions and constraints → triggers → contested accounts → evaluate a causal explanation","A government can carry debt for decades. An account of a sudden political crisis must therefore explain what changed about its ability to borrow, tax or secure consent. A treasury ledger could establish a shortfall. To connect that shortfall to a constitutional conflict we would also need evidence about who could authorise new revenue.","Separate the evidence for fiscal pressure from the evidence for political mobilisation in two dated records."],
 interpretation:["Formal detail → pattern → rival interpretation → close analysis of a new work","In an invented shot, a doorframe cuts across the speaker while the listener occupies the open half of the image. The composition invites us to read the speaker as constrained. That interpretation depends on the sequence. If the camera repeats the same obstruction whenever either character speaks, the stronger reading may concern the conversation itself.","Decide which of two readings a reverse shot weakens and identify the visual evidence."],
 argument:["Reconstruct the inference → identify the contested premise → steelman an objection → revise the conclusion","A promise creates an expectation, but that observation alone cannot explain why breaking the promise is wrong. A forecast creates expectations too. What distinguishes promising may be the authority it gives another person to release the speaker from an obligation. That proposal makes a prediction about what should happen when consent is withdrawn.","Develop a counterexample to an expectation-based theory and explain which premise it challenges."],
 application:["Operationalisation → measurement error → rival explanations → design a discriminating test","Two recall trials can earn the same score for different reasons. A participant who swaps two neighbouring words preserves item identity while losing order. Another who substitutes two new words loses item information. A scoring rule that counts only exact positions collapses these errors into one number, so the score alone cannot identify which process changed.","Propose an additional measure that distinguishes failures of item memory from failures of serial order."]
};
function academicPaths(){return Object.entries(academicExamples).map(([k,r])=>k+" · "+r[0]).join("\n");}
function academicSample(mode){
 const [,example,task]=academicExamples[mode]||academicExamples.application;
 return `Style example only. Use the depth and clarity, never its content or phrasing. ${example}\nIllustrative transfer question: ${task}`;
}
