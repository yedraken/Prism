const generationModes={fast:"Fast",balanced:"Balanced",academic:"Academic"};
const modeHints={fast:"Shorter lessons and the quickest wait. Every lesson is still checked. 2 AI calls each.",balanced:"Full lessons with written checks. Checking starts while the lesson is still being written. 4 AI calls each.",academic:"Deeper lessons on your stronger model, with claims compared against the best evidence. Slower. 4 AI calls each."};
$("guidedView").addEventListener("change",e=>{if(e.target.id==="generationMode")$("modeHint").textContent=modeHints[e.target.value];});
function studySetup(){
 const pref=load("prism_learning_options",{});
 return `<details class="item"><summary>More options</summary><div class="stack">
 <label class="field">Writing<select id="generationMode">${Object.entries(generationModes).map(([k,v])=>`<option value="${k}" ${k===(pref.mode||"balanced")?"selected":""}>${v}</option>`).join("")}</select></label>
 <p class="small muted" id="modeHint">${modeHints[pref.mode]||modeHints.balanced}</p>
 <label class="field">Earlier material in practice<select id="mixShare">${[null,0,20,30,40,50].map(x=>`<option value="${x??""}" ${pref.cumulative===x?"selected":""}>${x===null?"Adaptive · 20–40%":x+"%"}</option>`).join("")}</select></label>
 <label class="field">Follow a syllabus or contents page<textarea id="outlineText" rows="4" maxlength="16000" placeholder="Paste it here, or choose a text file below"></textarea></label>
 <input aria-label="Import text syllabus" type="file" id="outlineFile" accept=".txt,.md,.csv,text/plain">
 <label class="field">Your price per million tokens, for cost estimates<input type="number" id="tokenRate" min="0" step="0.01" inputmode="decimal" placeholder="Optional" value="${Number(pref.rate)||""}"></label></div></details>`;
}
$("guidedView").addEventListener("change",async e=>{
 if(e.target.id!=="outlineFile")return;
 const f=e.target.files[0],box=$("outlineText");if(!f)return;
 try{
  if(f.size>64000)throw Error("Use a shorter text file.");
  const raw=await f.text();if(raw.length>16000||raw.includes("\0"))throw Error("Use plain text up to 16,000 characters.");
  box.value=raw;
 }catch(err){toast(err.message,true);}
});
function readOptions(){
 const mode=$("generationMode")?.value||"balanced",mix=$("mixShare")?.value||"";
 const options={mode,cumulative:mix===""?null:Number(mix),rate:Math.max(0,Number($("tokenRate")?.value)||0),checkFirst:!!$("checkFirst")?.checked};
 save("prism_learning_options",options);
 return {...options,outline:$("outlineText")?.value.trim()||""};
}
function generationEstimate(c){
 const calls=c.mode==="fast"?2:4,log=load("prism_calls",[]).filter(x=>x.ms>0&&x.inTok&&x.outTok).slice(0,30);
 const mean=fn=>log.reduce((a,x)=>a+fn(x),0)/log.length;
 const history=c.lessons.map(u=>u.body?.timing).filter(t=>t&&t.mode===(c.mode||"balanced")&&t.provider===S.ai.active&&t.ready>0&&!t.background).slice(-9).sort((a,b)=>a.ready-b.ready);
 const median=history[Math.floor(history.length/2)];
 const seconds=median?Math.ceil(median.ready/1000):0;
 const price=log.length&&c.rate?mean(x=>x.inTok+x.outTok)*calls*c.rate/1e6:0;
 return `<small>${generationModes[c.mode]||"Balanced"} · ${calls} calls per lecture before retries${seconds?" · "+seconds+" s typical wait ("+history.length+" recent lectures in this mode)":""}${price?" · estimated cost "+price.toFixed(4)+" at your rate":""}</small>`;
}
function courseSpeed(c){
 if(prepJob?.course===c.id)return "<small>Preparation in progress · speed settings available after it finishes.</small>";
 return `<details class="item"><summary>Generation speed · ${generationModes[c.mode]||"Balanced"}</summary>
 <div class="stack"><p>Choose how Prism writes future lectures in this course. Saved lectures and scores stay as they are.</p>
 <div class="row">${Object.entries(generationModes).map(([id,label])=>courseButton("speed",label,id===(c.mode||"balanced"),id)).join("")}</div>
 <small>Fast uses a brief lecture and local questions. DeepSeek skips extra thinking for writing. Balanced prepares written checks alongside review. Academic gives research more time and uses the stronger model. All three include review.</small>
 ${generationEstimate(c)}</div></details>`;
}
function draftStream(button){
 let last=0;
 return (text,force=false)=>{
  if(!button.isConnected||S.tab!=="guided"||!force&&Date.now()-last<220)return;
  last=Date.now();
  let box=$("guidedPreview");
  if(!box){box=document.createElement("div");box.id="guidedPreview";button.insertAdjacentElement("afterend",box);}
  const headings=liveFields(text,"heading");
  box.innerHTML=`<p class="small">Draft · awaiting review</p>${lessonText(liveFields(text,"overview")[0]||"")}${liveFields(text,"teaching").map((p,i)=>`<h3>${esc(headings[i]||"")}</h3>${lessonText(p)}`).join("")}`;
 };
}
const researchMemo=new Map();
async function readingCache(c,u,force){
 const key=JSON.stringify([c.discipline,c.title,u.name,u.searchTerms,paceFor(c,u).level||c.level,c.mode]);
 const hit=researchMemo.get(key);
 if(!force&&hit&&Date.now()-hit.at<3600000)return hit.refs;
 const refs=await lectureResearch(c,u);
 if(refs.length){
  if(researchMemo.size>=15)researchMemo.delete(researchMemo.keys().next().value);
  researchMemo.set(key,{at:Date.now(),refs});
 }
 return refs;
}
let prepJob=null;
function prepActive(c,u){
 return !!u&&!!(prepJob?.course===c?.id&&prepJob?.pending.has(u?.skills?.[0]?.id));
}
function updatePrep(){
 const panel=$("aheadPanel");
 if(!panel||S.tab!=="guided")return;
 const [active,current]=currentUnit();
 if(current?.body)panel.outerHTML=prepareControls(active,current);
}
function prepareControls(c,u){
 if(u.phase||u.body.blocked)return "";
 const next=c.lessons[c.at+1],active=prepJob?.course===c.id,canNext=next&&!next.body&&!next.entry&&next.skills?.length;
 return `<details id="aheadPanel" class="item" ${active||$("aheadPanel")?.open?"open":""}><summary>Prepare while I read</summary>
 ${canNext?courseSpeed(c):""}<p class="small">${S.ai.ahead===false?"Starts only when you choose.":"PRISM writes your practice once you're half way through, and the next lesson during your last practice question. You can start either now."} Keep PRISM open. Preparing the next lecture uses your course settings and skips its starting check.</p>
 <div class="row">${prepJob?esc("Preparing "+[...prepJob.pending.values()].join(" and ")+"…"):`${u.body.tasks.length?"Practice ready":'<button class="btn" data-act="prepare-ahead" data-kind="tasks">Prepare practice · 3–6 calls</button>'}
 ${canNext&&!u.body.tasks.length?`<button class="btn primary" data-act="prepare-ahead" data-kind="both">Prepare both in parallel · ${c.mode==="fast"?"5–8":"6–9"} calls</button>`:""}
 ${canNext?`<button class="btn" data-act="prepare-ahead" data-kind="next">Prepare next lecture · ${c.mode==="fast"?2:3} calls</button>`:""}`}</div></details>`;
}
actions["prepare-ahead"]=el=>busy(el,"Preparing…",()=>prepareAhead(el.dataset.kind==="both"?["tasks","next"]:[el.dataset.kind]));
async function prepareAhead(kinds,quiet=false){
 if(courseWorking||prepJob||trialBusy||comparisonBusy)return;
 const [course,here]=currentUnit(),next=course?.lessons[course.at+1];
 if(!here?.body||here.body.blocked||here.phase&&!quiet)return;
 const work=[];
 if(kinds.includes("tasks")&&!here.body.tasks.length)work.push([course.at,"practice"]);
 if(kinds.includes("next")&&next&&!next.body&&!next.entry)work.push([course.at+1,"next lecture"]);
 if(!work.length)return;
 let finished;const job=prepJob={course:course.id,done:new Promise(r=>{finished=r;}),pending:new Map(work.map(([i,label])=>[course.lessons[i].skills[0].id,label]))};
 updatePrep();
 try{
  const results=await Promise.allSettled(work.map(async([i,label])=>{
   const c=JSON.parse(JSON.stringify(course)),u=c.lessons[i],id=u.skills[0].id;
   const base=JSON.stringify(u),stamp=u.body?.why,generation=u.body?.generation;
   try{
    const practice=label==="practice";
    if(practice)await preparePractice(c,u,{},true);
    else{
     // The lesson before is nearly finished, so it counts as done here, with the misses so far. That sets the support this one gives.
     const last=c.lessons[i-1];if(quiet&&last.phase){last.done=true;last.attempts=(last.attempts||0)+last.body.tasks.length-(last.phase-1);}
     c.at=i;u.basis="Prepared ahead · course settings";await teachCourse(c,u,reporter(x=>{if(x.note)return;Object.assign(job,x);if(x.whole||Date.now()-(job.drawn||0)>220){job.drawn=Date.now();aheadDraw();}}),null,true);
    }
    while(courseWorking&&!job.awaited)await new Promise(resolve=>setTimeout(resolve,120));
    const list=savedCourses().map(mapSkills),now=list.find(x=>x.id===c.id),target=now?.lessons[i];
    if(!target||target.skills?.[0]?.id!==id||target.name!==u.name)throw Error("Course changed. Preparation discarded.");
    if(practice){
     if(target.phase||target.body?.generation!==generation||target.body?.why!==stamp||target.body.tasks.length)return;
     target.body.tasks=u.body.tasks;target.mixed=u.mixed;
    }else{
     if(JSON.stringify(target)!==base)throw Error("Next lecture changed. Your edits were kept.");
     Object.assign(target,u);
    }
    now.rev=(now.rev||0)+1;now.edited=Date.now();
    if(!saveCourses(list))throw Error("Unable to save prepared material.");
    return practice?"Practice ready":u.body.blocked?"Next draft needs review":"Next lecture ready";
   }finally{job.pending.delete(id);if(job.pending.size)updatePrep();}
  }));
  if(!quiet)toast(results.map((x,i)=>x.status==="fulfilled"?x.value:"Could not prepare "+work[i][1]+" · "+x.reason.message).filter(Boolean).join(" · "),results.some(x=>x.status==="rejected"));
 }finally{
  const [c,u]=currentUnit(),waiting=!!$("aheadDraft")&&prepActive(c,u)||work.some(([i])=>c?.id===course.id&&i===c.at&&!!$("aheadDraft")),place=waiting?readingPlace():null;
  if(prepJob===job)prepJob=null;finished();updatePrep();
  if(waiting&&!courseWorking&&S.tab==="guided"){guidedRender();returnTo(place);}
 }
}
