// Short retrieval sessions use references so deleted or edited lessons disappear.
const focusKey="prism_focus_session";
function focusPool(now=Date.now()){
 const rows=[],all=courses(),byId=new Map(all.map(c=>[c.id,c]));
 for(const card of queue()){
  if(!card.id||card.flagged||card.superseded||card.kind!=="card"||!card.courseId||!hasText(card.expertKey)||!hasText(card.scenario)||card.dueAt>now)continue;
  const c=byId.get(card.courseId),u=c?.lessons.find(x=>x.name===card.lectureTitle&&(!card.skillIds?.length||x.skills.some(s=>card.skillIds.includes(s.id))));
  if(!u?.body||u.body.blocked||u.phase||u.body.acknowledgedAt)continue;
  const skills=u.skills.filter(s=>card.skillIds?.includes(s.id));
  rows.push({c,u,skills,card,key:"due:"+card.id+":"+(card.rev||0),why:"Due for recall",score:90+Math.min(30,(now-card.dueAt)/DAY||0),
   q:{question:recallPair(card).front,answer:recallPair(card).back}});
 }
 for(const c of all)for(const u of c.lessons){
  const b=u.body;if(!b||!u.skills.length||b.blocked||b.acknowledgedAt||u.phase||!Array.isArray(b.sections))continue;
  b.sections.forEach((section,i)=>{
   const q=sectionCheck(section,u,c);
   if(q.options||!hasText(q.question)||!hasText(q.answer))return;
   const skills=mappedSkills(u,q),gap=skills.find(s=>s.gap&&!s.gap.resolved);
   const weak=skills.some(s=>s.history?.length&&skillScore(s)<3),miss=u.recall?.[i]===false;
   const key="section:"+c.id+":"+u.skills[0]?.id+":"+i+":"+hashText(q.question+q.answer);
   const recent=u.focus?.[i];
   const why=gap?"Unresolved gap":miss||weak?"Needs practice":recent?"Recall":u.recall?.[i]===undefined?"Untested section":"Refresh";
   const score=(gap?85:miss||weak?75:u.recall?.[i]===undefined?50:25)-(recent&&now-recent.at<DAY?60:0);
   rows.push({c,u,q,skills,key,section,i,why,score});
  });
 }
 return rows.sort((a,b)=>b.score-a.score);
}
function focusPlan(rows,minutes){
 const chosen=[],used=new Set(),topics=new Set();
 for(const spread of [true,false])for(const row of rows){
  if(chosen.length>=minutes/2.5)break;
  const title=row.c.id+"|"+row.u.name;
  const question=recallKey(row.card?row.q.question.replace(row.c.title+" · ",""):row.q.question);
  if(used.has(question)||spread&&topics.has(title))continue;
  used.add(question);topics.add(title);chosen.push(row.key);
 }
 return chosen;
}
function focusBtn(action,label,main=false){
 return `<button class="btn${main?" primary":""}" data-act="focus-step" data-op="${action}">${esc(label)}</button>`;
}
function focusView(){
 const rows=focusPool(),session=load(focusKey,null);
 if(!session){
  if(!rows.length)return "";
  const sizes=[5,10,20].filter((m,i)=>!i||focusPlan(rows,m).length>focusPlan(rows,m/2).length);
  const top=rows[0];
  return `<section class="item stack"><span class="eyebrow">Short session · no AI calls</span>
   <h3>${esc(top.skills[0]?.name||top.u.name)}</h3><p>${esc(top.why)} · ${esc(top.c.title)}</p>
   <div class="row">${sizes.map((m,i)=>focusBtn(String(m),m+" min · "+focusPlan(rows,m).length+(focusPlan(rows,m).length===1?" check":" checks"),!i)).join("")}</div>
   <small>Estimated time. Write an answer, compare it and revisit any misses.</small></section>`;
 }
 const row=rows.find(x=>x.key===session.keys[0]);
 const end=!session.keys.length;
 if(end)return `<section class="item stack"><span class="eyebrow">Session complete</span><h3>${session.right} of ${session.count} recalled on the first try</h3>
  <p>${session.recovered} recovered during the session · ${session.skipped} skipped</p>
  <small>Self-assessed. Later reviews will check retention.</small><div class="row">${jumpTab("queue","Spaced review")}${focusBtn("exit","Finish",true)}</div></section>`;
 if(!row)return `<section class="item stack">This question changed or is no longer due.${focusBtn("skip","Continue")}${focusBtn("exit","End session")}</section>`;
 const {c,u,q,section,skills,why}=row;
 const retry=session.again.includes(row.key),shown=session.shown;
 const repair=skills.find(s=>s.lastRepair)?.lastRepair;
 const hint=section?.micro?.fix||repair?.example||section?.micro?.idea||skills[0]?.criterion||u.goal;
 return `<section class="learning stack" id="focusPanel">
 <div class="spread"><span class="eyebrow">${session.minutes} min · ${retry?"Retest":esc(why)}</span>${focusBtn("exit","End session")}</div>
 <progress max="${session.total}" value="${session.total-session.keys.length}"></progress>
 <small>${session.keys.length} left · ${esc(c.title)} · ${esc(u.name)}</small>
 
 <h3>${typeset(q.question)}</h3>
 ${shown?`<div class="item"><b>Your response</b>${lessonText(session.reply||"Could not recall")}</div>
 <b>Compare your reasoning</b>${lessonText(q.answer)}${q.reason?lessonText(q.reason):""}
 ${q.criteria?.length?`<ul>${q.criteria.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
 <details ${!session.reply?"open":""}><summary>Revisit the idea</summary>${lessonText(hint)}${u.body.logicLab?logicBuilder():""}</details>
 <div class="row">${focusBtn("miss","Needs work")}${session.reply?focusBtn("pass","I got it",true):""}</div>`:
 `<label class="field">Your reasoning<textarea id="focusReply" maxlength="2000" rows="4">${esc(session.reply||"")}</textarea></label>
 <div class="row">${focusBtn("show","Compare answer",true)}${focusBtn("blank","I don’t know")}${focusBtn("skip","Skip")}</div>`}
 </section>`;
}
function focusRate(row,pass,reply){
 const {card,c,u,skills,i,q}=row;
 if(card){
  const cards=queue(),it=cards.find(x=>x.id===card.id);
  if(!it||it.rev!==card.rev)return;
  reviewCard(it,pass?3:1,0,reply);
  if(!save("prism_spaced_queue",cards))throw Error("Unable to save this review.");
  counts();syncSoon();return;
 }
 const list=savedCourses().map(mapSkills),course=list.find(x=>x.id===c.id);
 const unit=course?.lessons.find(x=>x.skills[0]?.id===u.skills[0]?.id);
 if(!unit)return;
 const linked=unit.skills.filter(s=>skills.some(x=>x.id===s.id));
 const last=unit.focus?.[i];
 const now=Date.now();
 unit.focus={...unit.focus,[i]:{pass,at:now}};
 if(!last||now-last.at>=DAY)evidence(linked,"self",pass,pass?"":q.question,now);
 course.rev=(course.rev||0)+1;course.edited=now;
 if(!save(courseKey,list))throw Error("Unable to save progress.");
 if(!pass)reviewMiss(course,unit,{...q,reason:q.reason||unit.goal},linked);
}
actions["focus-step"]=(el,e)=>{
 if(courseWorking||!el.isConnected||e?.detail>1)return;
 const op=el.dataset.op;
 let session=load(focusKey,null);
 if(op==="exit")session=null;
 else if(["5","10","20"].includes(op)){
  const keys=focusPlan(focusPool(),+op);
  session={minutes:+op,keys,total:keys.length,count:0,right:0,recovered:0,skipped:0,again:[]};
 }else if(!session)return;
 else if(op==="show"||op==="blank"){
  session.reply=op==="blank"?"":$("focusReply").value.trim();
  if(op==="show"&&!session.reply)return $("focusReply").focus();
  session.shown=true;
 }else{
  const key=session.keys.shift(),row=focusPool().find(x=>x.key===key);
  if(!row||op==="skip")session.skipped++;
  else if(session.shown&&["pass","miss"].includes(op)){
   const pass=op==="pass"&&!!session.reply;
   if(session.again.includes(key)){if(pass)session.recovered++;}
   else{
    focusRate(row,pass,session.reply);session.count++;
    if(pass)session.right++;
    else if(!row.card){session.again.push(key);session.keys.push(key);session.total++;}
   }
  }else return;
  session.reply="";session.shown=false;
 }
 if(!save(focusKey,session))return toast("Could not save session.",true);
 renderToday();$("focusPanel")?.scrollIntoView({block:"start"});
};
$("todayView").addEventListener("input",e=>{
 if(e.target.id!=="focusReply")return;
 const s=load(focusKey,null);if(s&&!s.shown){s.reply=e.target.value;save(focusKey,s);}
});
