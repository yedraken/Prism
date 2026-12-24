/* A lesson in bites: one idea at a time, a card or two to understand it and one quick check, then a place to stop.
   Everything longer is folded away on the card it belongs to, so nothing in the lesson is lost. */
function lessonBites(c,u,f){
 const b=u.body,cards=[],fragments=lectureCardsFor(b);let at=0;
 const add=(kind,title,body,x={})=>cards.push({bite:at,kind,title,body,...x});
 const fold=(title,html)=>html?`<details class="small"><summary>${title}</summary>${html}</details>`:"";
 const recall=earlierTasks(c,u)[0];
 if(recall)add("From before",recall.from,`<p>${typeset(recall.question)}</p>${fold("Check your recall",lessonText(recall.answer+" "+recall.reason))}`);
 add("Opening",b.title||u.name,lessonText(b.overview));
 b.sections.forEach((s,i)=>{
  at=i;const m=s.micro||{},parts=fragments.filter(x=>x.i===i),seen=seeSlot(lessonSee(c,u),b.see,i+1);
  const terms=(b.keyTerms||[]).filter(x=>norm(s.text).includes(norm(x.term))).map(x=>`<p><b>${typeset(x.term)}</b> ${typeset(x.meaning)}</p>`).join("");
  const quotes=(s.evidence||[]).map(e=>`<blockquote>${esc(e.quote)}<br>${esc(u.refs?.find(r=>r.id===e.source)?.label||e.source)}</blockquote>`).join("");
  const more=(m.idea?fold("Read the full explanation",lessonText(s.text)):"")+fold("Words to know",terms)+fold("What supports this",quotes)+fold("Save this idea",studyLinks(i));
  if(m.idea)add("Idea",s.title,lessonText(m.idea)+seen+more);
  else parts.forEach(x=>add("Idea",s.title,lessonText(x.text)+(x.last?seen+more:"")));
  if(f?.section===i+1)add("Experiment",s.title,"<p>Predict the effect of changing one setting. Which features stay fixed?</p>"+figureHtml(f));
  if(b.logicLab&&i===Math.min(1,b.sections.length-1))add("Logic","Build a countermodel",logicBuilder());
  if(m.predict&&m.outcome)add("Predict",m.predict,`<p class="muted">Decide what you expect before you look.</p>${fold("See what happens",lessonText(m.outcome))}`);
  if(m.steps?.length>=2)add("Worked example",m.case||s.title,m.steps.reduceRight((next,step,j)=>`<details><summary>Predict step ${j+1}, then reveal</summary>${lessonText(step)}${next}</details>`,""));
  if(m.mistake&&m.fix)add("Find the error",m.mistake,`<p class="muted">What is wrong here?</p>${fold("Check the reasoning",lessonText(m.fix))}`);
  add("Quick check","",biteCheck(c,u,i),{check:i});
 });
 if(cards.length)add("Finished","",biteEnd(c,u),{end:true,bite:b.sections.length});
 return cards;
}
/* The short question for one idea. You judge it yourself, so it's free. The written one is there for when you want it marked. */
function biteCheck(c,u,i){
 const s=u.body.sections[i],q=sectionCheck(s,u,c),r=u.responses?.[i]||{},done=typeof r.pass==="boolean",written=`<details class="small"><summary>${q.options?"Answer it":"Write an answer instead"}</summary>${retrieval(s,u,i,c)}</details>`;
 if(q.options)return `<h3>${typeset(s.title)}</h3>${retrieval(s,u,i,c)}`;
 const flash=sectionFlash(s,q),left=u.body.sections.filter((_,n)=>n!==i&&typeof u.responses?.[n]?.pass!=="boolean").length;
 const btn=(op,label,main=false)=>`<button type="button" class="btn${main?" primary":""}" data-act="bite-rate" data-section="${i}" data-op="${op}">${label}</button>`;
 return `${flashKind(flash)}${done?`<h3>${flashQuestion(flash,true)}</h3>${flashOptions(flash,"","",-1,true)}${flashAnswer(flash)}<p role="status"><strong class="${r.pass?"use-good":"use-again"}">${r.pass?"You had it.":"This one will come back in your reviews."}</strong> ${left?`${left} idea${left===1?"":"s"} to go. This is a good place to stop, too.`:"That was the last idea."}</p>${r.pass?"":`<div>${btn("back","See the idea again")}</div>`}`
  :`<div data-bite-front class="stack"><h3>${flashQuestion(flash)}</h3>${flash.options?flashOptions(flash,"bite-rate",`data-op="pick" data-section="${i}"`):`<p class="muted">Say it to yourself first.</p><div>${btn("show","Show the answer",true)}</div>`}</div><div data-bite-back hidden class="stack"><h3>${flashQuestion(flash,true)}</h3><div data-marked>${flashOptions(flash,"","",-1,true)}</div>${flashAnswer(flash)}<div class="row">${btn("miss","Not yet")}${btn("pass","I had it",true)}</div></div>`}${written}`;
}
function biteEnd(c,u){
 const b=u.body,all=b.sections.map((_,i)=>u.responses?.[i]?.pass),had=all.filter(x=>x===true).length,miss=all.filter(x=>x===false).length,open=all.length-had-miss;
 return `<h3>${esc(b.title||u.name)}</h3><p>${[had&&`${had} idea${had===1?"":"s"} you had`,miss&&`${miss} coming back in review`,open&&`${open} not checked yet`].filter(Boolean).join(" · ")}</p>${b.bigPicture?lessonText(b.bigPicture):""}
 ${(b.debates||[]).map(d=>`<details class="small"><summary>${esc(d.issue)}</summary>${lessonText(d.summary)}</details>`).join("")}
 <div class="row">${courseButton("try","Practise what you learned",true)}${jumpTab("today","Back to Today")}</div>`;
}
const biteKey=(c,u)=>"prism_bite_"+c.id+"_"+(u.skills?.[0]?.id||u.name);
const biteMins=(b,i)=>Math.max(1,Math.round(proseOf((b.sections[i].micro?.idea||b.sections[i].text)+" "+(b.sections[i].micro?.outcome||"")+" "+(b.sections[i].micro?.fix||"")).split(/\s+/).length/200+.4));
function shortLessonCards(c,u,f){
 const cards=lessonBites(c,u,f);let j=0;
 try{const [at,size,bite]=String(localStorage.getItem(biteKey(c,u))||"0").split("|").map(Number);j=size===cards.length?at:Math.max(0,cards.findIndex(x=>x.bite===bite));}catch{} // If its cards have changed, you're back at the same idea.
 j=Math.max(0,Math.min(cards.length-1,j||0));const n=u.body.sections.length;
 return `<div id="cardStream" class="bites" tabindex="0" aria-label="Lesson in short cards" data-at="${j}">
 <div class="bite-bar" role="group" aria-label="Ideas in this lesson">${u.body.sections.map((s,i)=>`<button type="button" data-act="bite-go" data-bite="${i}" aria-label="${esc(`Idea ${i+1} of ${n}: ${s.title}`)}"></button>`).join("")}</div>
 ${cards.map((x,k)=>`<section class="bite-card stack" data-bite="${x.bite}"${x.check!=null?` data-check="${x.check}"`:""}${x.end?" data-end":""}${k===j?"":" hidden"}>
 <div class="spread"><span class="eyebrow">${esc(x.kind)}</span><small class="muted">${x.end?"":`Idea ${x.bite+1} of ${n} · about ${biteMins(u.body,x.bite)} min`}</small></div>${x.title?`<h3>${x.kind==="Idea"?typeset(x.title):esc(x.title)}</h3>`:""}${x.body}</section>`).join("")}
 <div class="bite-nav"><button type="button" class="btn" data-act="bite-step" data-d="-1"${j?"":" disabled"}>Back</button><button type="button" class="btn primary" data-act="bite-step" data-d="1"${j===cards.length-1?" hidden":""}>${biteNext(cards.map(x=>x.bite),j)}</button></div></div>`;
}
const biteNext=(bites,j)=>j+1<bites.length&&bites[j+1]!==bites[j]?j+2===bites.length?"Finish":"Next idea":"Next";
/* Moves to a card. Leaving an idea forwards counts it as read, so Today's session carries on from the next one. */
function biteShow(j){
 const box=$("cardStream"),[c,u]=currentUnit();if(!box||!u?.body)return;
 const cards=[...box.querySelectorAll(".bite-card")],was=+box.dataset.at||0;j=Math.max(0,Math.min(cards.length-1,j));if(j===was)return;
 const from=+cards[was].dataset.bite,to=+cards[j].dataset.bite;
 if(j===was+1&&to!==from)markSeen(c.id,lessonKey(u),[from]);
 if(cards[j].hasAttribute("data-end")){const now=findUnit(c.id,lessonKey(u)).u||u,head=cards[j].firstElementChild;cards[j].innerHTML=head.outerHTML+biteEnd(c,now);}
 cards.forEach((x,k)=>{x.hidden=k!==j;});box.dataset.at=j;try{localStorage.setItem(biteKey(c,u),[j,cards.length,to].join("|"));}catch{}
 const [back,next]=box.querySelectorAll(".bite-nav button");back.disabled=!j;next.hidden=j===cards.length-1;next.textContent=biteNext(cards.map(x=>+x.dataset.bite),j);
 biteBar();if(box.getBoundingClientRect().top<60)box.scrollIntoView({block:"start"});box.focus({preventScroll:true});
 // Practice is written once you're half way, as it is when you read the lesson as a page.
 const key="tasks|"+u.body.generation;
 if(to>=Math.floor(u.body.sections.length/2)&&aheadOn()&&!prepJob&&!courseWorking&&!u.phase&&!u.done&&!u.body.tasks?.length&&!u.body.authored&&u.body.edition===35&&!aheadTried.has(key)){aheadTried.add(key);prepareAhead(["tasks"],true);}
}
function biteBar(){
 const box=$("cardStream"),[,u]=currentUnit();if(!box||!u?.body)return;
 const now=+box.querySelectorAll(".bite-card")[+box.dataset.at||0]?.dataset.bite;
 box.querySelectorAll(".bite-bar button").forEach((x,i)=>{const r=u.responses?.[i]?.pass;x.className=r===true?"had":r===false?"missed":u.seen?.includes(i)?"seen":"";if(i===now)x.setAttribute("aria-current","step");else x.removeAttribute("aria-current");});
}
Object.assign(actions,{
 "bite-step":(el,e)=>{if(e?.detail>1&&el.dataset.d==="1"&&el.textContent==="Finish")return;biteShow((+$("cardStream").dataset.at||0)+ +el.dataset.d);},
 "bite-go":el=>biteShow([...$("cardStream").querySelectorAll(".bite-card")].findIndex(x=>x.dataset.bite===el.dataset.bite)),
 "bite-rate":(el,e)=>{
  const i=+el.dataset.section,op=el.dataset.op,card=el.closest(".bite-card"),[c,u]=currentUnit(),s=u?.body?.sections?.[i];if(!s||!card||courseWorking||u.body.blocked||u.phase)return;
  if(op==="show"||op==="pick"){
   if(op==="pick"){const x=sectionFlash(s,sectionCheck(s,u,c)),n=+el.dataset.n,right=x.options?.[n]===x.back;card.querySelector("[data-marked]").innerHTML=flashOptions(x,"","",n,true);if(!right)card.querySelectorAll("[data-op=miss],[data-op=pass]").forEach(b=>b.classList.toggle("primary",b.dataset.op==="miss"));}
   card.querySelector("[data-bite-front]").hidden=true;const back=card.querySelector("[data-bite-back]");back.hidden=false;back.querySelector("[data-op].primary").focus({preventScroll:true});return;}
  if(op==="back")return biteShow([...$("cardStream").querySelectorAll(".bite-card")].findIndex(x=>+x.dataset.bite===i&&x.querySelector(".eyebrow").textContent==="Idea"));
  if(e?.detail>1||typeof u.responses?.[i]?.pass==="boolean")return;
  const q=sectionCheck(s,u,c),r=u.responses?.[i]||{},pass=op==="pass";
  if(!r.rated){evidence(mappedSkills(u,q),"self",pass,pass?"":q.question);reward(pass?POINTS.idea:POINTS.almost,{idea:1});}
  if(!pass)reviewMiss(c,u,{...q,reason:q.reason||s.title});
  u.recall={...u.recall,[i]:pass};u.responses={...u.responses,[i]:{...r,shown:true,pass,rated:true}};
  rememberCourse(c);biteChecked(c,u,i);
 }
});
function biteChecked(c,u,i){
 const card=$("cardStream")?.querySelector(`[data-check="${i}"]`);if(!card)return;
 const head=card.firstElementChild.outerHTML;card.innerHTML=head+biteCheck(c,u,i);biteBar();
 if($("lessonCheckProgress"))$("lessonCheckProgress").textContent=lessonProgress(u);
}
/* Swiping and arrow keys do what the buttons do. A swipe that starts on something that moves sideways itself is left alone. */
let biteTouch=null;
$("guidedView").addEventListener("touchstart",e=>{const t=e.touches[0];biteTouch=e.touches.length===1&&e.target.closest("#cardStream")&&!e.target.closest("input,textarea,select,canvas,.vz,.lessonTable,table,iframe,[data-lab],.studyFigure")?{x:t.clientX,y:t.clientY}:null;},{passive:true});
$("guidedView").addEventListener("touchend",e=>{const s=biteTouch,t=e.changedTouches[0];biteTouch=null;if(!s||!$("cardStream"))return;const dx=t.clientX-s.x,dy=t.clientY-s.y;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))biteShow((+$("cardStream").dataset.at||0)+(dx<0?1:-1));},{passive:true});
$("guidedView").addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight"].includes(e.key)||!e.target.closest("#cardStream")||e.target.closest("input,textarea,select,[data-lab],.vz"))return;e.preventDefault();biteShow((+$("cardStream").dataset.at||0)+(e.key==="ArrowRight"?1:-1));});
