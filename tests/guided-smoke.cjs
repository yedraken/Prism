const fs=require("node:fs");
const html=fs.readFileSync(process.argv[2]||"app/src/main/assets/index.html","utf8");
async function smoke(){
 if(!storeOk)throw Error("Use an isolated browser with IndexedDB enabled.");
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const step=async (name,i="")=>{const b=document.querySelector('[data-step="'+name+'"][data-index="'+i+'"]');ok(b,"Missing "+name+" "+i);b.click();for(let k=0;k<20;k++)await Promise.resolve();};
 ok(document.querySelectorAll(".tabs .tab").length===4,"navigation");
 showTab("today");
 for(let i=0;i<5;i++){
  showTab("guided");if(i)await step("new");await step("sample",i);
  const c=courses()[0];ok(c.local&&c.lessons.length===(i?1:8),"course size");
  for(const u of c.lessons){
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
 const u=sampleCourse(1).lessons[0],body={...u.body,tasks:u.body.tasks.slice(0,2)};
 findEvidence=async()=>[];
 ai=async p=>p.startsWith("Plan a")?{lessons:[u]}:p.startsWith("As a researcher")?{steps:["x"]}:p.startsWith("Teach one")?body:p.startsWith("Independently")?{safe:true,lesson:body,solutions:["a","b"]}:{pass:true,feedback:"good"};
 const c=await designCourse("Bayes","maths",true);
 await teachCourse(c,c.lessons[0],{});c.lessons[0].phase=1;
 ok((await assessStep(c,c.lessons[0],"test")).pass,"ai course");
 ok((await backupBundle()).prism_guided_v3.length===5,"backup");
 ok(examSample("a".repeat(40000)+"tail").endsWith("tail"),"end of lesson");
 showTab("workbench");showTab("practice");showTab("queue");showTab("today");
}
const script=html.replace('DB_NAME = "prism"','DB_NAME = "prism-smoke-'+Date.now()+'"').replace(/<link[^>]+>/g,"").replace("<script>",'<pre id="report">WAIT</pre><script>window.onerror=(m,s,l)=>document.getElementById("report").textContent="ERROR "+m+" "+l;').replace("</script>",'\nwindow.addEventListener("prismready",async()=>{try{await ('+smoke.toString()+')();$("report").textContent="PASS";}catch(e){$("report").textContent="FAIL "+e.stack;}});</script>');
const http=require('node:http'),cp=require("node:child_process"),path=require("node:path"),os=require("node:os");
const profile=fs.mkdtempSync(path.join(os.tmpdir(),"prism-smoke-"));
let child;
const server=http.createServer((req,res)=>{
 if(req.url.startsWith("/report?")){
   res.end("ok");
   const result=decodeURIComponent(req.url.slice(8));
   console.log(result);
   stop(result==="PASS"?0:1);
 }else if(req.url==="/"){
   res.setHeader("Content-Type","text/html; charset=utf-8");
   res.end(script.replace('<pre id="report">WAIT</pre>', '<pre id="report">WAIT</pre><script>new MutationObserver(()=>fetch("/report?"+encodeURIComponent(document.getElementById("report").textContent))).observe(document.getElementById("report"),{childList:true});</script>'));
 }else{res.writeHead(404);res.end();}
});
const timeout=setTimeout(()=>{console.error("Smoke test timed out");stop(1)},20000);
function stop(code){
 clearTimeout(timeout);server.close();server.closeAllConnections();child?.kill();process.exitCode=code;
}
server.listen(0,"127.0.0.1",()=>{
 child=cp.spawn(process.env.BROWSER||"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",["--headless=new","--disable-background-networking","--no-first-run","--disable-gpu","--user-data-dir="+profile,"http://127.0.0.1:"+server.address().port+"/"],{windowsHide:true,stdio:"ignore"});
 child.on("error",e=>{console.error(e);stop(1)});
});