// Active time is estimated in short intervals, only following interaction.
const activityKey="prism_activity";
let lastStudyInput=0,lastTick=Date.now(),statsRange=7;
function trackStudy(now=Date.now()){
 const start=Math.max(lastTick,now-30000),end=Math.min(now,lastStudyInput+90000);
 lastTick=now;
 if(end<=start||document.hidden||!window.prismReady||document.querySelector("dialog[open]"))return;
 const rows=load(activityKey,[]),day=new Date(now).toDateString();
 let device=load("prism_activity_device","");
 if(!device){device=uid();save("prism_activity_device",device);}
 const id=device+"-"+day;
 let row=rows.find(r=>r.id===id);
 if(!row){row={id,at:now,ms:0,rev:0};rows.push(row);}
 row.ms+=end-start;row.at=now;row.rev++;
 save(activityKey,rows.filter(r=>r.at>now-366*DAY));
}
for(const name of ["pointerdown","keydown","wheel","touchmove"])document.addEventListener(name,()=>{
 const studying=["ask","guided","queue","exam","workbench","practice","socratic","workout"].includes(S.tab)||S.tab==="today"&&$("focusPanel");
 if(!studying||document.hidden||document.querySelector("dialog[open]"))return;
 const now=Date.now();if(now-lastStudyInput>90000)lastTick=now;lastStudyInput=now;
},{passive:true});
setInterval(trackStudy,15000);
document.addEventListener("visibilitychange",()=>{lastTick=Date.now();lastStudyInput=0;});
function studySummary(days,now=Date.now()){
 const day=new Date(now);day.setHours(0,0,0,0);day.setDate(day.getDate()-days+1);
 const start=+day,rows=new Map();
 for(let i=0;i<days;i++){
  rows.set(day.toDateString(),{date:+day,ms:0,reviews:0,events:0});day.setDate(day.getDate()+1);
 }
 const entry=at=>at>=start&&at<=now?rows.get(new Date(at).toDateString()):null;
 for(const r of load(activityKey,[])){const row=entry(r.at);if(row)row.ms+=r.ms;}
 const reviews=load("prism_revlog",[]).filter(r=>entry(r.at));
 for(const r of reviews)entry(r.at).reviews++;
 const delayed=reviews.filter(x=>x.e>=1);
 const exams=load("prism_exams",[]).filter(x=>entry(x.date)&&Number.isFinite(x.percent));
 for(const x of exams)entry(x.date).events++;
 const courseStats=courses().map(c=>{
  const skills=c.lessons.flatMap(u=>u.skills||[]);
  const completed=c.lessons.filter(u=>entry(u.completedAt));
  for(const u of completed)entry(u.completedAt).events++;
  const independent=[];
  for(const skill of skills)for(const h of skill.history||[]){
   const row=entry(h.at);if(!row)continue;
   row.events++;if(h.independent)independent.push(h);
  }
  return {name:c.title,total:skills.length,mastered:skills.filter(s=>skillStage(s)==="Mastered").length,
   gaps:skills.filter(s=>s.gap&&!s.gap.resolved).map(s=>s.name),finished:completed.length,independent,
   demonstrated:skills.filter(s=>s.history?.some(h=>h.pass&&h.independent&&h.level>=3)).length};
 });
 const dates=[...rows.values()],active=dates.filter(x=>x.ms||x.events||x.reviews);
 return {dates,active:active.length,ms:dates.reduce((a,b)=>a+b.ms,0),reviews:reviews.length,
  delayed:delayed.length,retained:delayed.filter(r=>r.g>=3).length,exams,courseStats,
  completed:courseStats.reduce((a,b)=>a+b.finished,0),skills:courseStats.flatMap(x=>x.independent)};
}
function statsContent(days){
 const s=studySummary(days),peak=Math.max(1,...s.dates.map(d=>d.ms)),ratio=(n,d)=>d?Math.round(n*100/d)+"% · "+n+"/"+d:"No attempts yet";
 const minutes=ms=>ms&&ms<60000?"<1":Math.round(ms/60000);
 const metric=(label,value)=>`<div class="item"><small>${label}</small><h3>${esc(String(value))}</h3></div>`;
 const avg=s.exams.length?Math.round(s.exams.reduce((a,x)=>a+x.percent,0)/s.exams.length)+"%":"No exams yet";
 return `<div class="spread"><h2>Study stats</h2><button class="btn" data-act="stats-close">Close</button></div>
 <div class="row">${[7,30,90].map(n=>`<button class="btn ${n===days?"primary":""}" aria-pressed="${n===days}" data-act="stats-range" data-days="${n}">${n} days</button>`).join("")}</div>
 <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
 ${metric("Active minutes",minutes(s.ms))}${metric("Days studied",s.active+" / "+days)}
 ${metric("Lectures completed",s.completed)}${metric("Card reviews",s.reviews)}</div>
 <strong>Daily study time</strong>
 <div style="display:flex;align-items:end;height:76px;gap:2px" role="img" aria-label="Minutes of active study each day">${s.dates.map(d=>`<span title="${esc(new Date(d.date).toLocaleDateString())} · ${esc(String(minutes(d.ms)))} min" style="flex:1;background:var(--hue,currentColor);border-radius:3px;opacity:${d.ms?1:0.15};height:${Math.max(3,d.ms/peak*100)}%"></span>`).join("")}</div>
 <div class="spread small"><span>${new Date(s.dates[0].date).toLocaleDateString()}</span><span>Today</span></div>
 <details><summary>Daily breakdown</summary>${s.dates.slice().reverse().map(d=>`<p class="small">${new Date(d.date).toLocaleDateString()} · ${esc(String(minutes(d.ms)))} min · ${d.reviews} reviews</p>`).join("")}</details>
 <h3>What you retained</h3>
 ${metric("Delayed recall",ratio(s.retained,s.delayed))}<small>Good or Easy on cards reviewed at least a day after a previous review. First attempts are excluded.</small>
 ${metric("Independent skill checks passed",ratio(s.skills.filter(h=>h.pass).length,s.skills.length))}
 <small>Counts each assessed skill, including exam skills. Self-ratings and assisted retries are excluded.</small>
 ${metric("Average exam score · "+s.exams.length+" papers",avg)}
 <h3>Current course progress · all time</h3>
 ${s.courseStats.map(c=>`<div class="item stack"><strong>${esc(c.name)}</strong><progress max="${Math.max(1,c.total)}" value="${c.mastered}"></progress>
 <small>${c.mastered} of ${c.total} mastered · ${c.demonstrated} applied independently</small>
 ${c.gaps.length?`<details><summary>${c.gaps.length} skills to revisit</summary>${c.gaps.map(x=>`<p>${esc(x)}</p>`).join("")}</details>`:""}</div>`).join("")||"Start a course to see your skills here."}
 <small>Time and lecture completion tracking begin with this update. Time is estimated from interaction and pauses after 90 seconds of inactivity. Older results use available saved history.</small>`;
}
actions["study-stats"]=()=>{
 trackStudy();lastStudyInput=0;
 const d=document.createElement("dialog");d.id="studyStats";d.style.cssText="width:min(620px,calc(100vw - 20px));max-height:90dvh;overflow:auto";
 d.innerHTML=`<div class="stack">${statsContent(statsRange)}</div>`;
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
};
actions["stats-range"]=el=>{statsRange=+el.dataset.days;$("studyStats").firstElementChild.innerHTML=statsContent(statsRange);};
actions["stats-close"]=()=>$("studyStats").close();
