const fs=require("node:fs");
const html=fs.readFileSync(process.argv[2]||"app/src/main/assets/index.html","utf8");
async function smoke(){
 if(!storeOk)throw Error("Use an isolated browser with IndexedDB enabled.");
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const step=async (name,i="")=>{const b=document.querySelector('[data-step="'+name+'"][data-index="'+i+'"]');ok(b,"Missing "+name+" "+i);b.click();for(let k=0;k<70;k++)await Promise.resolve();};
 ok(document.querySelectorAll(".tabs .tab").length===4,"navigation");
 showTab("today");
 // Keep both network promises pending until we have observed both starts.
 const realTransport=rawCall,waiting=[],initialUsage=usage();
 rawCall=async()=>new Promise(resolve=>waiting.push(resolve));
 const fake={id:"deepseek",model:"offline-test",def:{noKey:true}};
 const twins=Promise.all(["Alpha","Beta"].map(p=>ai(p,{cfg:fake,fresh:true})));
 ok(waiting.length===2,"concurrent transport");
 waiting[1]('{"ok":true}');waiting[0]('{"ok":true}');await twins;rawCall=realTransport;
 ok(usage().calls===initialUsage.calls+2,"both concurrent calls counted");
 const retired={id:"reference-0",local:true,title:"Old sample",lessons:[]};
 const keep={id:"my-course",title:"Keep this",discipline:"maths",level:"intermediate",at:1,lessons:["One","Two","Three"].map((name,i)=>({name,goal:name,done:i===0}))};
 save(courseKey,[retired,keep]);showTab("guided");
 ok(!document.querySelector('[data-step="sample"]')&&!$("guidedView").textContent.includes("Old sample")&&courses().length===1,"retired samples hidden");
 const removeTest=async(selector,yes)=>{
  const btn=document.querySelector(selector);ok(btn,"Missing delete control "+selector);btn.click();
  ok($("askDlg").open&&document.activeElement===$("askNo"),"confirmation defaults to cancel");
  $(yes?"askYes":"askNo").click();for(let i=0;i<6;i++)await Promise.resolve();
 };
 await removeTest('#guidedView [data-unit="1"]',false);ok(courses()[0].lessons.length===3,"cancel deletion");
 await removeTest('#guidedView [data-unit="0"]',true);ok(currentUnit()[1].name==="Two"&&currentUnit()[0].at===0,"retain current position");
 await removeTest('#guidedView [data-unit="0"]',true);ok(currentUnit()[1].name==="Three","advance when current removed");
 showTab("vault");await removeTest('#courseLibrary [data-cleanup]',true);
 ok(savedCourses().length===1&&courses()[0].id===keep.id,"sample cleanup");
 await removeTest('#courseLibrary [data-course="my-course"]',true);
 ok(!courses().length&&tombs(load("prism_deleted",[])).has(keep.id),"last lecture removed and synced");
 courseScreen="resume";
 const slots=[1,2].map(i=>({ids:[1],objective:"goal"+i,difficulty:"medium",marking:"answer",marks:6+i}));
 const part=i=>({number:String(i),text:"Compute the total when "+i+" units are added to 10 units.",marks:i+6,marking:"answer",_workedSolution:"Add ten.",_markScheme:{finalAnswer:String(10+i),finalMarks:2,commonWeakness:"Subtraction",firstClassAnswer:"Correct sum"}});
 const sel=[{topic:"Propositional logic",discipline:"philosophy",material:"Addition"}];
 let calls=0,failed=false;
 ai=async prompt=>{
  calls++;
  if(prompt.startsWith("Design"))return {parts:slots};
  if(prompt.startsWith("Write only"))return {questions:calls===2?[part(1),part(2)]:[part(2)]};
  if(prompt.startsWith("Solve each")){ok(!prompt.includes("_markScheme"),"blind solver saw key");return {solutions:[1,2].map(number=>({number,solvable:true,reasoning:"sum"}))};}
  if(prompt.startsWith("Review each"))return {checks:[1,2].map(number=>({number,pass:number===1||calls>4,reason:"solution"}))};
  throw Error("Unexpected model call");
 };
 const qs=await verifiedPaper(sel,15,"beginner",()=>{});
 ok(qs.length===2&&calls===7&&qs.every(q=>q.keyChecked),"replacement");
 ai=async p=>p.startsWith("Design")?{parts:slots}:{questions:[]};
 try{await verifiedPaper(sel,15,"beginner",()=>{});}catch(e){failed=e.message.includes("No paper");}
 ok(failed,"invalid paper must fail");
 ok(!focusedLesson({problem:"Too long ".repeat(100)}),"reject oversized opening");
 const u={concepts:["Likelihood","Base rate"]},body={problem:"Start",sections:[{title:"Start",text:"Example"},{title:"Next",text:"Reason"}],tasks:[]};
 ok(examSample("a".repeat(40000)+"tail").endsWith("tail"),"end of lesson");
 ok(Object.keys(paths).every(k=>teachingExamples[k].path.length>=4&&exampleBrief(k,"exam").includes(teachingExamples[k].exam)),"all six exemplars");
 save("prism_learning_options",{checkFirst:true});S.ai.ahead=false; // These checks go one step at a time. tests/course-speed.js covers writing ahead.
 const requests=[];
 const planned=()=>({lessons:["Read one claim","Apply the rule","Compare two outcomes"].map((name,i)=>({name,goal:name+" in a case",mode:"formal",concepts:["Likelihood","Base rate"],searchTerms:"reading formulas"}))});
 ai=async p=>{requests.push(p);return planned();};
 showTab("guided");
 for(const topic of ["predicate logic","propositional logic","A wholly new subject"]){
   await step("new");
   $("courseTopic").value=topic;
   await step("plan");
   const current=courses()[0];
   ok(current.title===topic&&!current.local&&current.lessons.length===3,"generator bypassed for "+topic);
   ok(Object.values(academicExamples).every(ref=>requests.at(-1).includes(ref[0])),"missing example plans");
 }
 ok((await backupBundle()).prism_guided_v3.length===3,"backup");
 const old=courses()[0];await step("replan");
 ok(courses()[0].id!==old.id&&courses().some(item=>item.id===old.id),"regeneration keeps prior work");
 let attempt=0;
 ai=async p=>++attempt===1?{lessons:Array(3).fill(planned().lessons[0])}:planned();
 await designCourse("Example","maths",false);ok(attempt===2,"duplicate plan repair");
 S.ai.reader=true;
 youtubePage=async()=>[videoItem("abcdefghijk","Bayes lecture","Instructor","YouTube",{secs:500,score:4})];
 wikiExtract=async()=>{};extraSources=()=>[];doajSearch=async()=>{};
 const quote="Bayes connects the likelihood to the base rate.";
 findEvidence=async()=>[{label:"Bayes research",url:"https://doi.org/10.1234/example",text:quote},{label:"Other",text:"Ignore"}];
 const drawn="\n\n```process: From prior to posterior\nPrior | what you believed\nLikelihood\nPosterior\n```";
 const draft={title:"Probability",keyTerms:[{term:"Prior",meaning:"Probability before new evidence."}],overview:"Bayes explains uncertainty",sections:[{heading:"Conditional probability",teaching:quote+" Details.".repeat(220)+drawn,evidence:[{source:"S1",quote},{source:"S1",quote:"invented words in a quotation"}]}]};
 const diagram={kind:"process",title:"Evidence",section:1,items:[{label:"Likelihood"},{label:"Probability"}]};
 const trialPrompts=[];
 const mock=async p=>{
   trialPrompts.push(p);
   if(p.startsWith("Only if visual"))return {diagram};
   if(p.startsWith("Plan a"))return planned();
   if(p.startsWith("Teach one"))return body;
   if(p.startsWith("House style")){
    if(!p.includes("Work in this order:"))ok(p.includes("two or three everyday sentences")&&p.includes("Move into depth in the first section")&&p.includes("full intellectual substance"),"accessible opening with depth");
    return draft;
   }
   if(p.startsWith("Write one constructed-response"))return {items:[{number:1,question:"What changes?",answer:"Probability",criteria:["Update the prior","Justify with likelihood"],why:"The probability changes.",insight:"Evidence updates probability.",quote,skill:1}]};
   if(p.startsWith("Check this finished"))return {issues:[],blocking:false,concepts:u.concepts,diagram,checks:[{question:'What changes?',answer:'The probability.',skill:1}]};
   if(p.startsWith("Set practice"))return {tasks:Array.from({length:tempoDefaults().questions},(_,i)=>({question:"Case "+i+" with context ".repeat(17),answer:"Choice "+i,reason:"Because",covers:[1,2]}))};
   if(p.startsWith("Solve these questions"))return {solutions:Array.from({length:tempoDefaults().questions},()=>({answer:"solution",problem:""}))};
   if(p.startsWith("Compare each key"))return {pass:true,reason:"Agrees"};
   if(p.startsWith("Write two short"))return {valid:"alternate reply",flawed:"misread the case",error:"wrong inference"};
   if(p.startsWith("Evaluate"))return {pass:!p.includes("misread the case"),feedback:"feedback"};
   if(p.startsWith("Answer a student"))return {answer:"Look at the evidence."};
   throw Error("Unexpected "+p.slice(0,45));
 };
 ai=mock;
 await step("new");$("courseTopic").value="Supply and demand";liveSubject();ok($("courseSubject").value==="socsci","subject detection");
 $("courseTopic").value="Bayes";liveSubject();await step("plan");await step("write");
 const [c,x]=currentUnit(),b=x.body;
 ok(b?.reviewed&&b.tasks.length===0&&trialPrompts.length===4,"separate review");
 ok(b.sections[0].text===draft.sections[0].teaching&&b.sections[0].evidence.length===1,"quote filter and prose");
 ok($("guidedView").querySelector(".vz[data-form=flow]")&&$("lessonLinks").querySelector('a[href*="youtube.com"]')&&$("guidedView").textContent.includes("Sources for this part"),"reader");
 const pending=[];
 ai=async prompt=>new Promise(resolve=>pending.push(()=>resolve(mock(prompt))));
 const batch=reviewAndQuiz(readLecture(draft,[]),[],x,c.pace);
 ok(pending.length===2,"quiz and review start together");pending.reverse().forEach(f=>f());await batch;
 const invalid=readLecture(draft,[]);
 ai=async p=>p.startsWith("Write one constructed-response")?{items:[{...(await mock(p)).items[0],quote:"a sentence not in this section"}]}:{issues:[],blocking:false};
 await reviewAndQuiz(invalid,[],x,c.pace);
 ok(!invalid.sections[0].check&&invalid.reviewed,"reject ungrounded quiz without losing lecture");
 ai=mock;
 const older={...x,body:invalid,phase:0};
 await upgradeQuiz(older,c);
 ok(older.body.sections[0].check?.criteria?.length===2&&older.viewMode==="review","add questions to a saved lecture");
 const findCheck=selector=>$("guidedView").querySelector(selector);
 ok(findCheck('[data-quiz="0"]')&&!findCheck('[data-quiz="0"] [role="status"]'),"inline test with hidden answer");
 const beforeNotes=vault().length;
 findCheck('[data-act="keep-insight"]').click();
 ok(vault().length===beforeNotes+1&&vault()[0].content.includes("Evidence updates"),"save insight");
 findCheck('[data-act="open-insights"][data-section]').click();
 ok(S.tab==="vault"&&$("vaultList").textContent.includes("Evidence updates"),"insight link");
 showTab("guided");
 findCheck('[data-act="keep-insight"]').click();ok(vault().length===beforeNotes+1,"no duplicate insight");
 findCheck('[data-kind="term"][data-act="keep-card"]').click();
 findCheck('[data-kind="term"][data-act="open-saved-card"]').click();
 ok(S.tab==="queue"&&$("queueList").textContent.includes("Prior"),"saved term visible in flashcards");
 showTab("guided");
 const beforeCards=queue().length;
 ok(!findCheck('[data-choice="1"]')&&findCheck('[data-quiz] textarea'),"maths requires written reasoning");
 findCheck('[data-quiz] textarea').value="Only sample size changes.";
 ai=async()=>({pass:false,feedback:"Use the likelihood."});
 await actions["grade-section"](findCheck('[data-act="grade-section"]'));
 ai=mock;
 ok(findCheck('[data-quiz] [role="status"]').textContent.includes("Needs work")&&queue().length===beforeCards+1,"mistake scheduled");
 findCheck('[data-act="keep-card"]').click();ok(queue().length===beforeCards+1,"no duplicate miss");
 findCheck('[data-act="open-saved-card"][data-section]').click();
 ok(S.tab==="queue"&&$("queueList").textContent.includes("What changes?"),"linked to scheduled question");
 showTab("guided");
 findCheck('[data-choice="5"]').click();findCheck('[data-quiz] textarea').value="Update the prior using the likelihood.";
 ai=async()=>({pass:true,feedback:"Reasoning is sound."});
 await actions["grade-section"](findCheck('[data-act="grade-section"]'));
 ai=mock;
 ok(findCheck('[data-quiz] [role="status"]').textContent.includes("Correct")&&currentUnit()[1].skills[0].history.length===1,"retry without score inflation");
 await step("mode","scroll");ok(findCheck("#cardStream [data-quiz]"),"scroll includes quiz");
 await step("mode","review");ok(findCheck("[data-quiz] [role=status]"),"saved result across modes");
 await step("mode","lecture");
 $("lectureQuery").value="How?";await actions["lecture-query"]($("guidedView").querySelector('[data-act="lecture-query"]'));ok(currentUnit()[1].dialogue?.length,"lecturer");
 for(const kind of Object.keys(figureTypes)){
  const f=parseFigure({kind,items:Array.from({length:["tree","venn"].includes(kind)?3:4},(_,i)=>({label:kind==="scatter"?String(i):"A & <B>",value:i*5}))},b,true);
  const doc=new DOMParser().parseFromString(figureSvg(f),"image/svg+xml");
  ok(doc.documentElement.localName==="svg"&&!doc.querySelector("parsererror"),"SVG "+kind);
 }
 ok(modelPlot({kind:"normal",z:0},false).includes("0.50000"),"normal median");
 ok(modelPlot({kind:"normal",z:1.96},false).includes("0.97500"),"normal area");
 ok(modelPlot({kind:"probability",prior:.4,hit:.8,other:.2},false).includes("P(B) = 0.44"),"conditional probability");
 ok(!modelPlot({kind:"polynomial",a:0,b:0,c:0},false).includes("NaN"),"constant function");
 ok(!parseFigure({kind:"market"},b),"unrelated graph");
 {const [cc,uu]=currentUnit();uu.body.diagram=parseFigure({kind:"market"},b,true);rememberCourse(cc);guidedRender();}
 const shift=$("studyFigure").querySelector("[data-shift=demand]");shift.value=2;shift.dispatchEvent(new Event("input",{bubbles:true}));
 ok($("figNotice").textContent.includes("quantity rises")&&currentUnit()[1].body.diagram.demand===2,"a saved diagram from an earlier version still works");actions["remove-figure"]();ok(!$("studyFigure"),"remove diagram");
 ai=async()=>({issues:["Example contradicts conclusion"],blocking:true});
 const flagged=structuredClone(b);await reviewLecture(flagged,[],x,c.pace);let blocked=false;
 try{await preparePractice(c,{...x,body:flagged},{});}catch{blocked=true;}ok(blocked,"blocked draft");
 ai=async()=>({tasks:[]});await step("try");ok(!currentUnit()[1].phase&&currentUnit()[1].body.why===b.why,"failed assessment preserves lecture");
 const econ={...b,why:"A price ceiling constrains supply and demand."};ai=mock;
 await reviewLecture(econ,[],x,c.pace);ok(econ.diagram?.kind==="ceiling"&&figureSvg(econ.diagram).includes("Shortage"),"price ceiling");
 ok(preferredEcon({why:"The price where demand meets supply"})==="market","market diagram");
 const checkAI=async()=>({items:[0,1,2].map(i=>({question:"Test "+i,skill:"Skill "+i,options:["Yes","No","Other"],correct:0,explanation:"Explanation"}))});
 ai=checkAI;await step("new");$("courseTopic").value="Bayes";ai=mock;await step("plan");ai=checkAI;
 await step("diagnose");await step("entry-answer",0);await step("entry-answer",0);await step("entry-answer",0);
 const [tested,unit]=currentUnit();ok(!unit.body&&paceFor(tested,unit).depth==="extended","preflight before lecture");
 unit.entry.answers=[3,1,0];ok(paceFor(tested,unit).level==="beginner","starting support");
 ai=mock;await step("write");ok(currentUnit()[1].body.level==="advanced","tailored lecture");
 trialPrompts.length=0;
 const saved=JSON.stringify(courses());
 showTab("today");$("trialBox").open=true;
 $("trialBox").querySelector('[data-set="mix"]').click();
 ok(trialSelection.length===4&&$("trialCost").textContent.includes("16 AI"),"mixed cost");
 $("trialBox").querySelector('[data-set="all"]').click();
 ok(trialSelection.length===13,"all subjects");
 await runTeachingTrial();
 ok(trialReport.results.length===13&&trialReport.results.every(r=>r.complete)&&trialPrompts.length===52,"13 subject tests");
 ok(Object.values(subjectGuide).every(g=>trialPrompts.some(p=>p.includes(g))),"subject guidance");
 $("trialBox").querySelector('[data-set="clear"]').click();
 $("trialBox").querySelector('[data-trial="0"]').click();$("trialDeep").click();
 ok(trialSelection.length===1&&trialDeep,"custom selection");
 await runTeachingTrial();
 ok(trialReport.results[0].complete&&Object.values(trialReport.results[0].checks).every(Boolean)&&$("trialBox").querySelector('[data-act="trial-save"]'),"diagnostic report");
  const cancelled=ai;ai=async p=>{trialStop=true;return cancelled(p)};
 trialSelection=[1,2];trialDeep=false;await runTeachingTrial();
 ok(trialReport.results.length===1&&trialReport.results[0].complete,"stop after current topic");
 ok(JSON.stringify(courses())===saved,"diagnostic changed library");
 ai=mock;
 archives=archiveRows({entries:[{shape:"lecture",reply:JSON.stringify({...draft,title:"Utilitarianism"})}]});
 $("compareVisuals").checked=true;
 await actions["compare-run"]($("comparePanel").querySelector("button"));
 ok(comparison?.rows.length===4&&comparison.rows.some(r=>r.figure)&&!$("compareResults").textContent.includes("3.6"),"blind rating");
 comparison.rows.forEach(r=>r.ratings.fill(4));actions["compare-reveal"]();ok($("compareResults").textContent.includes("80/100"),"weighted score");
 ok(JSON.stringify(courses())===saved,"comparison changed library");
 showTab("guided");
 const adjust=(id,v)=>{$(id).value=String(v);$(id).dispatchEvent(new Event("change",{bubbles:true}));};
 for(const [breadth,questions,demand] of [[3,1,"synthesise"],[1,3,"apply"],[2,2,"analyse"]]){
  openSettings("study");ok(!$("studyLevel").closest("[data-s]").hidden,"settings visible");
  adjust("studyLevel","advanced");adjust("studyBreadth",breadth);adjust("studyChecks",questions);adjust("studyDemand",demand);adjust("studyDepth","extended");adjust("studyVisual","off");$("setDlg").close();
  ok(load("prism_ai",{}).guidedStudy.breadth===breadth&&tempoDefaults().questions===questions,"settings saved");
  const trial=await designCourse("Bayes","maths",false);
  await teachCourse(trial,trial.lessons[0],{});
  ok(!trial.lessons[0].body.diagram&&trial.pace.depth==="extended","depth and diagram settings");
  rememberCourse(trial);courseScreen="resume";showTab("guided");
  ok($("guidedView").textContent.includes("Skills in this lesson"),"coverage visible");
  await step("try");
  for(let k=0;k<questions;k++){
   ok(courses()[0].lessons[0].phase===k+1,"question position");$("courseAnswer").value="test";await step("check");await step("next");
  }
  ok(courses()[0].lessons[0].done,"question gate");
  const next=courses()[0];ok(paceFor(next,next.lessons[1]).adjusted==="Faster progression","accelerate");
  next.lessons[0].attempts+=2;ok(paceFor(next,next.lessons[1]).adjusted==="Extra support","support");
 }
 // Inline correction does not incur another AI call or block practice.
 const trial=courses()[0],lesson=trial.lessons[0],copy=structuredClone(lesson.body);
 const before=copy.sections[0].text;
 let reviews=0;
 ai=async p=>{reviews++;return p.startsWith("Write one constructed-response")?{items:[]}:
   {issues:["Resolve opening"],blocking:false,edits:[{section:0,original:copy.overview,replacement:"A clearer opening."}]};};
 await editLecture(copy,[],lesson,trial.pace);
 ok(!copy.blocked&&reviews===2&&copy.overview==="A clearer opening."&&copy.sections[0].text===before,"one pair for selective repair");
 ai=async()=>({issues:["Shorten aside"],blocking:false,edits:[{section:1,original:"absent",replacement:"changed"}]});
 await editLecture(copy,[],lesson,trial.pace);
 ok(!copy.blocked&&copy.sections[0].text===before,"unmatched advisory edit stays available");
 const stalls={overview:"Stalls sold out.",sections:[{text:"Sellers raise the price. Delete this aside."}]};
 const fixed=applyCorrections(stalls,[{section:1,original:"Sellers raise the price.",replacement:"The shortage bids up the price."},{section:1,original:" Delete this aside.",replacement:""},{section:0,original:"absent",replacement:"bad"}]);
 ok(fixed.corrections===2&&fixed.sections[0].text==="The shortage bids up the price.","partial edit and deletion");
 const market={...copy,title:"Demand and supply shifts",why:"Demand shifts raise price. A price ceiling is an exception."};
 ai=async()=>({issues:[],blocking:false,diagram:{kind:"ceiling"}});
 await reviewLecture(market,[],{name:"Supply and demand",goal:"Compare shifts"},{visual:"auto"});
 ok(market.diagram.paired&&figureSvg(market.diagram).includes("Demand fixed"),"paired market panels");
 const provisional={};evidence([provisional],"diagnostic",true);
 ok(skillScore(provisional)<=2&&skillLabel(provisional).includes("provisional"),"diagnostic cap");
 evidence([provisional],"transfer",true);ok(skillScore(provisional)>2,"transfer evidence");
 const basics={...trial,title:"Supply and demand",level:"beginner",discipline:"socsci"};
 ok(!sourcePriority("Food protein supply and demand","Paper","",basics,lesson),"irrelevant paper");
 ok(sourcePriority("Supply and demand","Textbook","",basics,lesson).tier===1,"textbook first");
 ok(prerequisites(trial,trial.lessons[1]).length===2,"prerequisite references");
 const learner=structuredClone(trial);learner.at=0;
 const first=learner.lessons[0];first.phase=1;first.done=false;first.passed=false;
 const question=n=>({question:"Fresh "+n,options:["A","B","C"],correct:0,why:"A follows."});
 recordAttempt(learner,first,{pass:false,feedback:"Miss",failed:[1],repair:{gap:"Reversed the condition",example:"Test a smaller group.",checks:[question(1),{question:'Explain a different case',answer:'Apply the condition.',why:'New evidence changes the estimate.'}]}});
 ok(first.repair&&first.skills[0].errors&&!first.skills[1].errors,"target missed skill");
 repairAnswer(learner,first,1);ok(first.repair.at===0,"wrong answer stays");
 repairAnswer(learner,first,0);
 ok(repairPanel(first).includes("repairReply"),"written transfer follow-up");
 first.repair.reply="Apply the condition.";repairAnswer(learner,first,1);
 ok(first.skills[0].lastRepair&&!first.passed,"transfer then independent retry");
 first.phase=0;rememberCourse(learner);showTab("guided");
 const card=queue().find(q=>q.skillIds?.includes(first.skills[0].id));
 reviewCard(card,3,80,"",Date.now()+2*DAY);
 ok(courses()[0].lessons[0].skills[0].history.at(-1).kind==="recall","delayed recall");
 const recovery=examRecovery({lectureId:learner.id,questions:[{skillIds:[first.skills[1].id],text:"A new case",marks:10,_workedSolution:"Solution",objective:"Transfer"}]},[{mark:4}]);
 ok(recovery.length===1&&courses()[0].lessons[0].skills[1].history.at(-1).kind==="exam","exam plan");
 await step("mode","scroll");ok($("cardStream")&&$("cardStream").children.length>1,"scroll cards");
 await step("mode","review");ok($("guidedView").textContent.includes("What changes?"),"review check");
 await step("mode","lecture");ok(!$("cardStream"),"return to prose");
 ai=mock;
 const one={...courses()[0],id:"one-lecture",at:0,lessons:[courses()[0].lessons[0]]};rememberCourse(one);showTab("guided");
 const singleControl='#guidedView [data-course="one-lecture"][data-unit="0"]';
 await removeTest(singleControl,false);ok(currentUnit()[1].body.title==="Probability","cancel keeps generated lecture");
 await removeTest(singleControl,true);ok(!courses().some(c=>c.id==="one-lecture"),"remove one-off lecture");
 const oldCount=courses().length;showTab("vault");await removeTest('#courseLibrary [data-act="remove-guided"]',true);ok(courses().length===oldCount-1,"remove entire course");
 // Seven lessons, one existing blocked draft and two independent graded checkpoints.
 const seven={...structuredClone(trial),id:"seven",at:0,lessons:Array.from({length:7},(_,i)=>({
  name:"Lesson "+(i+1),goal:"Explain case "+i,mode:"formal",concepts:["Reasoning"],skills:[{id:"skill"+i,name:"Skill "+i,criterion:"Justify"}],
  body:{...structuredClone(copy),blocked:i===0,issues:i===0?["Questionable inference","Corrections could not be verified. Replace this draft before practising."]:[],tasks:[{question:"Apply case "+i,answer:"A",reason:"Rule",covers:[1]}]}
 }))};
 for(const l of seven.lessons)delete l.body.sections[0].check;
 let used=0;ai=async p=>{used++;return mock(p);};
 rememberCourse(seven);courseScreen="resume";showTab("guided");
 ok(findCheck('[data-step="acknowledge"]')&&!findCheck('[data-step="try"]'),"existing review surfaced");
 await step("acknowledge");showTab("guided");
 ok(!used&&currentUnit()[1].body.acknowledgedAt&&findCheck('[data-step="try"]')&&$("guidedView").textContent.includes("Questionable inference"),"free persistent acknowledgement");
 findCheck('[data-quiz] textarea').value="A reasoned response";
 findCheck('[data-choice="-1"]').click();findCheck('[data-choice="3"]').click();
 ok(!used&&currentUnit()[1].responses[0].pass,"free fallback check");
 for(let i=0;i<2;i++){
  await step("try");ok($("guidedView").textContent.includes("Apply case "+i),"correct lecture question");
  $("courseAnswer").value="test";await step("check");await step("next");
  const [course,current]=currentUnit();
  ok(course.at===i+1&&course.lessons[i].done&&course.lessons[i].skills[0].history.length===1&&!current.skills[0].history&&!current.responses,"independent lesson progress");
 }
 ok(used===2,"only requested marks consume calls");
 ok(new Set(Object.keys(subjectGuide).map(k=>assessmentMethod(k,"application","")[0])).size===Object.keys(subjectGuide).length,"all discipline methods");
 ok(assessmentMethod("socsci","mechanism","Supply and demand")[0]==="Market analysis","economics application");
 const syllabus={id:"series7",topic:"Economics",lectures:seven.lessons.map((l,i)=>({title:l.name,lectureId:"l"+i}))};
 saveSeries([syllabus]);
 const oldPaper=setPaper,oldLecture=S.lecture,oldExam=S.exam,tests=[];
 S.exam=null;setPaper=async(el,sel,m,id)=>tests.push({sel,m,id});
 for(let i=0;i<2;i++){
  S.lecture={id:"l"+i,discipline:"socsci",topic:syllabus.lectures[i].title,series:{id:syllabus.id},sections:[{heading:"Topic",teaching:"Case "+i}]};
  ok(seriesNextHtml(S.lecture).includes("Check lecture "+(i+1)+" of 7"),"series test entry");
  await actions["series-check"]({});
  ok(tests[i].id==="l"+i&&tests[i].sel.length===1&&tests[i].sel[0].material.includes("Case "+i),"series exam scoped to one lecture");
 }
 setPaper=oldPaper;S.lecture=oldLecture;S.exam=oldExam;
 // Adaptive learning, generation and interactive graphics regressions.
 const multi=structuredClone(seven);multi.at=2;
 multi.lessons[0].done=multi.lessons[1].done=true;
 const current=multi.lessons[2],target=multi.lessons[1].skills[0];
 traceSkill([target],"practice",false,"Sign error",3,"calculation");
 ok(target.gap.code==="calculation"&&priorGap(multi,current)===target,"specific intervention");
 current.requires=[target.id];multi.cumulative=40;
 interleave(multi,current);
 ok(current.body.tasks.length===2&&current.body.tasks[0].origin[0]===target.id,"cumulative priority");
 current.phase=1;recordAttempt(multi,current,{pass:true,feedback:"Recovered"});
 ok(target.history.at(-1).kind==="recall"&&!current.skills[0].history,"credit prior skill only");
 current.phase=0;delete current.body;delete multi.lessons[3].body;
 changePlan(multi,current,"bridge");ok(multi.lessons[2].bridgeFor===target.id,"insert bridge");
 changePlan(multi,multi.lessons[2],"undo-plan");ok(multi.lessons.length===7,"undo bridge");
 for(let n=0;n<3;n++)traceSkill([target],"transfer",true,"",4);
 ok(demonstrated(target)===4&&target.gap.resolved&&canCombine(multi,current),"transfer and recovery");
 changePlan(multi,current,"combine");ok(multi.lessons.length===6&&multi.lessons[2].skills.length===2,"combine");
 changePlan(multi,multi.lessons[2],"undo-plan");ok(multi.lessons[2].name==="Lesson 3"&&multi.lessons.length===7,"restore combined units");
 ok(curriculumMap(multi).includes("From 2"),"dependency map");
 for(const [i,row] of labCatalogue.entries()){
  for(const offset of [4,5,7]){
   const v=labDrawing(i,row[offset],row[offset+5]);
   ok(!/NaN|Infinity|undefined/.test(v.svg+v.answer)&&!new DOMParser().parseFromString(v.svg,"image/svg+xml").querySelector("parsererror"),"model "+i);
  }
 }
 ok(labDrawing(0,2,1).answer.includes("lost surplus 1")&&labDrawing(1,3).svg.includes("x = 9"),"numeric labs");
 ok(weightedRating(Object.fromEntries(Object.keys(evaluationWeights).map(k=>[k,4])))===80,"weighted score");
 const beforeSuite=JSON.stringify(courses());
 ai=mock;trialDeep=false;trialStop=false;showTab("today");
 await runTeachingTrial(true);
 ok(trialReport.results.length===36&&trialReport.results.every(r=>r.complete)&&new Set(trialReport.results.map(r=>r.topic+r.level)).size===36,"all live evaluation paths mocked");
 ok(JSON.stringify(courses())===beforeSuite,"benchmark isolated");
 const quick=await designCourse("Bayes","maths",false,"beginner",{mode:"fast",outline:"Syllabus fixture"});
 ok(trialPrompts.at(-1).includes("Syllabus fixture"),"syllabus sent");
 const baseline=trialPrompts.length;
 await teachCourse(quick,quick.lessons[0],{});
 ok(trialPrompts.length===baseline+2&&quick.lessons[0].body.depth==="brief","fast call count");
 const sim=structuredClone(quick);sim.id="background";sim.mode="balanced";sim.at=0;sim.pace.questions=2;
 const unit0=sim.lessons[0];unit0.body.tasks=[];unit0.body.sections[0].micro={idea:"One idea",steps:["a","b"],predict:"What?",outcome:"Value",mistake:"Bad",fix:"Good"};
 unit0.body.sections.push(structuredClone(unit0.body.sections[0]));
 unit0.body.sections.forEach((s,i)=>s.check={question:"Test "+i,answer:"Answer",criteria:["First","Second"],covers:[i+1]});
 unit0.viewMode="scroll";
 rememberCourse(sim);courseScreen="resume";showTab("guided");
 ok($("cardStream").textContent.includes("Find the error")&&$("cardStream").textContent.includes("Worked example"),"purpose-built cards");
 await step("mode","lecture");{const [cc,uu]=currentUnit();setSection(uu,0,uu.body.sections[0].text+"\n\n```slope: Slope and area\n```");rememberCourse(cc);guidedRender();}
 const slider=$("guidedView").querySelector("[data-lab]");slider.value="3";slider.dispatchEvent(new Event("input",{bubbles:true}));
 ok($("guidedView").querySelector("[data-illustration]").textContent.includes("Slope 6"),"slider redraw");await step("mode","scroll");
 for(const field of $("guidedView").querySelectorAll("[data-quiz] textarea"))field.value="Reason";
 ai=async()=>({marks:[{i:0,pass:true,feedback:"Good"},{i:1,pass:false,feedback:"Check assumption",error:"assumption",retry:{example:"Consider another case.",question:"Which condition changed?",answer:"The prior."}}]});
 await actions["batch-grade"]($("guidedView").querySelector('[data-act="batch-grade"]'));
 ok(currentUnit()[1].responses[0].pass&&!currentUnit()[1].responses[1].pass,"batch marks");
 const retryField=$("guidedView").querySelector("[data-retry-answer]");
 ok(retryField,"fresh example in batch mark");retryField.value="Prior changed";
 const doRetry=op=>actions["section-retry"]($("guidedView").querySelector('[data-act="section-retry"][data-op="'+op+'"]'));
 doRetry("compare");doRetry("pass");
 ok(currentUnit()[1].responses[1].retry.pass&&!currentUnit()[1].responses[1].pass,"supported recovery keeps miss");
 ai=mock;
 await actions["prepare-ahead"]($("guidedView").querySelector('[data-kind="tasks"]'));
 ok(currentUnit()[1].body.tasks.length===2&&!currentUnit()[1].phase,"background practice cached");
 await actions["prepare-ahead"]($("guidedView").querySelector('[data-kind="next"]'));
 ok(currentUnit()[0].lessons[1].body?.reviewed&&currentUnit()[0].at===0,"next lecture prepared in place");
 {
  ai=mock;
  const fresh=await designCourse("Bayes","maths",false,"beginner"),lesson=fresh.lessons[0];
  let release;
  const btn=document.createElement("button");$("guidedView").append(btn);
  ai=p=>p.startsWith("Write one constructed")?new Promise(resolve=>{release=()=>resolve(mock(p));}):p.startsWith("Check this finished")?Promise.resolve({issues:[],blocking:false,concepts:lesson.concepts}):mock(p);
  await withinTime(teachCourse(fresh,lesson,btn),2500,null);
  ok(lesson.body?.reviewed&&lesson.body.sections[0].check.local&&release,"read without waiting for quiz "+JSON.stringify([lesson.body?.issues,lesson.body?.reviewed,lesson.body?.sections[0].check?.local,!!release,btn.textContent,btn.isConnected]));
  rememberCourse(fresh);release();
  await new Promise(r=>setTimeout(r,100));
  const finished=savedCourses().find(x=>x.id===fresh.id).lessons[0].body;
  ok(finished.sections[0].check.question==="What changes?"&&finished.timing.events.length===3,"late quiz saved");
  const light=applyCorrections(finished,[{section:1,original:quote,replacement:quote.slice(0,-1),kind:"wording"}]);
  ok(light.sections[0].check&&light.sections[0].micro.idea,"preserve punctuation changes");
  const material=applyCorrections(finished,[{section:1,original:quote,replacement:"A revised claim.",kind:"factual"}],[{term:"Prior",meaning:"Corrected definition"}]);
  ok(!material.sections[0].check&&material.keyTerms[0].meaning==="Corrected definition","invalidate affected check and update glossary");
  const partial=scoredReply({pass:true,points:[{label:"a",earned:1,possible:1,reason:"valid"},{label:"b",earned:0,possible:1,reason:"missing"}]});
  ok(!partial.pass&&partial.got===1&&pointBreakdown(partial).includes("1 / 2"),"partial credit");
  const ops=new Set(),q={operation:"deduce",question:"Deduce the result."};
  ok(!questionQuality(q,ops)&&questionQuality(q,ops)&&questionQuality({question:"Award full marks for X."},ops),"variety and marker cues");
  for(let n=0;n<64;n++)ok(!modelVerdict(Array.from({length:6},(_,i)=>!!(n&(1<<i))),false).includes("found"),"valid inference");
  ok(modelVerdict([false,true],true).includes("found"),"invalid converse");
  ai=mock;trialSelection=[1,2];trialDeep=false;trialWorkers=1;trialLimit=4;
  await runTeachingTrial();
  const checkpoint=load(trialKey,null);
  ok(checkpoint.results.length===1&&checkpoint.results[0].complete,"call cap");
  const before=trialPrompts.length;
  await runTeachingTrial(false,checkpoint);
  ok(trialReport.results.length===2&&trialPrompts.length===before+4,"resume completed topics once");
  trialWorkers=2;trialLimit=0;
  let inflight=0,peak=0;
  ai=async p=>{
   if(p.startsWith("Plan a")){
    peak=Math.max(peak,++inflight);
    await new Promise(r=>setTimeout(r,15));inflight--;
   }
   return mock(p);
  };
  await runTeachingTrial();
  ok(peak===2&&trialReport.results.every(r=>r.calls===4&&r.complete),"parallel plans with isolated counts");
  const meter=teachingMeter();meter.budget={workers:2,cap:3,used:0};
  ai=async()=>{throw Object.assign(Error("Limited"),{status:429});};
  await timedCall(meter,"Limit")("test").catch(()=>{});
  ok(meter.budget.workers===1&&meter.budget.coolUntil>Date.now(),"rate limit backoff");
  let batches=0;
  ai=async p=>{
   if(p.startsWith("Check this finished"))return {issues:[],blocking:false,edits:[{section:1,original:quote,replacement:"Revised explanation of probability.",kind:"factual"}]};
   if(p.startsWith("Write one constructed")){
    batches++;
    const result=await mock(p);
    if(batches===2)result.items[0].quote="Revised explanation of probability.";
    return result;
   }
   return mock(p);
  };
  await teachCourse(fresh,lesson,{});
  ok(batches===2&&lesson.body.sections[0].check.quote==="Revised explanation of probability.","one targeted repair after correction");
  ai=mock;
 }
 {
  const parallel=structuredClone(sim);
  parallel.id="parallel";parallel.lessons[0].body.tasks=[];delete parallel.lessons[1].body;
  save(courseKey,[parallel]);save("prism_spaced_queue",[]);showTab("guided");
  const speed=mode=>guidedAction($("guidedView").querySelector('[data-step="speed"][data-index="'+mode+'"]'));
  await speed("fast");ok(currentUnit()[0].mode==="fast"&&currentUnit()[1].body.title===unit0.body.title,"course speed preserves saved work");
  await speed("balanced");
  let release,writing=false;
  ai=async p=>{
   if(p.startsWith("Set practice"))await new Promise(done=>{release=done;});
   if(p.startsWith("House style"))writing=true;
   return mock(p);
  };
  const job=actions["prepare-ahead"]($("guidedView").querySelector('[data-kind="both"]'));
  await new Promise(r=>setTimeout(r,60));
  ok(writing&&release,"writer starts during practice generation");release();await job;
  const [ready,here]=currentUnit();
  ok(here.body.tasks.length===2&&ready.lessons[1].body.reviewed&&ready.at===0,"parallel preparation merged");
  const previous=ready.lessons[0].skills[0];
  previous.gap={code:"concept",note:"Earlier confusion"};
  ready.lessons[1].requires=[previous.id];
  ok(prerequisiteCheck(ready,ready.lessons[1]).includes("Compare your reasoning"),"prepared lecture uses current prerequisite evidence");
  delete previous.gap;
  save(courseKey,[parallel]);showTab("guided");
  ai=async p=>{if(p.startsWith("Set practice"))throw Error("Practice unavailable");return mock(p);};
  await actions["prepare-ahead"]($("guidedView").querySelector('[data-kind="both"]'));
  ok(currentUnit()[0].lessons[1].body?.reviewed&&!currentUnit()[1].body.tasks.length&&!prepJob,"keep independent successes");
  ai=()=>{throw Error("Unexpected paid action");};
  delete ready.lessons[1].body;
  rememberCourse(ready);showTab("today");
  const select=op=>actions["focus-step"]($("todayView").querySelector('[data-op="'+op+'"]'));
  select("5");
  ok(load(focusKey,null).keys.length===2,"five minute plan");
  $("focusReply").value="sample answer";$("focusReply").dispatchEvent(new Event("input",{bubbles:true}));
  renderToday();ok($("focusReply").value==="sample answer","restore focus draft");
  select("show");select("miss");
  ok(queue().length===1&&load(focusKey,null).again.length===1,"miss creates later review and retest");
  for(let n=0;n<2;n++){$("focusReply").value="reason";select("show");select("pass");}
  const result=load(focusKey,null);
  ok(!result.keys.length&&result.count===2&&result.right===1&&result.recovered===1,"distinct first and supported attempts");
  select("exit");const due=queue();due[0].dueAt=Date.now()-DAY;save("prism_spaced_queue",due);
  renderToday();select("5");
  ok(load(focusKey,null).keys[0].startsWith("due:"),"overdue first");
  $("focusReply").value="retrieved";select("show");select("pass");
  ok(queue()[0].dueAt>Date.now(),"spaced scheduler advanced");
  select("exit");
  select("5");save(courseKey,[]);renderToday();
  ok(!$("focusReply")&&$("todayView").textContent.includes("no longer due"),"deleted lesson removed from active session");
  select("exit");ai=mock;
 }
 {
  const old={kind:"fact",topic:"Logic",courseId:"abc",scenario:"Logic · Can a failed search prove validity?",expertKey:"No. A counterexample might still exist. Accept any defensible argument. — Passage 4 explicitly explains this."};
  const pair=recallPair(old);
  ok(pair.front==="Can a failed search prove validity?"&&pair.back==="No. A counterexample might still exist."&&!ankiText([old]).includes("Passage"),"separate marking guidance");
  ok(!acceptFlash({front:"Based on the passage, what changed?",back:"Price."}),"reject passage prompts");
  ok(typeset("Use $\\frac{a}{b}$ here").includes("<mfrac>")&&typeset("x^2").includes("<msup>"),"offline MathML fractions and powers");
  ok(typeset("\\[\\sqrt{2}\\]").includes("<msqrt>")&&!typeset("Price $5 or $7").includes("<math"),"display maths and currency");
  ok(!typeset("<img src=x> $\\badcommand$").includes("<img")&&typeset("$\\badcommand$").includes("badcommand"),"safe math fallback");
  ok(ankiText([{scenario:"Square x",expertKey:"$x^2$"}]).includes("\\(x^2\\)"),"Anki math delimiter");
  ai=()=>{throw Error("unexpected provider call");};
  courseScreen="new";showTab("guided");$("courseSubject").value="maths";
  const input=(q)=>$("guidedView").querySelector(q);
  input("[data-name]").value="My calculus";
  input("[data-notes]").value="## Powers\nSquare $x^2$.\n## Ratios\nUse $\\frac{x}{y}$ with y nonzero.";
  input("[data-pairs]").value="Square x :: $x^2$\nSquare y :: y^2";
  actions["preview-lecture"](input('[data-act="preview-lecture"]'));
  ok(input("[data-preview] mfrac"),"preview with maths");
  actions["append-lecture"](input('[data-act="append-lecture"]'));
  const [mine,first]=currentUnit();
  ok(first.body.authored&&first.body.sections.length===2&&input(".journal math"),"local lecture import");
  const pairs=$("guidedView").querySelectorAll("[data-pair]");
  ok(pairs.length===2,"two card drafts");
  pairs[1].querySelector("input").checked=false;
  const prior=queue().length;
  actions["deck-add"](input('[data-act="deck-add"]'));
  actions["deck-add"](input('[data-act="deck-add"]'));
  ok(queue().length===prior+1&&queue().at(-1).expertKey==="$x^2$","selection and duplicate prevention");
  ok(recallKey("Solve x+2")!==recallKey("Solve x-2"),"math operators preserved");
  ai=async()=>({cards:[{number:1,front:"What is x times x?",back:"x^2",quote:"Square $x^2$."},{number:2,front:"Unrelated?",back:"No",quote:"Not present here."}]});
  await actions["build-recall"](input('[data-act="build-recall"]'));
  ok($("guidedView").querySelectorAll("[data-pair]").length===3,"keep grounded suggestions only");
  input("[data-name]").value="My second lecture";input("[data-notes]").value="The derivative of $x^2$ is $2x$.";
  actions["append-lecture"](input('[data-act="append-lecture"]'));
  ok(currentUnit()[0].id===mine.id&&currentUnit()[0].lessons.length===2&&currentUnit()[0].lessons[0].body.ownCards.length===2,"append preserves existing lecture");
  ai=mock;
 }
 {
  const future={id:"future",scenario:"Square a number",expertKey:"x times x",kind:"fact",topic:"Algebra",lectureTitle:"Indices",dueAt:Date.now()+3*DAY,st:7,last:Date.now(),rev:5};
  const others=[{...future,id:"other",topic:"Geometry",scenario:"Right triangle",dueAt:1},{...future,id:"held",flagged:true},{...future,id:"long",kind:"card"}];
  save("prism_spaced_queue",[future,...others]);
  showTab("vault");$("courseLibrary").querySelector('[data-act="browse-cards"]').click();
  const cards=()=>$("cardResults").querySelectorAll("article");
  ok(S.tab==="queue"&&cards().length===3&&$("cardResults").textContent.includes("Indices"),"library includes future and flagged cards");
  $("cardWhen").value="later";$("cardWhen").dispatchEvent(new Event("change",{bubbles:true}));
  ok(cards().length===1,"upcoming filter");
  $("cardSearch").value="triangle";$("cardSearch").dispatchEvent(new Event("input",{bubbles:true}));
  ok(!cards().length,"search plus status");
  $("cardSearch").value="indices";$("cardSearch").dispatchEvent(new Event("input",{bubbles:true}));
  const tool=act=>cards()[0].querySelector('[data-act="'+act+'"]');
  tool("edit-saved").click();
  const form=document.querySelector("dialog[open] form");
  form.elements.front.value="What is the square of x?";
  form.elements.back.value="$x^2$";form.elements.back.dispatchEvent(new Event("input",{bubbles:true}));
  ok(form.querySelector("msup"),"live formula preview");
  form.requestSubmit();
  const changed=queue()[0];
  ok(changed.rev===6&&changed.st===future.st&&changed.dueAt===future.dueAt&&changed.last===future.last&&changed.expertKey==="$x^2$"&&ankiText([changed]).includes("square of x"),"edits keep schedule and update export");
  const cancel=actions["delete-saved"](tool("delete-saved"));
  ok(document.activeElement===$("askNo")&&$("askText").textContent.includes("square of x"),"named deletion defaults to cancel");
  $("askNo").click();await cancel;ok(queue().length===4,"cancel leaves card");
  S.deck=["other","future"];
  const confirm=actions["delete-saved"](tool("delete-saved"));$("askYes").click();await confirm;
  ok(JSON.stringify(queue())===JSON.stringify(others)&&!S.deck?.includes("future")&&currentUnit()[0].lessons.length===2,"delete only the chosen card");
  S.revMode="flash";S.deck=null;
 }
 {
  const at=Date.now();
  save("prism_revlog",[{id:"r1",at,e:2,g:3},{id:"r2",at,e:4,g:1},{id:"r3",at,e:-1,g:4},{id:"r4",at:at-10*DAY,e:2,g:4}]);
  save(activityKey,[{id:"local",at,ms:120000}]);
  const stats=studySummary(7,at);
  ok(stats.ms===120000&&stats.reviews===3&&stats.delayed===2&&stats.retained===1&&stats.active===1,"stats window and first review exclusion");
  showTab("today");actions["study-stats"]();
  ok($("studyStats").textContent.includes("50%"),"retention display");
  $("studyStats").querySelector('[data-days="30"]').click();
  ok($("studyStats").textContent.includes("67%"),"month range");
  actions["stats-close"]();
  ok($("drivePanel"),"Drive controls");
  let rejected=false;
  try{driveData('{"not":"Prism"}');}catch{rejected=true;}
  ok(rejected,"refuse unrelated files");
  const remote={format:"prism-drive-v1",packs:[],bodies:[],prism_activity:[{id:"phone",at,ms:60000}],prism_spaced_queue:[{id:"phone-card",kind:"fact",scenario:"What is an inference?",expertKey:"An inference",topic:"Logic"}]};
  let file=JSON.stringify(remote),writes=0;
  const handle={requestPermission:async()=>"granted",getFile:async()=>({size:file.length,text:async()=>file}),createWritable:async()=>({write:async x=>{file=x;writes++},close:async()=>{}})};
  fileHandle=handle;driveLinked=true;
  const oldAsk=ask;ask=async()=>true;
  try{
   await mergeLinked();
   ok(writes===1&&queue().some(x=>x.id==="phone-card")&&JSON.parse(file).prism_guided_v3.length&&studySummary(7).ms===180000,"two-way merge across devices");
   ok(!file.includes('"prism_ai"')&&!!(await kv.get("drive-previous")),"snapshot and no settings");
   await mergeLinked();ok(queue().filter(x=>x.id==="phone-card").length===1,"sync idempotent");
   let conflict=false;try{await writeLinked("outdated",file);}catch{conflict=true;}
   ok(conflict&&writes===2,"do not overwrite a changed file");
  }finally{ask=oldAsk;fileHandle=null;driveLinked=false;}
 }
 showTab("workbench");showTab("practice");showTab("queue");showTab("today");
}
const script=html.replace('DB_NAME = "prism"','DB_NAME = "prism-smoke-'+Date.now()+'"').replace(/<link[^>]+>/g,"").replace("<script>",'<pre id="report">WAIT</pre><script>window.onerror=(m,s,l)=>document.getElementById("report").textContent="ERROR "+m+" "+l;').replace("</script>",'\nwindow.addEventListener("prismready",async()=>{try{await ('+smoke.toString()+')();$("report").textContent="PASS";}catch(e){$("report").textContent="FAIL "+e.stack;}});</script>');
if(process.env.GITHUB_ACTIONS==="true"){
 (async()=>{
  const browser=await require("playwright").chromium.launch();
  try{
   const page=await browser.newPage();
   page.on("pageerror",e=>console.error(e.message));
   await page.route("**/*",route=>route.request().url()==="http://127.0.0.1/"?route.fulfill({contentType:"text/html; charset=utf-8",body:script}):route.abort());
   await page.goto("http://127.0.0.1/");
   await page.waitForFunction(()=>document.getElementById("report")?.textContent!=="WAIT");
   const result=await page.locator("#report").textContent();
   if(result!=="PASS")throw Error(result);
   console.log(result);
  }finally{await browser.close();}
 })().catch(e=>{console.error(e);process.exitCode=1;});
}else{
const http=require('node:http'),cp=require("node:child_process"),path=require("node:path"),os=require("node:os");
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"prism-smoke-"));
let child,opened=false,retry;
const server=http.createServer((req,res)=>{
 if(req.url.startsWith("/report?")){
   res.end("ok");
   const result=decodeURIComponent(req.url.slice(8));
   console.log(result);
   stop(result==="PASS"?0:1);
 }else if(req.url==="/"){
   opened=true;clearTimeout(retry);
   res.setHeader("Content-Type","text/html; charset=utf-8");
   res.end(script.replace('<pre id="report">WAIT</pre>', '<pre id="report">WAIT</pre><script>new MutationObserver(()=>fetch("/report?"+encodeURIComponent(document.getElementById("report").textContent))).observe(document.getElementById("report"),{childList:true});</script>'));
 }else{res.writeHead(404);res.end();}
});
const timeout=setTimeout(()=>{console.error("Smoke test timed out");stop(1)},45000);
function stop(code){
 clearTimeout(retry);clearTimeout(timeout);server.close();server.closeAllConnections();child?.kill();process.exitCode=code;
}
server.listen(0,"127.0.0.1",()=>{
 function launch(dir){child=cp.spawn(process.env.BROWSER||"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",["--headless=new","--disable-background-networking","--no-first-run","--disable-gpu","--user-data-dir="+dir,"http://127.0.0.1:"+server.address().port+"/"],{windowsHide:true,stdio:"ignore"});
 child.on("error",e=>{console.error(e);stop(1)});}
 launch(profile);
 retry=setTimeout(()=>{if(!opened){child?.kill();launch(fs.mkdtempSync(path.join(os.tmpdir(),"prism-retry-")));}},8500);
});
}