function recordAttempt(c,u,r){
 const t=u.body.tasks[u.phase-1],all=taskSkills(c,u,t);
 const failed=t.origin?[]:all.filter(s=>Array.isArray(r.failed)&&r.failed.includes(u.skills.indexOf(s)+1));
 const affected=!r.pass&&failed.length?failed:all;
 const repair=r.repair;
 const kind=u.misses||u.done?"supported":t.origin?"recall":t.level===4?"transfer":"practice";
 traceSkill(affected,kind,r.pass,repair?.gap||r.feedback,t.level,r.error);
 if(u.bridgeFor){
  const source=c.lessons.flatMap(x=>x.skills).filter(s=>s.id===u.bridgeFor);
  traceSkill(source,kind,r.pass,repair?.gap||r.feedback,t.level,r.error);
 }
 delete u.repair;
 if(r.pass){
  if(u.phase===u.body.tasks.length&&!u.done)reviewMiss(c,u,t,all);
  return;
 }
 u.misses=(u.misses||0)+1;
 reviewMiss(c,u,t,affected);
 if(!hasText(repair?.gap)||!hasText(repair.example)||!Array.isArray(repair.checks)||repair.checks.length!==2)return;
 const questions=new Set([norm(t.question)]);
 for(const [i,q] of repair.checks.entries()){
  if(!hasText(q?.question)||questions.has(norm(q.question))||!hasText(q.why))return;
  if(i===1&&hasText(q.answer))delete q.options;
  else if(!Array.isArray(q.options)||q.options.length!==3||!q.options.every(hasText)||
   new Set(q.options.map(norm)).size!==3||![0,1,2].includes(q.correct))return;
  questions.add(norm(q.question));
 }
 u.repair={...repair,error:r.error,ids:affected.map(s=>s.id),at:0};
}
function repairAnswer(c,u,index){
 const a=u.repair,q=a?.checks[a.at];
 if(!q||![0,1,2].includes(index))return;
 const pass=q.options?index===q.correct:index===1,skills=c.lessons.flatMap(x=>x.skills).filter(s=>a.ids.includes(s.id));
 evidence(skills,q.options?"supported":"self",pass,a.gap);
 a.feedback=(pass?"Correct. ":"Try again. ")+q.why;
 if(pass){
  if(a.at===1){
   for(const s of skills)s.lastRepair={gap:a.gap,at:Date.now(),example:a.example};
   reviewMiss(c,u,{question:q.question,answer:q.options?q.options[q.correct]:q.answer,reason:q.why},skills);
  }
  a.at++;a.retry=false;
 }else{a.retry=true;delete a.reply;}
}
function repairPanel(u){
 const a=u.repair;if(!a||u.passed)return "";
 const q=a.checks[a.at],f=parseFigure(u.body.diagram,u.body,true);
 return `<aside class="item stack"><span class="eyebrow">${a.at===0?"Spot the difference":a.at===1?"Try a fresh case":"Return to the original problem"}</span>
 <strong>${esc(a.gap)}</strong><p>${esc(interventions[a.error]||"")}</p>${lessonText(a.example)}
 ${f&&q?`<details><summary>Explore the model</summary>${figureHtml(f)}</details>`:""}
 ${a.feedback?`<p role="status">${esc(a.feedback)}</p>`:""}
 ${q?`<p>${esc(q.question)}</p>${q.options?q.options.map((o,i)=>courseButton("repair",o,false,i)).join(""):`<label class="field">Explain your reasoning<textarea id="repairReply" rows="2" maxlength="1500">${esc(a.reply||"")}</textarea></label>
 ${a.reply?`${lessonText(q.answer)}<p>${esc(q.why)}</p>${courseButton("repair","My reasoning matches",false,1)}${courseButton("repair","Try the example again",false,0)}`:courseButton("repair-compare","Compare for free")}`}`:"<p>Review scheduled. Now try the original on your own.</p>"}</aside>`;
}

// Generate one short transfer case in the existing mark, without a second request.
function retryBrief(){
 return 'For each failed answer also return retry: {"example":"a different worked example targeting the mistake","question":"a fresh open question testing the same distinction","answer":"a model solution with reasoning"}. Keep each field under 55 words. Do not reuse the student question. Omit retry on success.';
}
function readRetry(mark,q){
 const v=mark?.retry;
 if(mark?.pass||![v?.example,v?.question,v?.answer].every(x=>hasText(x)&&x.length<=1100)||norm(v.question)===norm(q.question)||questionQuality(v,new Set()))return null;
 return {example:v.example,question:v.question,answer:v.answer};
}
function retryPanel(r,s,i){
 const a=r.retry;
 if(!a)return `<details open><summary>Revisit the explanation</summary>${lessonText(s.micro?.fix||s.text)}</details>`;
 const button=(act,title)=>`<button class="btn" data-act="section-retry" data-section="${i}" data-op="${act}">${title}</button>`;
 return `<aside class="item stack"><span class="eyebrow">A different example</span>
 ${lessonText(a.example)}<strong>${esc(a.question)}</strong>
 ${!a.reply?`<label class="field">Try the new case<textarea rows="3" maxlength="1500" data-retry-answer></textarea></label>${button("compare","Compare reasoning")}`:
 `<p>Your answer · ${esc(a.reply)}</p><b>Worked answer</b>${lessonText(a.answer)}
 ${a.pass===undefined?`<div class="row">${button("miss","Still unsure")}${button("pass","My reasoning matches")}</div>`:
 `<p role="status">${a.pass?"Recovered with support.":"Keep practising this distinction."} The original miss stays on record.</p>`}`}</aside>`;
}
actions["section-retry"]=el=>{
 const [c,u]=currentUnit(),i=+el.dataset.section,box=el.closest("[data-quiz]"),op=el.dataset.op;
 const a=u?.responses?.[i]?.retry,q=u?.body?.sections[i]?.check;
 if(!box||!el.isConnected||!a||!q||u.body.blocked||u.phase||courseWorking||a.pass!==undefined)return;
 if(op==="compare"){
  const field=box.querySelector("[data-retry-answer]");
  if(!field?.value.trim())return field?.focus();
  a.reply=field.value.trim();
 }else if(a.reply&&["pass","miss"].includes(op)){
  a.pass=op==="pass";
  const skills=mappedSkills(u,q);
  evidence(skills,"self",a.pass,a.pass?"":a.question);
  if(a.pass)for(const s of skills)s.lastRepair={gap:u.responses[i].feedback,at:Date.now(),example:a.example};
  reviewMiss(c,u,{question:a.question,answer:a.answer,reason:a.example},skills);
 }else return;
 refreshCheck(c,u,i,box);
};
