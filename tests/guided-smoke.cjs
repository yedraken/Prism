const fs=require("node:fs");
const html=fs.readFileSync(process.argv[2]||"app/src/main/assets/index.html","utf8");
async function smoke(){
 if(!storeOk)throw Error("Use an isolated browser with IndexedDB enabled.");
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const step=async (name,i="")=>{const b=document.querySelector('[data-step="'+name+'"][data-index="'+i+'"]');ok(b,"Missing "+name+" "+i);b.click();for(let k=0;k<20;k++)await Promise.resolve();};
 ok(document.querySelectorAll(".tabs .tab").length===4,"navigation");
 showTab("today");
 for(let i=0;i<6;i++){
  showTab("guided");if(i)await step("new");await step("sample",i);
  const c=courses()[0];ok(c.local&&c.lessons.length===(i&&i!==5?1:8),"course size");
  for(const u of c.lessons){
   if(i===5&&u===c.lessons[5]){
    const grid=$("advisingGrid"),out=()=>grid.querySelector("output").textContent;
    ok(out().includes("bothFalse")&&out().includes("oneTrue"),"initial model");
    grid.querySelectorAll("input")[1].click();
    ok(out().includes("bothTrue")&&out().includes("oneFalse"),"changed model");
   }
   await step("try");
   if(!i){$("courseAnswer").value="wrong";await step("check");ok(!courses()[0].lessons[courses()[0].at].passed,"bad answer accepted");}
   for(const t of u.body.tasks.slice(0,2)){
    $("courseAnswer").value=t.answer;await step("check");await step("next");
   }
  }
  await step("test");
  const items=courses()[0].paper.items;
  document.querySelectorAll("[data-final]").forEach((el,j)=>{el.value=items[j].answer;el.dispatchEvent(new Event("input",{bubbles:true}));});
  await step("submit");ok(courses()[0].paper.score===items.length,"final assessment");
  showTab("vault");ok($("courseLibrary").textContent.includes(c.title),"library");
 }
 ok(queue().length>=8,"missed question review");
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
 ok(!focusedGoal({name:"Scope",goal:"Do lots of things ".repeat(10),mode:"formal"}),"reject overloaded objective");
 ok(localMatch("A(m, r)","A(m,r)")&&!localMatch("A(r, m)","A(m,r)"),"argument order");
 const u=sampleCourse(1).lessons[0],body={...u.body,sections:[{title:"Start",text:"Example"},{title:"Next",text:"Reason"}],tasks:u.body.tasks.slice(0,2).map((x,i)=>({...x,covers:[i+1]}))};u.concepts=["Likelihood","Base rate"];
 findEvidence=async()=>[];youtubePage=async()=>[];
 ai=async p=>p.startsWith("Plan a")?{lessons:[u]}:p.startsWith("As a researcher")?{steps:["x"]}:p.startsWith("Teach one")?body:p.startsWith("Independently")?{safe:true,lesson:body,solutions:["a","b"]}:{pass:true,feedback:"good"};
 const c=await designCourse("Bayes","maths",true);
 await teachCourse(c,c.lessons[0],{});c.lessons[0].phase=1;
 ok((await assessStep(c,c.lessons[0],"test")).pass,"ai course");
 ok((await backupBundle()).prism_guided_v3.length===6,"backup");
 ok(examSample("a".repeat(40000)+"tail").endsWith("tail"),"end of lesson");
 ok(Object.keys(paths).every(k=>teachingExamples[k].path.length>=4&&exampleBrief(k,"exam").includes(teachingExamples[k].exam)),"all six exemplars");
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
 const old=courses()[0];await step("replan");
 ok(courses()[0].id!==old.id&&courses().some(item=>item.id===old.id),"regeneration keeps prior work");
 let attempt=0;
 ai=async p=>++attempt===1?{lessons:Array(3).fill(planned().lessons[0])}:planned();
 await designCourse("Example","maths",false);ok(attempt===2,"duplicate plan repair");
 S.ai.reader=true;
 youtubePage=async()=>[videoItem("abcdefghijk","Bayes lecture","Instructor","YouTube",{secs:500,score:4})];
 findEvidence=async()=>[{label:"Bayes research",url:"https://doi.org/10.1234/example",text:"Abstract"},{label:"Other",url:"javascript:bad",text:"Ignore"}];
 ai=async p=>{requests.push(p);return p.startsWith("As a researcher")?{steps:["x"]}:p.startsWith("Teach one")?body:{safe:true,lesson:body,solutions:["a","b"]};};
 for(const mode of Object.keys(paths)){
  const x={name:"Probability",mode,concepts:u.concepts,goal:"Compute a probability"};
  const example={title:"Bayes",level:"beginner",discipline:"maths",at:0,pace:tempoDefaults(),lessons:[x]};
  await teachCourse(example,x,{});
  ok(requests.at(-2).includes(teachingExamples[mode].worked)&&requests.at(-1).includes(teachingExamples[mode].guided),"example routing "+mode);
  const links=furtherStudy(example,x);
  ok(links.includes("youtube.com/watch?v=abcdefghijk")&&links.includes("https://doi.org/10.1234/example")&&!links.includes("javascript:bad"),"video and reading links");
 }
 c.at=0;c.lessons[0].reading=["Legacy source"];rememberCourse(c);showTab("guided");
 ok($("lessonLinks").querySelector('a[href*="youtube.com/results"]')&&$("lessonLinks").innerHTML.includes("Legacy%20source"),"saved lessons have fallback links");
 youtubePage=async()=>{throw Error("offline")};
 await actions["refresh-reading"]($("lessonLinks").querySelector("button"));
 ok($("lessonLinks").querySelector("button")&&!$("lessonLinks").querySelector("button").disabled&&$("lessonLinks").textContent.includes("Bayes research"),"failed video search leaves reading working");
 const pair=(a,b)=>({...body,tasks:[{question:a,answer:"X",reason:"why"},{question:b,answer:"Y",reason:"why"}]});
 ok(focusedLesson(pair("Read ∀x P(x)","Read ∃x P(x)")),"distinct logic symbols");
 ok(!focusedLesson(pair("Guided task: Identify the predicate.","Independent task: Identify the predicate?")),"relabeled duplicate");
 ok(draftIssues({...body,example:teachingExamples.formal.worked},"formal").length,"exemplar copied verbatim");
 ok(draftIssues(pair("(a) Calculate x. (b) Explain why.","Find y."),"formal").length,"two-part question");
 const saved=JSON.stringify(courses());
 const trialPrompts=[];
 ai=async p=>{trialPrompts.push(p);return p.startsWith("Plan a")?planned():p.startsWith("As a researcher")?{steps:["x"]}:p.startsWith("Teach one")?body:p.startsWith("Independently")?{safe:true,lesson:body,solutions:["a","b"]}:p.startsWith("Write two short")?{valid:"alternate reply",flawed:"misread the case",error:"wrong inference"}:{pass:!p.includes("misread the case"),feedback:"feedback"};};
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
 const poor={...body,example:"A student arrives on Tuesday and finds the library is closed because of a broken pipe.",sections:[{title:"A",text:"A student arrives on Tuesday and finds the library is closed because of a broken pipe."},{title:"B",text:"In words: A. In words: B. In words: C."}]};
 ok(repetitionFlags(poor).length===2,"repetition detection");
  const cancelled=ai;ai=async p=>{trialStop=true;return cancelled(p)};
 trialSelection=[1,2];trialDeep=false;await runTeachingTrial();
 ok(trialReport.results.length===1&&trialReport.results[0].complete,"stop after current topic");
 ok(JSON.stringify(courses())===saved,"diagnostic changed library");
 ok(lessonIssues({...body,tasks:body.tasks.map(t=>({...t,covers:[1]}))},u,tempoDefaults(),u.concepts).length>0,"missing assessed concept");
 const adjust=(id,v)=>{$(id).value=String(v);$(id).dispatchEvent(new Event("change",{bubbles:true}));};
 for(const [breadth,questions,demand] of [[3,1,"synthesise"],[1,3,"apply"],[2,2,"analyse"]]){
  openSettings("study");ok(!$("studyLevel").closest("[data-s]").hidden,"settings visible");
  adjust("studyLevel","advanced");adjust("studyBreadth",breadth);adjust("studyChecks",questions);adjust("studyDemand",demand);$("setDlg").close();
  ok(load("prism_ai",{}).guidedStudy.breadth===breadth&&tempoDefaults().questions===questions,"settings saved");
  const concepts=Array.from({length:breadth},(_,i)=>"Concept "+(i+1)),tasks=Array.from({length:questions},(_,i)=>({...body.tasks[0],question:"Case "+i,covers:concepts.map((_,i)=>i+1)}));
  const lesson={...body,tasks},prompts=[];
  ai=async p=>{prompts.push(p);return p.startsWith("Plan a")?{lessons:[{...u,concepts}]}:p.startsWith("As a researcher")?{steps:["x"]}:p.startsWith("Teach one")?lesson:p.startsWith("Independently")?{safe:true,lesson,solutions:tasks.map(t=>t.answer)}:{pass:true,feedback:"good"};};
  const trial=await designCourse("Density","maths",true);
  await teachCourse(trial,trial.lessons[0],{});
  ok(prompts[0].includes("advanced")&&prompts[2].includes("exactly "+questions+" fresh")&&prompts[2].includes(demandRules[demand])&&!prompts[0].includes("simplest concrete"),"level and difficulty routing");
  rememberCourse(trial);courseScreen="resume";showTab("guided");
  ok($("guidedView").textContent.includes("Lesson coverage"),"coverage visible");
  await step("try");
  for(let k=0;k<questions;k++){
   ok(courses()[0].lessons[0].phase===k+1,"question position");$("courseAnswer").value="test";await step("check");await step("next");
  }
  ok(courses()[0].lessons[0].done,"question gate");
 }
 showTab("workbench");showTab("practice");showTab("queue");showTab("today");
}
const script=html.replace('DB_NAME = "prism"','DB_NAME = "prism-smoke-'+Date.now()+'"').replace(/<link[^>]+>/g,"").replace("<script>",'<pre id="report">WAIT</pre><script>window.onerror=(m,s,l)=>document.getElementById("report").textContent="ERROR "+m+" "+l;').replace("</script>",'\nwindow.addEventListener("prismready",async()=>{try{await ('+smoke.toString()+')();$("report").textContent="PASS";}catch(e){$("report").textContent="FAIL "+e.stack;}});</script>');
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