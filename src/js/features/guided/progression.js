const skillLevels=["Untested","Recall","Explanation","Application","Transfer","Evaluation"];
const interventions={
 unclassified:"Revisit the question and identify the first step that needs correcting.",
 prerequisite:"Rebuild the missing prerequisite with one simpler step.",
 concept:"Use a different analogy and contrast a case with a non-example.",
 calculation:"Show the intermediate calculation and check units or signs.",
 assumption:"Find a counterexample by changing the hidden assumption.",
 confusion:"Contrast the two concepts side by side, then distinguish a fresh pair.",
 inference:"Separate observations from what follows, and identify missing evidence.",
 forgotten:"Retrieve the rule from memory before applying it again.",
 reasoning:"Challenge the reasoning with a case where the shortcut fails."
};
function demonstrated(s){
 return (s.history||[]).reduce((best,x)=>Math.max(best,x.pass&&x.independent?x.level||0:0),0);
}
function traceSkill(skills,kind,pass,note,level,error){
 evidence(skills,kind,pass,note);
 for(const s of skills){
  const event=s.history.at(-1);
  event.independent=["practice","transfer","exam"].includes(kind);
  event.level=Number.isInteger(level)&&level>=1&&level<=5?level:3;
  if(!pass){
   const code=Object.hasOwn(interventions,error)?error:"unclassified";
   event.error=code;
   const prior=s.gap;
   s.gap={code,note:asText(note).slice(0,220),count:prior?.code===code?prior.count+1:1,at:event.at};
  }else if(s.gap&&event.level>=3&&event.independent)s.gap.resolved=event.at;
 }
}
function skillDetail(s){
 const best=demonstrated(s),gap=s.gap;
 return (best?`<p>Highest independent task · ${skillLevels[best]}</p>`:"")+
 (gap?`<p>${gap.resolved?"Recovered":"Review"} · ${esc(gap.code)} × ${gap.count}<br>${esc(gap.note)}<br>${esc(interventions[gap.code]||"")}${gap.delayed?`<br>Delayed check · ${gap.delayed.pass?"recalled":"missed"}`:""}</p>`:"");
}
function earlierTasks(c,u){
 const i=c.lessons.indexOf(u);
 if(i<1||c.cumulative===0||u.bridgeFor)return [];
 const candidates=[];
 const due=new Set(queue().filter(x=>x.courseId===c.id&&x.dueAt<=Date.now()).flatMap(x=>x.skillIds||[]));
 for(const old of c.lessons.slice(0,i)){
  if(!old.done||!old.body||old.body.blocked||old.body.acknowledgedAt)continue;
  for(const t of old.body.tasks||[]){
   if(t.origin||!t.covers?.length)continue;
   const skills=mappedSkills(old,t);
   if(!skills.length)continue;
   const priority=Math.max(...skills.map(s=>(due.has(s.id)?10:0)+(s.gap&&!s.gap.resolved?6:0)+5-(skillScore(s)??3)-(s.history?.filter(x=>x.kind==="recall").length||0)));
   candidates.push({priority,t:{...t,origin:skills.map(s=>s.id),from:old.name}});
  }
 }
 const share=(c.cumulative||[0,20,25,30,35,40][Math.min(i,5)])/100;
 const n=Math.max(1,Math.round(u.body.tasks.length*share/(1-share)));
 const used=new Set();
 return candidates.sort((a,b)=>b.priority-a.priority).filter(({t})=>{
  if(used.has(t.question))return false;used.add(t.question);return true;
 }).slice(0,n).map(x=>x.t);
}
function interleave(c,u){
 if(u.mixed||u.done||!u.body.tasks.length)return;
 const earlier=earlierTasks(c,u);
 u.body.tasks.splice(u.body.tasks.length-1,0,...earlier);u.mixed=true;
}
function taskSkills(c,u,t){
 return t.origin?c.lessons.flatMap(x=>x.skills||[]).filter(s=>t.origin.includes(s.id)):mappedSkills(u,t);
}
function priorGap(c,u){
 const pool=prerequisites(c,u);
 if(!pool.length)pool.push(...(c.lessons[c.at-1]?.skills||[]));
 return pool.filter(s=>s.gap&&!s.gap.resolved||s.history?.length&&skillScore(s)<3)
  .sort((a,b)=>(skillScore(a)||0)-(skillScore(b)||0))[0];
}
function canCombine(c,u){
 const next=c.lessons[c.at+1],last=c.lessons[c.at-1];
 return !u.body&&!u.entry&&!u.joined&&!u.bridgeFor&&next&&!next.body&&!next.entry&&!next.done&&!next.bridgeFor&&
  last?.done&&last.skills?.length&&last.skills.every(s=>skillScore(s)>=4)&&!priorGap(c,u)&&u.skills.length+next.skills.length<=5;
}
function adaptationPanel(c,u){
 if(!u||u.body||u.entry||!c.pace?.adaptive)return "";
 const gap=priorGap(c,u);
 if(u.bridgeFor)return courseButton("undo-plan","Remove optional refresher");
 if(u.joined)return courseButton("undo-plan","Split these lectures again");
 if(gap)return `<aside class="item stack"><strong>Before this lecture · ${esc(gap.name)}</strong>${skillDetail(gap)}${courseButton("bridge","Insert a short refresher")}<small>Keep the current lesson by continuing below.</small></aside>`;
 return canCombine(c,u)?`<div class="item">You passed the previous skills strongly. ${courseButton("combine","Combine the next two lectures")}</div>`:"";
}
function changePlan(c,u,step){
 if(!u||u.body||u.entry)return;
 const i=c.at;
 if(step==="bridge"&&!u.bridgeFor){
  const skill=priorGap(c,u);if(!skill)return;
  const owner=c.lessons.find(x=>x.skills.includes(skill));
  c.lessons.splice(i,0,{name:"Refresher · "+skill.name,goal:skill.criterion,bridgeFor:skill.id,mode:owner.mode,
   searchTerms:owner.searchTerms||skill.name,concepts:[skill.name],requires:[skill.id],
   skills:[{id:uid(),name:skill.name,criterion:skill.criterion}]});
 }else if(step==="combine"&&canCombine(c,u)){
  const v=c.lessons[i+1];
  c.lessons.splice(i,2,{name:u.name+" / "+v.name,goal:u.goal+" · "+v.goal,mode:u.mode,
   skills:[...u.skills,...v.skills],requires:[...new Set([...(u.requires||[]),...(v.requires||[])])].filter(id=>!u.skills.some(s=>s.id===id)),
   concepts:[...(u.concepts||[]),...(v.concepts||[])],joined:[u,v]});
 }else if(step==="undo-plan"){
  if(u.bridgeFor)c.lessons.splice(i,1);
  else if(u.joined)c.lessons.splice(i,1,...u.joined);
 }
}
function dependencyGraph(c,owner){
 const height=c.lessons.length*50+24;
 const nodes=c.lessons.map((u,i)=>{
  const y=36+i*50,weak=u.skills.some(s=>s.gap&&!s.gap.resolved);
  const color=weak?"#ad4a23":u.done?"#007967":i===c.at?"#2758bb":"#68768e";
  const parents=[...new Set((u.requires||[]).map(id=>owner.get(id)).filter(n=>n&&n<=i))];
  const links=parents.map(n=>{
   const from=36+(n-1)*50,x=Math.max(5,103-(i-n+1)*11);
   return `<path d="M118 ${from}H${x}V${y}H111" stroke="#8795af" fill="none" stroke-width="2"/><path d="M108 ${y-4}l9 4-9 4" fill="#8795af"/>`;
  }).join("");
  return links+`<circle cx="134" cy="${y}" r="16" fill="${color}"/><text x="134" y="${y+5}" fill="#fff" text-anchor="middle" font-size="15">${i+1}</text>
   <text x="161" y="${y+5}" fill="#172b4d" font-size="16">${esc(u.name.length>31?u.name.slice(0,30)+"…":u.name)}</text>`;
 }).join("");
 return `<svg role="img" aria-label="Prerequisite links by lecture" viewBox="0 0 490 ${height}" style="background:#fff;width:100%;border-radius:12px">${nodes}</svg><small>Green · passed　Orange · review　Blue · current　Grey · planned</small>`;
}
function curriculumMap(c){
 const owner=new Map(c.lessons.flatMap((u,i)=>u.skills.map(s=>[s.id,i+1])));
 return `<details class="item"><summary>Knowledge map · ${c.lessons.length} lectures</summary><div class="stack">${dependencyGraph(c,owner)}
 ${c.lessons.map((u,i)=>{
  const parents=[...new Set((u.requires||[]).map(id=>owner.get(id)).filter(Boolean))];
  return `<div style="border-left:3px solid var(--hue);padding-left:12px"><small>${parents.length?"From "+parents.join(", ")+" → ":""}Lecture ${i+1}${u.done?" ✓":""}</small>
   <strong>${esc(u.name)}</strong>${u.skills.map(s=>`<div><meter min="0" max="5" value="${skillScore(s)||0}"></meter> ${esc(s.name)} · ${skillLabel(s)}${skillDetail(s)}</div>`).join("")}
   ${u.body&&i!==c.at?courseButton("revisit","Open lecture",false,i):""}</div>`;
 }).join("")}</div></details>`;
}
function longTermPlan(){
 const now=Date.now(),rows=[];
 for(const c of courses())for(const [i,u] of c.lessons.entries()){
  if(!u.body||u.phase||u.body.blocked)continue;
  for(const s of u.skills){
   const last=s.history?.at(-1);if(!last)continue;
   const days=Math.max(0,Math.floor((now-last.at)/DAY));
   const active=s.gap&&!s.gap.resolved;
   if(active||days>=Math.max(2,skillScore(s)*2))rows.push({c,i,s,days,rank:(active?100:0)+days});
  }
 }
 if(!rows.length)return "";
 return `<div class="item stack"><strong>Across your courses</strong>${rows.sort((a,b)=>b.rank-a.rank).slice(0,3).map(({c,i,s,days})=>`<div>${esc(c.title)} · ${esc(s.name)}<br><small>${days} days since last attempt · ${skillLabel(s)}</small>
 <button class="link" data-act="study-gap" data-course="${esc(c.id)}" data-at="${i}">Review</button></div>`).join("")}</div>`;
}
actions["study-gap"]=el=>{
 if(courseWorking)return;
 const c=courses().find(x=>x.id===el.dataset.course);if(!c)return;
 c.at=+el.dataset.at;const u=c.lessons[c.at];if(!u?.body)return;
 u.viewMode="review";rememberCourse(c);courseScreen="resume";showTab("guided");
};

