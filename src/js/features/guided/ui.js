const courseButton=(act,label,primary=false,i="")=>`<button class="btn${primary?" primary":""}" data-act="guided" data-step="${act}" data-index="${esc(String(i))}">${esc(label)}</button>`;
const jumpTab=(tab,label)=>`<button class="link" data-act="tab" data-tab="${tab}">${label}</button>`;
const studyTools=()=>`<div class="row">${jumpTab("workbench","Sources & lectures")}${jumpTab("practice","Practice")}${jumpTab("exam","Exams")}${jumpTab("calibration","Progress")}</div>`;
let courseScreen="resume",courseWorking="",topicDraft="",subjectDraft="";
function guidedHome(){
 const c=courses()[0],u=c?.lessons[c.at],due=queue().filter(x=>!x.flagged&&(x.dueAt||0)<=Date.now()).length;
 $("todayView").innerHTML=`<div class="spread"><h2>Today</h2>${jumpTab("guided","New topic")}</div>
 ${S.exam&&!S.exam.result?`<div class="item">${jumpTab("exam","Continue your unfinished paper")}</div>`:""}
 <div class="learning stack"><span class="eyebrow">${c?esc(c.title):"Guided study"}</span>
 <h2>${u?esc(u.name):c?"Ready for assessment":"What would you like to learn?"}</h2>
 <p>${u?esc(u.goal):c?"Apply your skills to fresh problems.":"Choose a topic and Prism will build a course around it."}</p>
 ${c?courseMeter(c):""}<div class="row">${courseButton(c?"resume":"new",c?"Continue":"Choose a topic",true)}${c?courseButton("new","New course"):""}</div></div>
 
 ${due?`<div class="item spread"><strong>${due} due for review</strong>${jumpTab("queue","Review now")}</div>`:""}
 ${S.lecture?`<div class="item">${jumpTab("workbench","Return to your study workspace")} · ${esc(S.lecture.topic)}</div>`:""}
 ${trialHtml()}${comparisonPanel()}${studyTools()}<details><summary>More study tools</summary><div id="moreToday" class="stack"></div></details>`;
}
function courseMeter(c){
 const n=c.lessons.filter(x=>x.done).length;
 return `<div><progress max="${c.lessons.length}" value="${n}"></progress><p class="small muted">${n} of ${c.lessons.length} lessons complete</p></div>`;
}
function courseLibrary(){
 return courses().map(c=>`<div class="item spread"><div><strong>${esc(c.title)}</strong><p class="small muted">${c.local?"Offline example":c.pace?esc(tempoSummary(c.pace)):"Earlier course"}</p>${courseMeter(c)}</div>${courseButton("open","Open",false,c.id)}</div>`).join("");
}
function courseSetup(){
 return `<div class="stack learning"><span class="eyebrow">New study plan</span><h2>What would you like to learn?</h2>
 <label class="field">Topic<input id="courseTopic" value="${esc(topicDraft)}" maxlength="140" placeholder="e.g. How Bayes’ theorem works"></label>
 <label class="field">Subject<select id="courseSubject">${Object.entries(DISCIPLINES).map(([k,d])=>`<option value="${k}" ${k===(subjectDraft||S.discipline)?"selected":""}>${esc(d.name)}</option>`).join("")}</select><small id="autoSubject" class="muted">Suggested as you type</small></label>
 ${tempoLink()}
 <div class="row">${courseButton("plan","Plan a course",true)}${courseButton("single","One lesson")}</div>
 <p class="small muted">Uses your selected AI provider. A plan takes one call. Each lecture uses public research and two calls for writing and review. Practice uses three more, then one per answer. Retries may add calls. YouTube recommendations follow your settings.</p></div>
 <details><summary>Offline examples</summary><div class="stack">${["Propositional logic · 8 lessons",...referenceUnits.map(a=>a[0]+" · 1 lesson"),"Predicate logic · 8 lessons"].map((name,i)=>courseButton("sample",name,false,i)).join("")}</div></details>
 ${courseLibrary()}`;
}
function courseOutline(c){
 return `<details ${c.lessons[c.at]&&!c.lessons[c.at].body?"open":""}><summary>Course outline</summary><div class="stack">${c.lessons.map((x,i)=>`<div class="item"><b>${x.done?"✓ ":i+1+". "}${esc(x.name)}</b><p class="small muted">${esc(x.goal)}</p>${x.concepts?`<p class="small">${x.concepts.map(esc).join(" · ")}</p>`:""}${x.body&&i!==c.at?courseButton("revisit","Revisit",false,i):""}</div>`).join("")}</div></details>`;
}
function courseLesson(c,u){
 const b=u.body;
 if(!b)return entryPanel(c,u);
 const phase=u.phase||0,t=b.tasks[phase-1],count=practiceCount(c,u);
 const modern=b.edition===35,explanation=modern?readingPage(c,u):renderTeaching(c,u);
 if(modern&&!phase)return explanation+lecturerTools(c,u)+(b.blocked?courseButton("rewrite","Replace flagged draft",true):courseButton("try","Practise · "+count+(count===1?" question":" questions"),true))+(u.done?courseButton("back","Return to current step"):"");
 if(!phase)return explanation+courseButton("try",c.local?"Try it":`Practise · ${count} question${count===1?"":"s"}`,true)+(u.done?courseButton("back","Return to current step"):"");
 return `<details><summary>Revisit explanation</summary><div class="stack">${explanation}</div></details>
 <div class="item stack"><span class="eyebrow">${phase} of ${count} · ${phase===count?"Independent application":phase===1?"Guided practice":"Error analysis"}</span><p class="lessonCopy">${esc(t.question)}</p>
 ${u.passed?"":`<label class="field">Your answer${c.id==="predicate-foundations"&&c.at===3?" (type -> or and)":""}<textarea id="courseAnswer" rows="3" maxlength="6000">${esc(u.draft||"")}</textarea></label>${courseButton("check","Check answer",true)}`}
 ${u.feedback?`<div role="status"><strong>${u.passed?"Correct":"Try again"}</strong><p>${esc(u.feedback)}</p></div>`:""}
 ${u.passed?courseButton("next",phase<count?"Next question":"Finish lesson",true):u.misses>=2?`<details><summary>See the reasoning</summary><p>${esc(t.answer)} · ${esc(t.reason)}</p></details>`:""}</div>`;
}
function localFinal(c){
 if(!c.paper)return courseButton("test","Start the final check",true);
 const p=c.paper;
 return `<h3>${p.marked?`${p.score} / ${p.items.length} correct`:"Final check"}</h3>${p.items.map((t,i)=>`<div class="item stack"><p>${i+1}. ${esc(t.question)}</p>${p.marked?`<strong>${t.ok?"Correct":"Revisit"} · ${esc(t.answer)}</strong><p>Your answer was ${esc(t.reply||"blank")}. ${esc(t.reason)}</p>${t.ok?"":courseButton("revisit","Practise this skill",false,i)}`:`<input aria-label="Answer ${i+1}" data-final="${i}" maxlength="150" value="${esc(t.reply||"")}">`}</div>`).join("")}
 ${p.marked?courseButton("test","Retake",false):courseButton("submit","Mark my answers",true)}`;
}
function guidedRender(){
 const box=$("guidedView"),c=courses()[0],u=c?.lessons[c.at];
 if(courseWorking){box.innerHTML=`<p role="status">${esc(courseWorking)}</p>`;return;}
 box.innerHTML=(courseScreen==="new"||!c?courseSetup():`<div class="spread"><span class="eyebrow">${esc(c.title)} · ${esc(c.level)}</span>${courseButton("new","New topic")}</div>${courseMeter(c)}${c.pace?`<p class="small muted">${esc(tempoSummary(c.pace))}</p>`:""}
 <article class="stack learning">${u?.body?.edition===35&&!u.phase?"":`<h2>${u?esc(u.name):"Course assessment"}</h2>${u?`<p class="muted">${esc(u.goal)}</p>`:""}`}${u?courseLesson(c,u):c.local?localFinal(c):courseButton("paper","Set a 30-minute exam",true)}</article>${u?coveragePanel(c,u):""}${u?.body?furtherStudy(c,u):""}${courseOutline(c)}<div class="item stack"><strong>New course settings</strong>${tempoLink()}<div class="row">${courseButton("replan","Generate a new course on this topic")}</div><p class="small muted">Your current course and progress stay in Library.</p></div>`)+studyTools();updateAdvisers();
}
function reviewMiss(c,u,t){
 addCards([{kind:"card",topic:c.title,lectureTitle:u.name,disciplineName:DISCIPLINES[c.discipline].name,scenario:`${c.title} · ${t.question}`,expertKey:`${t.answer} — ${t.reason}`}]);
}
async function guidedAction(el){
 if(courseWorking)return;
 const {step,index}=el.dataset, list=courses();
 let c=list[0],u=c?.lessons[c.at];
 const open=()=>{courseScreen="resume";if(courseWorking&&S.tab!=="guided"){if(S.tab==="today")renderToday();return;}showTab("guided");window.scrollTo(0,0);};
 if(step==="new"){courseScreen="new";showTab("guided");return;}
 if(step==="resume"){open();return;}
 if(step==="open")c=list.find(x=>x.id===index);
 if(step==="sample"&&index==="5"){
   c=list.find(x=>x.id==="predicate-foundations")||predicateCourse();rememberCourse(c);topicDraft="";open();return;
 }
 if(step==="sample")c=list.find(x=>x.id==="reference-"+index)||sampleCourse(+index);
 if(step==="plan"||step==="single"){
   const title=topicDraft=$("courseTopic").value.trim();subjectDraft=$("courseSubject").value;
   if(!title)return $("courseTopic").focus();
   const manual=!!$("courseSubject").dataset.manual;c=await designCourse(title,subjectDraft,step==="single");
   c.manualSubject=manual;topicDraft="";subjectDraft="";
 }
 if(step==="replan"){const manual=c.manualSubject;c=await designCourse(c.title,manual?c.discipline:detectSubject(c.title)||c.discipline,false);c.manualSubject=manual;}
 if(step==="diagnose")await beginEntry(c,u);
 if(step==="entry-answer")u.entry.answers.push(+index);
 if(step==="entry-skip")delete u.entry;
 if(step==="write"||step==="entry-skip")await teachCourse(c,u,el);
 if(step==="rewrite"&&u.body?.blocked){
   const copy={...u,dialogue:[]},next={...c,lessons:c.lessons.map(x=>x===u?copy:x)};
   await teachCourse(next,copy,el);
   if(!copy.body.reviewed||copy.body.blocked)throw Error("Replacement failed review. Your existing draft was kept.");
   c=next;
 }
 if(step==="try"){if(!c.local&&!u.body.tasks.length)await preparePractice(c,u,el);u.phase=1;}
 if(step==="check"){
   const reply=$("courseAnswer").value.trim();
   if(!reply)return $("courseAnswer").focus();
   const r=await assessStep(c,u,reply);
   if(!u.done)u.attempts=(u.attempts||0)+1;u.feedback=r.feedback;u.passed=r.pass;u.draft=reply;
   if(!r.pass){u.misses=(u.misses||0)+1;reviewMiss(c,u,u.body.tasks[u.phase-1]);}
 }
 if(step==="next"&&u.passed){
   u.feedback="";u.passed=false;u.draft="";u.misses=0;
   if(u.phase<practiceCount(c,u))u.phase++;
   else{u.phase=0;u.done=true;c.at=c.lessons.findIndex(x=>!x.done);if(c.at<0)c.at=c.lessons.length;}
 }
 if(step==="revisit"){c.at=+index;if(c.lessons[c.at].done){c.lessons[c.at].phase=0;c.lessons[c.at].passed=false;}}
 if(step==="back"){const next=c.lessons.findIndex(x=>!x.done);c.at=next<0?c.lessons.length:next;}
 if(step==="test"){
   c.paper={items:c.lessons.map((x,i)=>c.id==="reference-0"&&i===3?gridProblem():{...x.body.tasks[2]})};
 }
 if(step==="submit"){
   const p=c.paper;
   p.items.forEach((t,i)=>{t.ok=localMatch(t.reply||"",t.answer);if(!t.ok)reviewMiss(c,c.lessons[i],t);});
   p.marked=true;p.score=p.items.filter(t=>t.ok).length;
 }
 if(step==="paper"){
   if(S.exam&&!S.exam.result){showTab("exam");return;}
   const sel=c.lessons.map(x=>({topic:x.name,discipline:c.discipline,mode:x.mode,goal:x.goal,concepts:x.concepts,demand:c.pace?.demand,material:taughtText(x.body)}));
   return setPaper(el,sel,30,c.id,c.level);
 }
 rememberCourse(c);open();
}
actions.guided=el=>{
 const {step}=el.dataset;
 if(courseWorking)return;
 if(step==="check"&&!$("courseAnswer").value.trim())return $("courseAnswer").focus();
 if(["plan","single"].includes(step)&&!$("courseTopic").value.trim())return $("courseTopic").focus();
 const pending=guidedAction(el);
 if(["plan","single","replan","diagnose","entry-skip","write","rewrite","try","check"].includes(el.dataset.step)){
   courseWorking="Preparing your study session…";
   el.disabled=true;el.textContent=courseWorking;
 }
 pending.catch(e=>{if(!e.quiet)toast(e.message,true);}).finally(()=>{
   if(courseWorking){courseWorking="";if(S.tab==="guided"){guidedRender();if(step==="check")$("guidedView").querySelector('[role="status"]')?.scrollIntoView({block:"nearest"});}}
 });
};
$("guidedView").addEventListener("input",e=>{
 const c=courses()[0];if(!c||courseWorking)return;
 if(e.target.id==="courseAnswer")c.lessons[c.at].draft=e.target.value;
 else if(e.target.dataset.final!==undefined)c.paper.items[+e.target.dataset.final].reply=e.target.value;
 else return;
 rememberCourse(c);
});
