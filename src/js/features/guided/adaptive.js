// Skill ids survive reordering and deletion. Old courses acquire them on the next save.
function mapSkills(c){
 for(const u of c.lessons){
  if(!u.skills?.length)u.skills=(u.concepts?.length?u.concepts:[u.goal]).map((name,i)=>({id:u.name+'#'+i,name,criterion:u.goal}));
 }
 return c;
}
function curriculum(r){
 const lessons=r.lessons.map(x=>{
  const skills=(Array.isArray(x.skills)?x.skills:[]).filter(s=>hasText(s?.name)&&hasText(s.criterion));
  const list=skills.length?skills:(x.concepts||[]).map(name=>({name,criterion:x.goal}));
  return {skills:list.slice(0,8).map(s=>({id:uid(),name:s.name.trim().slice(0,125),criterion:s.criterion.trim().slice(0,240)}))};
 });
 return lessons.map((unit,i)=>{
  const deps=r.lessons[i].requires;
  const previous=Array.isArray(deps)?deps:i?[i]:[];
  return {...unit,requires:[...new Set(previous.filter(n=>Number.isInteger(n)&&n>0&&n<=i).flatMap(n=>lessons[n-1].skills.map(s=>s.id)))]};
 });
}
function prerequisites(c,u){
 return c.lessons.flatMap(x=>x.skills||[]).filter(s=>u.requires?.includes(s.id));
}
function mappedSkills(u,t){
 return [...new Set((t?.covers||[]).map(n=>u.skills?.[n-1]).filter(Boolean))];
}
function skillScore(s){
 if(!s.history?.length)return null;
 let earned=.5,total=1,cap=2;
 for(const {kind,pass} of s.history){
  const weight={diagnostic:.5,practice:2,supported:1,recall:3,transfer:4,exam:4,self:.5}[kind]||1;
  earned=earned*.85+(pass?weight:0);
  total=total*.85+weight;
  if(pass)cap=Math.max(cap,weight>=3?5:weight===2?4:2);
 }
 return Math.min(cap,Math.round(5*earned/total));
}
function evidence(skills,kind,pass,note="",at=Date.now()){
 for(const s of skills){
  s.history=[...(s.history||[]),{at,kind,pass,note:asText(note).slice(0,220)}].slice(-24);
  if(!pass)s.errors= (s.errors||0)+1;
 }
}
function skillSummary(s){
 const last=s.history?.at(-1);
 const reason=last?.pass?"":last?.note;
 return [s.criterion,reason,s.lastRepair?.example].filter(Boolean).map(esc).join("<br>");
}
function skillLabel(s){
 const score=skillScore(s);
 return score===null?"Untested":score+"/5"+(s.history.every(x=>x.kind==="diagnostic")?" · provisional":"");
}
function skillList(u){
 return (u.skills||[]).map(s=>`<div class="small"><strong>${esc(s.name)}</strong> · ${skillLabel(s)}<br>${skillSummary(s)}</div>`).join("");
}
function learningContext(c,u){
 const info=s=>({skill:s.name,criterion:s.criterion,mastery:skillLabel(s),lastGap:s.history?.filter(x=>!x.pass).at(-1)?.note});
 return JSON.stringify({basis:u.entry?.answers?.length===3?"starting check":u.basis||c.basis||"course settings",prerequisites:prerequisites(c,u).map(info),skills:u.skills?.map(info)});
}
function linkedReview(it,g,now){
 if(!it.skillIds?.length)return;
 const list=savedCourses(),c=list.find(x=>x.id===it.courseId);
 if(!c)return;
 const skills=c.lessons.flatMap(u=>u.skills||[]).filter(s=>it.skillIds.includes(s.id));
 if(!skills.length)return;
 evidence(skills,now-(it.last||it.assignedAt||now)>=DAY*.9?"recall":"self",g>=3,"",now);
 c.edited=now;c.rev=(c.rev||0)+1;save(courseKey,list);
}
function recommendedStudy(c){
 if(!c)return "";
 const weak=c.lessons.flatMap((u,i)=>u.body&&!u.body.blocked&&!u.phase?(u.skills||[]).filter(s=>s.history?.length&&skillScore(s)<3).map(s=>({i,s})):[]).sort((a,b)=>skillScore(a.s)-skillScore(b.s))[0];
 return weak?`<div class="item stack"><strong>Revisit · ${esc(weak.s.name)} (${skillLabel(weak.s)})</strong>${esc(weak.s.criterion)}${courseButton("recover","Review this skill",false,weak.i)}</div>`:"";
}
function examRecovery(e,parts){
 const list=savedCourses(),c=list.find(c=>c.id===e.lectureId);
 if(!c||!e.questions.some(q=>q.skillIds?.length))return [];
 const plan=new Set();
 e.questions.forEach((q,i)=>{
  const pass=parts[i].mark/q.marks>=.7;
  for(const u of c.lessons){
   const skills=(u.skills||[]).filter(s=>q.skillIds?.includes(s.id));
   if(!skills.length)continue;
   evidence(skills,"exam",pass,q.objective);
   if(!pass){
    for(const s of skills)plan.add(u.name+" · "+s.name+" — "+s.criterion);
    reviewMiss(c,u,{question:q.text,answer:q._workedSolution,reason:q.objective},skills);
   }
  }
 });
 c.edited=Date.now();c.rev=(c.rev||0)+1;save(courseKey,list);
 return [...plan];
}
