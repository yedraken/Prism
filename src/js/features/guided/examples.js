// Few-shot teaching references. No reference is returned as a generated course.
const teachingExamples={
 formal:{
   course:"Working with remainders",
   path:["Share objects into equal groups","Read the leftover count as a remainder","Find numbers that leave the same remainder","Predict a clock position after several turns","Explain why adding a full turn changes nothing"],
   opening:"Seven runners take turns carrying a flag. Who gets turn eight if they keep the same order?",
   teaching:"Line up the seven names. Cross off the first seven turns. You are back at the start of the list, with just one turn left. The first runner carries the flag again. This is why the leftover count matters. It tells you how far into the next round to go.",
   worked:"For turn 17, two complete rounds use 14 turns. The three remaining turns go to runners 1, 2 and 3. Write 17 = 2 × 7 + 3. Read it as two rounds of seven and three extra turns.",
   contrast:"At turn 14 there are no extra turns. The flag is still with runner 7 at the end of that turn. Runner 1 takes turn 15.",
   guided:"Five runners have completed two rounds. Who carries the flag on turn 12? Two further turns take us to runner 2.",
   transfer:"An indicator cycles amber, blue, white, starting with amber at flash 1. What colour is flash 15? White, because five entire cycles end on white.",
   exam:"A rotating shift has six people. A colleague says that shifts 18 and 25 end with the same person. Test the claim. Credit counting the gap of seven and explaining the one-position change."
 },
 mechanism:{
   course:"How queues grow",
   path:["Count arrivals and departures over one minute","Predict the next queue length","Trace the effect of a temporary slowdown","Explain why restoring normal service may leave a backlog","Design a recovery period"],
   opening:"The ticket desk has reopened. Why is the queue still just as long ten minutes later?",
   teaching:"Watch the back and the front separately. Four people join at the back each minute. Four buy tickets and leave at the front. The faces change, but each departure frees exactly the place a new arrival fills. The people already waiting form a backlog.",
   worked:"Start with twelve people waiting. Six arrive during the next minute and four leave. There are now fourteen. Keep four departures but return to four arrivals. The extra two people stay in the queue count.",
   contrast:"If five leave each minute while four arrive, the queue shrinks by one per minute. It takes two minutes to remove the extra two.",
   guided:"Ten are waiting and two join. How many must leave to bring the count to nine? Three, because the desk must serve both new arrivals and one more.",
   transfer:"A printer receives as many pages per minute as it prints. Will an existing stack of jobs clear? The unfinished page count stays constant.",
   exam:"Compare two schedules that process the same total volume but have different peak waits. Award credit for tracing the counts minute by minute and linking the peak to the order of events."
 },
 argument:{
   course:"Evaluating arguments by analogy",
   path:["Separate the conclusion from its supporting comparison","Identify the feature doing the argumentative work","Test a disanalogy","Narrow a claim to survive the objection","Evaluate a new analogy"],
   opening:"A library lends books free of charge. Should it lend power tools on the same terms?",
   teaching:"The tempting answer is that both items can be shared. But sharing alone cannot tell us who should pay. Try filling the gap in the argument. If one community purchase lets many residents use an item they could rarely afford, free loans may broaden access. Now we know which similarity matters.",
   worked:"Imagine two drills, one stored by the library and one on a shop shelf. Only the library drill can reach residents unable to pay a hire fee. That supports the access argument. It still leaves the cost of maintenance open.",
   contrast:"Suppose every drill needs an expensive inspection after use. Shared ownership still improves access. The inspection raises a separate question about funding each loan.",
   guided:"Which feature supports free lending, the colour of the drill or the cost barrier? Only the barrier connects the example to access.",
   transfer:"A city compares free bus travel with free parks. Give one relevant difference. A bus has a fixed number of seats per trip, so an answer can challenge the comparison through crowding.",
   exam:"Assess an invented analogy between museums and streaming services. Credit a relevant similarity, a serious objection and a conclusion calibrated to the evidence. Accept either verdict."
 },
 history:{
   course:"Explaining a turning point from records",
   path:["Order dated records","Separate an earlier pressure from an immediate trigger","Test a causal link against a second record","Compare accounts written for different audiences","Defend a qualified explanation"],
   opening:"An invented town diary blames a bridge closure on a flood. Why did the council order repairs before the rain began?",
   teaching:"Lay out the dates before deciding which witness to trust. The diary might correctly explain the day the bridge closed while saying little about why the structure was fragile. Those are two different questions.",
   worked:"In this invented archive, a May survey records cracked supports. A June order funds repairs. A July flood is followed by a closure the same day. The survey supports an earlier weakness. The timing makes the flood a plausible trigger, although timing alone cannot prove it.",
   contrast:"Move the closure to the day before the flood. The earlier weakness is still documented. The flood can no longer explain the initial closure.",
   guided:"Which record establishes that the weakness predates the flood? The May survey directly describes the damage.",
   transfer:"A minister credits an August speech with starting a strike. A July strike notice announces an August start. What claim does the notice weaken? That the speech initiated the decision.",
   exam:"Give a short invented timeline and two conflicting accounts. Credit sequence, evidence for a mechanism and an explicit limit on what the documents establish."
 },
 interpretation:{
   course:"Reading a narrator closely",
   path:["Identify what a narrator explicitly says","Notice a detail that complicates the claim","Construct a reading from the tension","Compare a rival explanation","Defend a reading of a fresh passage"],
   opening:"“I never waited for his letters. By noon I had checked the box three times.” Which detail makes you hesitate?",
   teaching:"The first sentence gives us the narrator’s judgement. The next lets us watch the narrator act. Count the visits. A single trip might be routine. Three before noon make the first sentence sound defensive. The gap between the claim and the behaviour is evidence we can point to.",
   worked:"Take the word “never” seriously. It allows no exceptions. The phrase “three times” puts pressure on that certainty. A reader can suspect longing without claiming to know exactly what the narrator feels.",
   contrast:"Replace “three times” with “once on my way out”. The suggestion of anxiety weakens because the visit now fits an ordinary errand.",
   guided:"Which word makes the denial absolute? “Never” rules out even one exception.",
   transfer:"“I had forgotten the tune. My fingers found every note.” What detail complicates the claim? The accurate playing suggests a form of memory remains.",
   exam:"Provide a new two-sentence passage. Credit a defensible interpretation tied to specific words and an account of how a competing reading handles the same words."
 },
 application:{
   course:"Choosing a useful average",
   path:["Locate the middle observation in an ordered list","Find the middle of an even-sized sample","Predict what one extreme value changes","Choose a summary for a stated purpose","Explain a misleading comparison"],
   opening:"Four deliveries take under ten minutes. A fifth takes an hour. What wait should a typical customer expect?",
   teaching:"Imagine the five receipts laid out from quickest to slowest. Move one receipt away from each end. Do it again. The receipt left in the middle has as many neighbours on its left as on its right. Its time is the median.",
   worked:"The times are 8, 5, 60, 9 and 7 minutes. Ordering them gives 5, 7, 8, 9, 60. The outer pair goes first, then 7 and 9. The middle time is eight minutes.",
   contrast:"Change 60 to 120. The slowest receipt is still the slowest, so the middle receipt stays put. A total staffing estimate would need to account for that extra hour.",
   guided:"After removing 1 and 40 from 1, 3, 6, 8, 40, which number is central? Six has one remaining neighbour on either side.",
   transfer:"Find the median price among 12, 4, 19, 7, 9. Ordering the prices puts 9 in the middle.",
   exam:"A manager wants to show typical service time and total labour. Supply five times with an outlier. Credit selecting and calculating a suitable measure for each decision."
 }
};
function exampleBrief(mode,stage){
 const ref=teachingExamples[mode]||teachingExamples.application;
 const fields=stage==="exam"?["transfer","exam"]:stage==="research"?["opening","worked","contrast"]:["opening","teaching","worked","contrast","guided","transfer"];
 return `Teaching reference only. The target academic level and coverage override the simplicity of the sample. Borrow its reasoning, pacing and standard of explanation. Use new examples specific to the requested topic. Never copy its facts, phrasing, tasks or answer into the response. ${JSON.stringify(Object.fromEntries(fields.map(k=>[k,ref[k]])))}`;
}
function planExamples(){
 return Object.entries(teachingExamples).map(([mode,r])=>`${mode} · ${r.course} — ${r.path.join(" → ")}`).join("\n");
}
/* Small slips in a plan's form are put right here, instead of asking for the whole plan again. */
function tidyPlan(r){
 const cut=(t,n)=>t.length<=n?t:t.slice(0,n).replace(/\s+\S*$/,"");
 (Array.isArray(r?.lessons)?r.lessons:[]).forEach(x=>{
  if(!x||typeof x!=="object")return;
  if(hasText(x.name))x.name=cut(x.name.trim(),160);if(hasText(x.goal))x.goal=cut(x.goal.trim(),280);
  if(!Object.hasOwn(paths,x.mode))x.mode=Object.keys(paths).find(k=>String(x.mode||"").toLowerCase().includes(k))||"application";
  x.concepts=(Array.isArray(x.concepts)?x.concepts:hasText(x.concepts)?x.concepts.split(","):[]).filter(hasText).map(t=>t.trim());
  if(!x.concepts.length)x.concepts=(Array.isArray(x.skills)?x.skills:[]).map(s=>s?.name).filter(hasText);
 });
 return r;
}
function validCoursePlan(r,single){
 const a=r?.lessons;
 if(!Array.isArray(a)||(single?a.length!==1:a.length<3||a.length>10))return false;
 return a.every(x=>focusedGoal(x))&&["name","goal"].every(k=>new Set(a.map(x=>norm(x[k]))).size===a.length);
}
