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
 const studying=["ask","guided","queue","deep","workbench","practice","workout"].includes(S.tab)||S.tab==="today"&&$("focusPanel");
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
 const deep=deeps().filter(x=>x.doneAt&&entry(x.doneAt));
 for(const x of deep)entry(x.doneAt).events++;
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
  delayed:delayed.length,retained:delayed.filter(r=>r.g>=3).length,deep:deep.length,courseStats,
  completed:courseStats.reduce((a,b)=>a+b.finished,0),skills:courseStats.flatMap(x=>x.independent)};
}
const minutesOf=ms=>ms&&ms<60000?"<1":Math.round(ms/60000);
/* Skills to work on, weakest first, and the ones you've lately shown you have. */
function skillPicture(since){
 const weak=[],won=[];
 for(const c of courses())c.lessons.forEach((u,i)=>{for(const s of u.skills||[]){
  if(!s.history?.length)continue;const gap=s.gap&&!s.gap.resolved,score=skillScore(s);
  if((gap||score<3)&&u.body&&!u.body.blocked)weak.push({c,i,s,rank:(gap?10:0)+5-score});
  const h=s.history.findLast(h=>h.pass&&h.independent&&h.at>=since);if(h&&!gap)won.push({s,at:h.at});
 }});
 return {weak:weak.sort((a,b)=>b.rank-a.rank).slice(0,3),won:won.sort((a,b)=>b.at-a.at).slice(0,3)};
}
/* How fast it would go without reviews. Drag along the line to read any day. */
function fadeChart(fade){
 const n=fade.length-1,x=d=>8+d/n*304,y=v=>10+(100-v)*.9,line=fade.map((v,d)=>`${d?"L":"M"}${x(d).toFixed(1)} ${y(v).toFixed(1)}`).join("");
 return `<div class="st-fade" data-fade="${fade.join()}"><svg viewBox="0 0 320 122" role="img" aria-label="Without reviews, from ${fade[0]}% remembered today to ${fade[n]}% in ${n} days"><path class="grid" d="M8 10H312M8 55H312M8 100H312"/><path class="area" d="${line}L312 100L8 100Z"/><path class="line" d="${line}"/><circle class="dot" cx="${x(0)}" cy="${y(fade[0])}" r="5"/><text x="8" y="117">Today</text><text x="312" y="117" text-anchor="end">${n} days</text></svg>
 <p class="small" data-fade-say role="status">In ${n} days, about <b>${fade[n]}%</b>, if you reviewed nothing.</p></div>`;
}
/* Study time: a bar a day for a week, a calendar for longer. Tap a day for what you did. */
function studyDaysChart(s,days){
 const peak=Math.max(1,...s.dates.map(d=>d.ms)),did=d=>d.ms||d.reviews||d.events,name=d=>new Date(d.date).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"});
 const say=d=>`${name(d)}: ${did(d)?[d.ms&&minutesOf(d.ms)+" min",d.reviews&&d.reviews+(d.reviews===1?" card":" cards")].filter(Boolean).join(", ")||"a little study":"a day off"}`;
 const cell=(d,i,inner)=>`<button type="button" data-act="stats-day" data-say="${esc(say(d))}" aria-label="${esc(say(d))}" class="${i===s.dates.length-1?"today":""}">${inner}</button>`;
 if(days===7)return `<div class="st-week">${s.dates.map((d,i)=>cell(d,i,`<span class="bar"><i style="height:${did(d)?Math.max(7,d.ms/peak*100):0}%"></i></span><small>${new Date(d.date).toLocaleDateString(undefined,{weekday:"narrow"})}</small>`)).join("")}</div>`;
 const level=d=>!did(d)?0:Math.max(1,Math.min(4,Math.ceil(d.ms/peak*4))),lead=(new Date(s.dates[0].date).getDay()+6)%7;
 return `<div class="st-cal${days>30?" long":""}">${days===30?["M","T","W","T","F","S","S"].map(x=>`<small aria-hidden="true">${x}</small>`).join(""):""}${"<span></span>".repeat(lead)}${s.dates.map((d,i)=>cell(d,i,`<i class="l${level(d)}">${days>30?"":new Date(d.date).getDate()}</i>`)).join("")}</div><p class="st-key small muted">Less ${[0,1,2,3,4].map(n=>`<i class="l${n}"></i>`).join("")} More</p>`;
}
function statsContent(days){
 const now=Date.now(),s=studySummary(days,now),before=studySummary(days,s.dates[0].date-1),cards=queue(),log=load("prism_revlog",[]),mem=memoryNow(cards,now),fade=memoryFade(cards,30,now),due=dueAhead(cards,7,now),best=memoryBest(log,cards),sure=sureness(log),pic=skillPicture(s.dates[0].date);
 const mastered=s.courseStats.reduce((a,c)=>a+c.mastered,0),story=statsStory({mem,minutes:s.ms/60000,before:before.ms/60000,mastered,cards:cards.length}),t=rewardsOn()?rewardState():null;
 const go=due[0].n?`<button type="button" class="btn primary big" data-act="stats-review">Review ${due[0].n} card${due[0].n===1?"":"s"} now</button>`:pic.weak[0]?`<button type="button" class="btn primary big" data-act="study-gap" data-course="${esc(pic.weak[0].c.id)}" data-at="${pic.weak[0].i}">Go back to ${esc(pic.weak[0].s.name)}</button>`:"";
 const diff=(a,b,unit)=>!a&&!b?"":!b?"":a===b?"Same as before":`${a>b?"Up":"Down"} ${Math.abs(a-b)}${unit} on the ${days} days before`;
 const fact=(value,label,note="")=>`<div class="st-fact"><b>${value}</b><span>${label}</span>${note?`<small>${note}</small>`:""}</div>`;
 const rate=s.delayed?Math.round(s.retained*100/s.delayed):null,tests=s.skills.length,passed=s.skills.filter(h=>h.pass).length,peak=Math.max(1,...due.map(d=>d.n));
 return `<div class="spread st-top"><h2>How you're doing</h2><button class="btn" data-act="stats-close">Close</button></div>
 <section class="st-hero"><b>${story.big}</b><p>${esc(story.line)}</p>${go}</section>
 ${t?`<section class="stack"><div class="st-rank"><span class="reward-streak${t.streak.now?" on":""}">${flame}<b>${t.streak.n}</b><small>day${t.streak.n===1?"":"s"}</small></span><div><b>Level ${t.level.n} · ${t.level.name}</b><progress max="${t.level.of}" value="${t.level.at}" aria-label="Progress to the next level"></progress><small>${t.xp.toLocaleString()} points · ${t.level.of-t.level.at} to level ${t.level.n+1}${t.streak.rests?" · rest day used":""}</small></div></div></section>`:""}
 <div class="seg three" role="group" aria-label="Period">${[7,30,90].map(n=>`<button aria-pressed="${n===days}" data-act="stats-range" data-days="${n}">${n} days</button>`).join("")}</div>
 <section class="stack"><h3>Your study days</h3>${studyDaysChart(s,days)}<p class="small" data-day-say role="status">Tap a day to see what you did.</p>
 <div class="st-facts">${fact(minutesOf(s.ms)+" min","studying",diff(Math.round(s.ms/60000),Math.round(before.ms/60000)," min"))}${fact(`${s.active} of ${days}`,"days",s.active?"":"Any day is a good one to start")}${fact(s.reviews,"cards reviewed",diff(s.reviews,before.reviews,""))}${fact(s.completed,`lesson${s.completed===1?"":"s"} finished`,s.deep?`${s.deep} problem${s.deep===1?"":"s"} taken apart`:"")}</div></section>
 ${fade.length?`<section class="stack"><h3>How it fades without reviews</h3>${fadeChart(fade)}<small class="muted">An estimate from how you've done on ${mem.of} card${mem.of===1?"":"s"}. Reviewing on time keeps you near the top of the line.</small></section>`:""}
 <section class="stack"><h3>What stuck</h3>
 ${rate===null?`<p class="small muted">Review a card a day or more after its last review, and this shows how much you kept.</p>`:`<div class="st-bar"><span class="spread"><span>Remembered after a day or more</span><b>${rate}%</b></span><progress max="100" value="${rate}" aria-label="Remembered"></progress><small class="muted">${s.retained} of ${s.delayed} cards</small></div>`}
 ${tests?`<div class="st-bar"><span class="spread"><span>Practice passed on your own</span><b>${Math.round(passed*100/tests)}%</b></span><progress max="100" value="${passed*100/tests}" aria-label="Passed"></progress><small class="muted">${passed} of ${tests} skill checks, without help</small></div>`:""}
 ${best.long?`<div class="st-moment"><small>Your longest memory</small><p>${typeset(recallPair(best.long.card).stem||recallPair(best.long.card).front)}</p><small>You knew it after ${best.long.days} days${best.saved?`. You've also rescued ${best.saved} card${best.saved===1?"":"s"} you'd probably have lost.`:"."}</small></div>`:""}
 ${sure?`<p class="small">When you said you were certain, you were right <b>${sure.right} of ${sure.n}</b> times.${sure.right/sure.n<.8?" Worth a second look before you commit.":" You can trust that feeling."}</p>`:""}</section>
 ${pic.weak.length||pic.won.length?`<section class="stack"><h3>Your skills</h3>${pic.won.length?`<div class="st-list"><small class="muted">Shown lately, on your own</small>${pic.won.map(x=>`<p><span class="use-good" aria-hidden="true">✓</span> ${esc(x.s.name)}</p>`).join("")}</div>`:""}${pic.weak.length?`<div class="st-list"><small class="muted">Worth another go</small>${pic.weak.map(x=>`<div class="spread"><span class="grow">${esc(x.s.name)}<small class="muted">${esc(x.c.title)}</small></span><button type="button" class="btn" data-act="study-gap" data-course="${esc(x.c.id)}" data-at="${x.i}">Practise</button></div>`).join("")}</div>`:""}</section>`:""}
 ${cards.length?`<section class="stack"><h3>Coming up</h3><div class="st-due">${due.map((d,i)=>`<div><b>${d.n||""}</b><span class="bar"><i style="height:${d.n?Math.max(6,d.n/peak*100):0}%"></i></span><small>${i?new Date(d.at).toLocaleDateString(undefined,{weekday:"short"}):"Today"}</small></div>`).join("")}</div><small class="muted">Cards due each day${mem.fresh?`, with ${mem.fresh} you haven't tried yet`:""}.</small></section>`:""}
 ${s.courseStats.length?`<section class="stack"><h3>Courses</h3>${s.courseStats.map(c=>`<div class="st-bar"><span class="spread"><span>${esc(c.name)}</span><b>${c.mastered} of ${c.total}</b></span><progress max="${Math.max(1,c.total)}" value="${c.mastered}" aria-label="Skills mastered"></progress><small class="muted">skills mastered · ${c.demonstrated} used on your own</small></div>`).join("")}</section>`:""}
 ${t?`<section class="stack"><h3>Badges</h3>${badgesHtml(t)}</section>`:""}
 <details><summary>Day by day</summary>${s.dates.slice().reverse().map(d=>`<p class="small">${new Date(d.date).toLocaleDateString()} · ${esc(String(minutesOf(d.ms)))} min · ${d.reviews} reviews</p>`).join("")}</details>
 <details><summary>How this is worked out</summary><p class="small">Time is estimated while you're interacting, and pauses after 90 seconds. “Remembered” counts Good or Easy on cards reviewed at least a day after the last review, so first tries are left out. Skill checks leave out self-ratings and anything you had help with.${t?" Points come from your own activity on each device, and add up when you sync.":""}</p></details>`;
}
actions["study-stats"]=()=>{
 trackStudy();lastStudyInput=0;$("studyStats")?.close();
 const d=document.createElement("dialog");d.id="studyStats";d.innerHTML=`<div class="stats">${statsContent(statsRange)}</div>`;
 d.addEventListener("click",e=>{if(e.target===d||e.target.closest('[data-act="study-gap"],[data-act="stats-review"]'))d.close();}); // Anything that takes you elsewhere closes this first.
 const read=e=>{const box=e.target.closest(".st-fade");if(!box)return;const v=box.dataset.fade.split(",").map(Number),n=v.length-1,r=box.querySelector("svg").getBoundingClientRect(),at=Math.max(0,Math.min(n,Math.round(((e.clientX-r.left)/r.width*320-8)/304*n))),dot=box.querySelector(".dot");dot.setAttribute("cx",8+at/n*304);dot.setAttribute("cy",10+(100-v[at])*.9);box.querySelector("[data-fade-say]").innerHTML=`${at?`In ${at} day${at===1?"":"s"}`:"Today"}, about <b>${v[at]}%</b>${at?", if you reviewed nothing":""}.`;};
 d.addEventListener("pointermove",read);d.addEventListener("pointerdown",read);
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();
};
actions["stats-range"]=el=>{statsRange=+el.dataset.days;const box=$("studyStats"),top=box.scrollTop;box.firstElementChild.innerHTML=statsContent(statsRange);box.scrollTop=top;};
actions["stats-day"]=el=>{const box=$("studyStats");box.querySelectorAll('[data-act="stats-day"]').forEach(x=>x.classList.toggle("on",x===el));box.querySelector("[data-day-say]").textContent=el.dataset.say;};
actions["stats-review"]=()=>{S.revMode=queue().some(c=>isFact(c)&&!c.flagged&&(c.dueAt||0)<=Date.now())?"flash":"long";S.revTopic="";S.deck=null;showTab("queue");window.scrollTo(0,0);};
actions["stats-close"]=()=>$("studyStats").close();
