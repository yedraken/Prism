function lectureCardsFor(b){
 const cards=[];
 b.sections.forEach((s,i)=>{
  const chunks=textPieces(s.text);
  chunks.forEach((text,j)=>cards.push({s,i,text,first:!j,last:j===chunks.length-1}));
 });
 return cards;
}
function readerModes(c,u){
 const b=u.body;
 if(b.blocked)return readingPage(c,u);
 const mode=u.viewMode||"lecture",f=parseFigure(b.diagram,b,true);
 const nav=`<div class="seg three" role="group" aria-label="Reading mode">${[["lecture","Read"],["scroll","Cards"],["review","Quiz"]].map(([k,x])=>`<button data-act="guided" data-step="mode" data-index="${k}" aria-pressed="${mode===k}">${x}</button>`).join("")}</div>`;
 const tools=mode==="lecture"?"":`<p class="small muted"><span id="lessonCheckProgress">${lessonProgress(u)}</span></p>${editorialNotes(b)}`;
 if(mode==="lecture")return nav+tools+readingPage(c,u);
 const header=nav+tools+`<h2>${esc(b.title||u.name)}</h2><p class="small muted">${esc(u.goal)}</p>`;
 if(mode==="review"){
  const weak=i=>u.recall?.[i]===false?-1:Math.min(6,...mappedSkills(u,b.sections[i].check).map(s=>skillScore(s)??3));
  return header+skillList(u)+`<p>Answer each check before reading the explanation. Missed questions go to spaced repetition.</p>`+
    b.sections.map((_,i)=>i).sort((a,b)=>weak(a)-weak(b)).map(i=>retrieval(b.sections[i],u,i,c)).join("")+
    (f?figureHtml(f):"")+jumpTab("queue","Continue spaced review");
 }
 return header+shortLessonCards(c,u,f);
}
function resumeStream(c,u){
 const el=$("cardStream");if(!el||!u)return;
 const key="prism_position_"+c.id+"_"+(u.skills?.[0]?.id||u.name);
 try{el.scrollTop=Number(localStorage.getItem(key))||0;}catch{}
 el.addEventListener("scroll",()=>{try{localStorage.setItem(key,String(el.scrollTop));}catch{}},{passive:true});
}
