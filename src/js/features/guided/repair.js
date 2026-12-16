function recordAttempt(c,u,r){
 const t=u.body.tasks[u.phase-1],all=mappedSkills(u,t);
 const failed=all.filter(s=>Array.isArray(r.failed)&&r.failed.includes(u.skills.indexOf(s)+1));
 const affected=!r.pass&&failed.length?failed:all;
 const repair=r.repair;
 evidence(affected,u.misses||u.done?"supported":"practice",r.pass,repair?.gap||r.feedback);
 delete u.repair;
 if(r.pass){
  if(u.phase===u.body.tasks.length&&!u.done)reviewMiss(c,u,t,all);
  return;
 }
 u.misses=(u.misses||0)+1;
 reviewMiss(c,u,t,affected);
 if(!hasText(repair?.gap)||!hasText(repair.example)||!Array.isArray(repair.checks)||repair.checks.length!==2)return;
 const questions=new Set([norm(t.question)]);
 for(const q of repair.checks){
  if(!hasText(q?.question)||questions.has(norm(q.question))||!Array.isArray(q.options)||q.options.length!==3||
   !q.options.every(hasText)||new Set(q.options.map(norm)).size!==3||![0,1,2].includes(q.correct)||!hasText(q.why))return;
  questions.add(norm(q.question));
 }
 u.repair={...repair,ids:affected.map(s=>s.id),at:0};
}
function repairAnswer(c,u,index){
 const a=u.repair,q=a?.checks[a.at];
 if(!q||![0,1,2].includes(index))return;
 const pass=index===q.correct,skills=u.skills.filter(s=>a.ids.includes(s.id));
 evidence(skills,a.at===1&&!a.retry?"transfer":"supported",pass,a.gap);
 a.feedback=(pass?"Correct. ":"Try again. ")+q.why;
 if(pass){
  if(a.at===1){
   for(const s of skills)s.lastRepair={gap:a.gap,at:Date.now(),example:a.example};
   reviewMiss(c,u,{question:q.question,answer:q.options[q.correct],reason:q.why},skills);
  }
  a.at++;a.retry=false;
 }else a.retry=true;
}
function repairPanel(u){
 const a=u.repair;if(!a||u.passed)return "";
 const q=a.checks[a.at],f=parseFigure(u.body.diagram,u.body,true);
 return `<aside class="item stack"><span class="eyebrow">${a.at===0?"Spot the difference":a.at===1?"Try a fresh case":"Return to the original problem"}</span>
 <strong>${esc(a.gap)}</strong>${lessonText(a.example)}
 ${f&&q?`<details><summary>Explore the model</summary>${figureHtml(f)}</details>`:""}
 ${a.feedback?`<p role="status">${esc(a.feedback)}</p>`:""}
 ${q?`<p>${esc(q.question)}</p>${q.options.map((o,i)=>courseButton("repair",o,false,i)).join("")}`:"<p>Review scheduled. Now try the original on your own.</p>"}</aside>`;
}