function prerequisiteCheck(c,u){
 if(!u.body||u.body.blocked)return "";
 const weak=prerequisites(c,u).filter(s=>s.gap&&!s.gap.resolved||s.history?.length&&skillScore(s)<3);
 if(!weak.length)return "";
 const skill=weak.sort((a,b)=>(skillScore(a)??3)-(skillScore(b)??3))[0];
 const prior=c.lessons.find(x=>x.skills.includes(skill));
 if(!prior?.body||prior.body.blocked||prior.body.acknowledgedAt)return "";
 const section=prior.body.sections?.find(s=>mappedSkills(prior,s.check).includes(skill));
 const t=section?.check||prior.body.tasks?.find(x=>!x.origin&&mappedSkills(prior,x).includes(skill)&&prior.done);
 const hint=skill.lastRepair?.example||section?.micro?.idea||skill.criterion;
 return `<details class="item"><summary>Before this lecture · ${esc(skill.name)} · ${skillLabel(skill)}</summary>
 <div class="stack"><small>From ${esc(prior.name)} · ${weak.length} prerequisite${weak.length===1?"":"s"} to revisit</small>
 ${t&&!t.options?`<strong>${esc(t.question)}</strong><label class="field">Recall from memory<textarea rows="2" maxlength="1500"></textarea></label>
 <details><summary>Compare your reasoning</summary>${lessonText(t.answer)}${t.reason?lessonText(t.reason):""}</details>`:""}
 ${lessonText(hint)}<small>Warm-up only. This does not change your assessment score.</small></div></details>`;
}
