function lectureCardsFor(b){
 const cards=[];
 b.sections.forEach((s,i)=>{
  const chunks=[];let block="",count=0;
  for(const sentence of s.text.split(/(?<=[.!?])\s+(?=[A-Z0-9“‘])|\n\n+/)){
   const n=sentence.trim().split(/\s+/).length;
   if(count>=80&&count+n>145){chunks.push(block);block="";count=0;}
   block+=(block?" ":"")+sentence.trim();count+=n;
  }
  if(block)chunks.push(block);
  chunks.forEach((text,j)=>cards.push({s,i,text,first:!j,last:j===chunks.length-1}));
 });
 return cards;
}
function readerModes(c,u){
 const b=u.body;
 if(b.blocked)return readingPage(c,u);
 const mode=u.viewMode||"lecture",f=parseFigure(b.diagram,b,true);
 const nav=`<div class="row" role="group" aria-label="Reading mode">${["Lecture","Scroll","Review"].map(x=>courseButton("mode",x,mode===x.toLowerCase(),x.toLowerCase())).join("")}</div>`;
 const tools=`${mode!=="lecture"?editorialNotes(b):""}<p class="small">Lecture ${c.at+1} of ${c.lessons.length} · ${esc(assessmentMethod(c.discipline,u.mode,c.title+" "+u.name)[0])} · <span id="lessonCheckProgress">${lessonProgress(u)}</span></p><div class="row">${courseButton("try","Test yourself · "+practiceCount(c,u)+" graded",true)}${mode==="review"?"":courseButton("mode","Quick quiz · "+b.sections.length,false,"review")}${b.sections.some(s=>!s.check?.criteria||s.check.local)?courseButton("quiz","Add written tasks · 1 call"):""}<button class="link" data-act="open-saved-card">Spaced repetition</button><button class="link" data-act="open-insights">Key insights</button></div>`;
 if(mode==="lecture")return nav+tools+readingPage(c,u);
 const header=nav+tools+`<h2>${esc(b.title||u.name)}</h2><p class="small muted">${esc(u.goal)}</p>`;
 if(mode==="review"){
  const weak=i=>u.recall?.[i]===false?-1:Math.min(6,...mappedSkills(u,b.sections[i].check).map(s=>skillScore(s)??3));
  return header+batchButton(b)+skillList(u)+`<p>Answer each check before reading the explanation. Missed questions go to spaced repetition.</p>`+
    b.sections.map((_,i)=>i).sort((a,b)=>weak(a)-weak(b)).map(i=>retrieval(b.sections[i],u,i,c)).join("")+
    (f?figureHtml(f):"")+jumpTab("queue","Continue spaced review");
 }
 return header+batchButton(b)+shortLessonCards(c,u,f);
}
function resumeStream(c,u){
 const el=$("cardStream");if(!el||!u)return;
 const key="prism_position_"+c.id+"_"+(u.skills?.[0]?.id||u.name);
 try{el.scrollTop=Number(localStorage.getItem(key))||0;}catch{}
 el.addEventListener("scroll",()=>{try{localStorage.setItem(key,String(el.scrollTop));}catch{}},{passive:true});
}
