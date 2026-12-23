const courseButton=(act,label,primary=false,i="")=>`<button class="btn${primary?" primary":""}" data-act="guided" data-step="${act}" data-index="${esc(String(i))}">${esc(label)}</button>`;
const jumpTab=(tab,label)=>`<button class="link" data-act="tab" data-tab="${tab}">${label}</button>`;
const studyTools=()=>`<div class="row">${jumpTab("practice","Practice")}${jumpTab("exam","Exams")}${jumpTab("calibration","Progress")}</div>`;
let courseScreen="resume",courseWorking="",topicDraft="",subjectDraft="";
function guidedHome(){
 const c=courses()[0],u=c?.lessons[c.at],due=queue().filter(x=>!x.flagged&&(x.dueAt||0)<=Date.now()).length;
 const waiting=S.exam&&!S.exam.result?`<div class="item">${jumpTab("exam","Continue your unfinished paper")}</div>`:"",focusing=load(focusKey,null);
 if(dailyRunning()){$("todayView").innerHTML=dailyPanel()+`<div id="moreToday" class="stack" hidden></div>`;return;}
 const paused=daily()?.closed&&!daily().finished?`<div class="item spread"><strong>You stopped part way through today's five minutes.</strong><button class="btn primary" data-act="daily" data-op="resume">Carry on</button></div>`:"";
 const session=paused||dailyPanel(),main=!/data-op="(?:start|resume)"/.test(session);
 const course=`<div class="learning stack"><span class="eyebrow">${c?esc(c.title):"Longer study"}</span>
 <h2>${u?esc(u.name):c?"Ready for assessment":"Study a whole subject"}</h2>
 <p>${u?esc(u.use||u.goal):c?"Apply your skills to fresh problems.":"Choose a topic and Prism will build a course around it."}</p>
 ${c?courseMeter(c):""}<div class="row">${courseButton(c?"resume":"new",c?"Continue":"Choose a topic",main)}${c?courseButton("new","New course"):""}</div></div>`;
 $("todayView").innerHTML=`<div class="spread"><h2>Today</h2><div class="row"><button class="btn" data-act="study-stats">Stats</button>${jumpTab("guided","New topic")}</div></div>
 ${waiting}${focusing?focusView():""}${session}
 ${c?course+askCard(main):askCard(main)+course}
 ${due?`<div class="item spread"><strong>${due} due for review</strong>${jumpTab("queue","Review now")}</div>`:""}
 <details><summary>More study tools</summary><div class="stack">${focusing?"":focusView()}${recommendedStudy(c)}${longTermPlan()}${trialHtml()}${comparisonPanel()}${studyTools()}<div id="moreToday" class="stack"></div></div></details>`;
}
function courseMeter(c){
 const n=c.lessons.filter(x=>x.done).length;
 return `<div class="meter"><progress max="${c.lessons.length}" value="${n}" aria-label="Course progress"></progress><span class="small muted">${n} of ${c.lessons.length} lessons done</span></div>`;
}
function courseLibrary(){
 return `<div class="row wide">${libraryButton()}<button class="btn" data-act="open-insights">Key insights</button></div>`+courses().map(c=>`<div class="item spread"><div><strong>${esc(c.title)}</strong>${courseMeter(c)}</div><div class="row">${courseButton("open","Open",false,c.id)}${removeControl(c)}</div></div>`).join("")+(savedCourses().some(retiredSample)?`<button class="link" data-act="remove-guided" data-cleanup="samples">Clear old sample progress</button>`:"");
}
/* Small head starts while you are still choosing: a connection to your AI provider, and the free searches on the topic once you leave its box. */
let warmed="";
function warmUp(topic){
 const host=(()=>{try{const c=provCfg(S.ai.active);return c.def.kind==="gemini"?"https://generativelanguage.googleapis.com":c.def.kind==="anthropic"?"https://api.anthropic.com":new URL(c.base).origin;}catch{return "";}})();
 if(host&&host!==warmed&&navigator.onLine!==false&&/^https:/.test(host)){warmed=host;const l=document.createElement("link");l.rel="preconnect";l.href=host;l.crossOrigin="anonymous";document.head.append(l);}
 if(topic&&topic.trim().length>2){const d=$("courseSubject")?.value;if(d)topicReadings({discipline:d,title:topic.trim(),level:courseLevel(d)});}
}
$("guidedView").addEventListener("change",e=>{if(e.target.id==="courseTopic")warmUp(e.target.value);});
$("guidedView").addEventListener("focusin",e=>{if(e.target.id==="courseTopic")warmUp("");});
function courseSetup(){
 return `<div class="stack learning"><h2>What would you like to learn?</h2>
 <label class="field">Topic<input id="courseTopic" type="text" value="${esc(topicDraft)}" maxlength="140" autocomplete="off" enterkeyhint="done" placeholder="e.g. How Bayes’ theorem works"></label>
 <label class="field">Subject<select id="courseSubject">${Object.entries(DISCIPLINES).map(([k,d])=>`<option value="${k}" ${k===(subjectDraft||S.discipline)?"selected":""}>${esc(d.name)}</option>`).join("")}</select><small id="autoSubject" class="muted">Suggested as you type</small></label>
 <label class="check"><input id="checkFirst" type="checkbox"${load("prism_learning_options",{}).checkFirst?" checked":""}><span>Ask me three quick questions first, so the first lesson starts at my level.</span></label>
 <div class="row wide">${courseButton("plan","Plan a course",true)}${courseButton("single","One lesson")}</div>
 <div class="menu">${tempoLink()}${studySetup()}${authorPanel(null)}</div></div>
 ${courseLibrary()}`;
}
function courseOutline(c){
 return `<details class="item" ${c.lessons[c.at]&&!c.lessons[c.at].body?"open":""}><summary>All ${c.lessons.length} lessons</summary><div class="stack">${esc(c.capability||"")}${c.lessons.map((x,i)=>`<div class="item"><b>${x.done?"✓ ":i+1+". "}${esc(x.name)}</b><p class="small muted">${esc(x.goal)}</p>${x.use?`<p class="small">${esc(x.use)}</p>`:""}${usedOn(x).length?`<p class="small">Used on: ${usedOn(x).map(y=>esc(y.where)).join(" · ")}</p>`:""}${x.concepts?`<p class="small">${x.concepts.map(esc).join(" · ")}</p>`:""}${x.requires?.length?`<p>Builds on ${prerequisites(c,x).map(s=>esc(s.name)).join(", ")||"removed lessons"}</p>`:""}${skillList(x)}${x.body?`<p class="small">${lessonProgress(x)}</p>`:""}${x.body&&i!==c.at?courseButton("revisit","Revisit",false,i):""} ${removeControl(c,i)}</div>`).join("")}</div></details>`;
}
/* Everything that isn't the lesson itself, in one list under it, so reading starts at the top of the page. */
function lessonTools(c,u){
 const b=u.body;
 return `<h3 class="menu-title">Do more with this lesson</h3><div class="menu">${b.blocked?"":`<button class="menu-row" data-act="draw-memory"><span>Draw it from memory<small class="muted">Then check your drawing against the lesson</small></span></button>`}${lecturerTools(c,u)}${deckPanel(c,u)}${prepareControls(c,u)}</div>
 <div class="row">${b.blocked?"":batchButton(b)}${!b.blocked&&b.sections.some(s=>!s.check?.criteria||s.check.local)?courseButton("quiz","Add written tasks · 1 call"):""}<button class="link" data-act="open-saved-card">Spaced repetition</button><button class="link" data-act="open-insights">Key insights</button></div>`;
}
function courseLesson(c,u){
 const b=u.body;
 if(!b)return prepActive(c,u)?aheadPanel():courseSpeed(c)+adaptationPanel(c,u)+entryPanel(c,u);
 const phase=u.phase||0,t=b.tasks[phase-1],count=practiceCount(c,u);
 const modern=b.edition===35,explanation=modern?(phase?readingPage(c,u.repair?{...u,body:{...b,diagram:null}}:u):readerModes(c,u)):renderTeaching(c,u);
 if(modern&&!phase)return aheadOffer(c,u)+prerequisiteCheck(c,u)+explanation+(b.blocked?"":seePanel(lessonSee(c,u),b.see))+usePanel(c,u)+(b.blocked?courseButton("rewrite","Optional · regenerate lecture (3+ calls)"):courseButton("try","Practise · "+count+(count===1?" question":" questions"),!!usedOn(u).length))+(u.done?courseButton("back","Return to current step"):"")+lessonTools(c,u);
 if(!phase)return explanation+courseButton("try",`Practise · ${count} question${count===1?"":"s"}`,true)+(u.done?courseButton("back","Return to current step"):"");
 return `<details><summary>Revisit explanation</summary><div class="stack">${explanation}</div></details>
 <div class="item stack"><span class="eyebrow">Lecture ${c.at+1} of ${c.lessons.length} · ${phase} of ${count} · ${t.origin?"Earlier lecture · "+esc(t.from):phase===count?"Independent application":phase===1?"Guided practice":"Error analysis"}</span>${questionHtml(t.question)}${t.level?`<small>${esc(skillLevels[t.level]||"")}</small>`:""}
 ${repairPanel(u)}${u.passed?"":`<label class="field">Your answer<textarea id="courseAnswer" rows="3" maxlength="6000">${esc(answerShown(u.draft||""))}</textarea></label>${answerDraw("courseAnswer")}${courseButton("check","Check answer",true)}`}
 ${u.feedback?`<div role="status"><strong>${u.passed?"Correct":"Try again"}</strong><p>${esc(u.feedback)}</p>${pointBreakdown(u.mark)}</div>`:""}
 ${u.passed?courseButton("next",phase<count?"Next question":c.at+1<c.lessons.length?"Finish lecture "+(c.at+1)+" · continue":"Finish lesson",true):u.misses>=2?`<details><summary>See the reasoning</summary><p>${esc(t.answer)} · ${esc(t.reason)}</p></details>`:""}</div>`;
}
function guidedRender(){
 const box=$("guidedView"),c=courses()[0],u=c?.lessons[c.at];
 if(making){box.innerHTML=makePanel();return;}
 if(courseWorking){box.innerHTML=`<p role="status">${esc(courseWorking)}</p>`;return;}
 box.innerHTML=(courseScreen==="new"||!c?courseSetup():`<div class="spread course-head"><span class="eyebrow">${esc(c.title)}</span><button class="link" data-act="guided" data-step="new" data-index="">New topic</button></div>${courseMeter(c)}
 <article class="stack learning">${u?.body?.edition===35&&!u.phase?"":`<h2>${u?esc(u.name):"Course assessment"}</h2>${u?`<p class="muted">${esc(u.goal)}</p>`:""}`}${u?courseLesson(c,u):courseButton("paper","Set a 30-minute exam",true)}</article>${u?.body?`<div id="guidedExtras">${furtherStudy(c,u)}</div>`:""}<h3 class="menu-title">This course</h3><div class="menu">${courseOutline(c)}${curriculumMap(c)}${u?coveragePanel(c,u):""}${authorPanel(c)}
 <details class="item"><summary>Change how it teaches</summary><div class="stack">${c.pace?`<p class="small muted">Now: ${esc(c.level)} · ${esc(tempoSummary(c.pace))}</p>`:""}<div class="menu">${tempoLink()}</div><div class="row">${courseButton("replan","Generate a new course on this topic")}</div><p class="small muted">This course and your progress stay in Library.</p></div></details></div>${u?.body?`<div class="row">${removeControl(c,c.at)}</div>`:""}`)+studyTools();
 resumeStream(c,u);if(c&&courseScreen!=="new")aheadStart(c,u);
 if(u?.body?.edition===35&&!u.body.blocked&&!u.phase&&S.tab==="guided"&&courseScreen!=="new")seeStart(lessonSee(c,u));
}
function reviewMiss(c,u,t,skills=mappedSkills(u,t)){
 addCards([{courseId:c.id,skillIds:skills.map(s=>s.id),assignedAt:Date.now(),flash:acceptFlash(t.flash),kind:"card",topic:c.title,lectureTitle:u.name,disciplineName:DISCIPLINES[c.discipline].name,scenario:`${c.title} · ${t.question}`,expertKey:t.answer||t.reason}]);
}
async function guidedAction(el){
 if(courseWorking)return;
 const {step,index}=el.dataset;let list=courses();
 let c=list[0],u=c?.lessons[c.at];
 if(step==="try"&&prepActive(c,u)){ // Already being written, so it waits for that instead of starting again.
  const job=prepJob;job.awaited=true;await new Promise(r=>setTimeout(r));courseWorking="Finishing your practice questions…";guidedRender();
  await job.done;list=courses();c=list[0];u=c?.lessons[c.at];if(!u)return;
 }
 const before=JSON.parse(JSON.stringify(list));
 const place=()=>["write","entry-skip","rewrite"].includes(step)?readingPlace():null;
 const open=()=>{const spot=place();courseScreen="resume";if(courseWorking&&S.tab!=="guided"){if(S.tab==="today")renderToday();return;}showTab("guided");returnTo(spot);};
 if(step==="new"){courseScreen="new";showTab("guided");return;}
 if(step==="resume"){open();return;}
 if(step==="open")c=list.find(x=>x.id===index);
 if(step==="speed"){
  if(!Object.hasOwn(generationModes,index)||prepJob?.course===c.id)return;
  c.mode=index;rememberCourse(c);
  const area=el.closest("details");
  if(area)area.outerHTML=courseSpeed(c).replace("<details ","<details open ");
  if(!u?.body)guidedRender();
  toast(generationModes[index]+" selected for future lectures.");
  return;
 }
 const make=async(...a)=>{let place=null;try{place=await makeCourse(...a);topicDraft="";subjectDraft="";}catch(e){if(e.name!=="AbortError")throw e;}finally{courseWorking="";if(S.tab==="guided"){guidedRender();returnTo(place);}}};
 if(step==="plan"||step==="single"){ 
   const title=topicDraft=$("courseTopic").value.trim();subjectDraft=$("courseSubject").value;
   if(!title)return $("courseTopic").focus();
   return make(title,subjectDraft,step==="single",{...readOptions(),manual:!!$("courseSubject").dataset.manual});
 }
 if(step==="replan")return make(c.title,c.manualSubject?c.discipline:detectSubject(c.title)||c.discipline,false,{mode:c.mode,cumulative:c.cumulative,rate:c.rate,manual:c.manualSubject,checkFirst:!!load("prism_learning_options",{}).checkFirst});
 if(["combine","bridge","undo-plan"].includes(step))changePlan(c,u,step);
 if(step==="diagnose")await beginEntry(c,u);
 if(step==="entry-answer")u.entry.answers.push(+index);
 if(step==="entry-skip"){delete u.entry;u.basis="Check skipped · "+(c.basis||"course settings");}
 if(step==="write"){
  if(u.entry?.answers?.length===3){
   u.entry.items.forEach((q,i)=>{
    const s=u.skills?.[q.number-1]||u.skills?.find(s=>norm(s.name)===norm(q.skill));
    if(s)evidence([s],"diagnostic",q.correct===u.entry.answers[i],q.skill);
   });
  }else u.basis="Check skipped · "+(c.basis||"course settings");
 }
 if(step==="repair-compare"){
  const reply=$("repairReply")?.value.trim();if(!reply)return $("repairReply")?.focus();
  u.repair.reply=reply;
 }
 if(step==="repair")repairAnswer(c,u,+index); 
 if(step==="recover"){
  c.at=+index;u=c.lessons[c.at];u.viewMode="review";
 }
 if(step==="mode")u.viewMode=index;
 if(step==="quiz")await upgradeQuiz(u,c);
 if(step==="write"||step==="entry-skip")await teachCourse(c,u,el);
 if(step==="acknowledge"&&u.body?.blocked){
   u.body.acknowledgedAt=Date.now();u.body.blocked=false;
   u.body.issues=(u.body.issues||[]).filter(x=>!x.startsWith("Corrections could not be verified. Replace this draft"));
   if(!u.body.issues.length)u.body.issues=["Earlier review was inconclusive."];
 }
 if(step==="rewrite"&&(u.body?.blocked||index==="support")){
   const copy={...u,dialogue:[]},next={...c,lessons:c.lessons.map(x=>x===u?copy:x)};
   await teachCourse(next,copy,el);
   if(!copy.body.reviewed||copy.body.blocked)throw Error("Replacement failed review. Your existing draft was kept.");
   c=next;
 }
 if(step==="try"&&u.body)u.seen=u.body.sections?.map((_,i)=>i);
 if(step==="try"){if(u.body.blocked) throw Error("Acknowledge the review notes before practice.");if(!u.body.tasks.length)await preparePractice(c,u,el);u.phase=1;}
 if(step==="check"){
   const reply=answerText($("courseAnswer"));
   if(!reply)return $("courseAnswer").focus();
   const r=await assessStep(c,u,reply);
   if(!u.done)u.attempts=(u.attempts||0)+1;u.mark=r.points?{got:r.got,total:r.total,points:r.points}:null;u.feedback=r.feedback;u.passed=r.pass;u.draft=reply;
   recordAttempt(c,u,r);
 }
 if(step==="next"&&u.passed){
   delete u.repair;u.mark=null;u.feedback="";u.passed=false;u.draft="";u.misses=0;
   if(u.phase<practiceCount(c,u))u.phase++;
   else{u.phase=0;u.completedAt||=Date.now();u.done=true;c.at=c.lessons.findIndex(x=>!x.done);if(c.at<0)c.at=c.lessons.length;}
 }
 if(step==="revisit"){c.at=+index;if(c.lessons[c.at].done){c.lessons[c.at].phase=0;c.lessons[c.at].passed=false;}}
 if(step==="back"){const next=c.lessons.findIndex(x=>!x.done);c.at=next<0?c.lessons.length:next;}
 if(step==="paper"){
   if(S.exam&&!S.exam.result){showTab("exam");return;}
   const due=new Set(queue().filter(v=>v.courseId===c.id&&v.dueAt<=Date.now()).flatMap(v=>v.skillIds||[]));
   const sel=c.lessons.map(x=>({skills:x.skills.map(s=>({id:s.id,name:s.name,criterion:s.criterion,score:skillScore(s),due:due.has(s.id)})),review:assessmentContext(x),topic:x.name,discipline:c.discipline,mode:x.mode,goal:x.goal,concepts:x.concepts,demand:c.pace?.demand,material:taughtText(x.body)}));
   return setPaper(el,sel,30,c.id,c.level);
 }
 rememberCourse(c,before.find(x=>x.id===c.id));open();
 if(step==="repair"||step==="repair-compare")$("guidedView").querySelector("aside.item.stack")?.scrollIntoView({block:"center"});
}
actions.guided=el=>{
 const {step}=el.dataset;
 if(courseWorking)return;
 if(prepJob&&["write","entry-skip","diagnose","combine","bridge","undo-plan","rewrite"].includes(step)&&prepActive(...currentUnit()))return toast("Preparation is in progress.");
 if(step==="check"&&!$("courseAnswer").value.trim())return $("courseAnswer").focus();
 if(["plan","single"].includes(step)&&!$("courseTopic").value.trim())return $("courseTopic").focus();
 const pending=guidedAction(el);
 if(["plan","single","replan","diagnose","entry-skip","write","rewrite","try","check","quiz"].includes(el.dataset.step)){
   courseWorking="Preparing your study session…";
   el.disabled=true;el.textContent=courseWorking;
 }
 pending.catch(e=>{if(!e.quiet)toast(e.message,true);}).finally(()=>{
   if(courseWorking){courseWorking="";if(S.tab==="guided"){guidedRender();if(step==="check")$("guidedView").querySelector('[role="status"]')?.scrollIntoView({block:"nearest"});}}
 });
};
$("guidedView").addEventListener("input",e=>{
 const c=courses()[0];if(!c||courseWorking)return;
 if(e.target.id==="courseAnswer")c.lessons[c.at].draft=answerText(e.target)||e.target.value;
 else return;
 saveDraft(c);
});
