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
 const tools=`${mode!=="lecture"?editorialNotes(b):""}<p class="small">Lecture ${c.at+1} of ${c.lessons.length} · ${esc(assessmentMethod(c.discipline,u.mode,c.title+" "+u.name)[0])} · <span id="lessonCheckProgress">${lessonProgress(u)}</span></p><div class="row">${courseButton("try","Test yourself · "+practiceCount(c,u)+" graded",true)}${mode==="review"?"":courseButton("mode","Quick quiz · "+b.sections.length,false,"review")}${b.sections.some(s=>!s.check?.criteria)?courseButton("quiz","Add written tasks · 1 call"):""}<button class="link" data-act="open-saved-card">Spaced repetition</button><button class="link" data-act="open-insights">Key insights</button></div>`;
 if(mode==="lecture")return nav+tools+readingPage(c,u);
 const header=nav+tools+`<h2>${esc(b.title||u.name)}</h2><p class="small muted">${esc(u.goal)}</p>`;
 if(mode==="review"){
  const weak=i=>u.recall?.[i]===false?-1:Math.min(6,...mappedSkills(u,b.sections[i].check).map(s=>skillScore(s)??3));
  return header+skillList(u)+`<p>Answer each check before reading the explanation. Missed questions go to spaced repetition.</p>`+
    b.sections.map((_,i)=>i).sort((a,b)=>weak(a)-weak(b)).map(i=>retrieval(b.sections[i],u,i,c)).join("")+
    (f?figureHtml(f):"")+jumpTab("queue","Continue spaced review");
 }
 const cards=lectureCardsFor(b);
 return header+`<div id="cardStream" tabindex="0" aria-label="Lecture cards" style="height:70dvh;overflow-y:auto;scroll-snap-type:y proximity;padding:4px">
 ${cards.map(({s,i,text,first,last},j)=>`<section class="item stack" style="min-height:64dvh;scroll-snap-align:start;margin-bottom:16px;align-content:center">
 <span class="eyebrow">${j+1} / ${cards.length}</span><h3>${esc(s.title)}</h3>
 ${!j?lessonText(b.overview):""}${lessonText(text)}
 ${!last&&/example|calculate|suppose|derive|solution/i.test(s.title+" "+text)?`<details><summary>Predict the next step, then reveal</summary>${lessonText(cards[j+1].text)}</details>`:""}
 ${first&&f?.section===i+1?figureHtml(f):""}
 <details><summary>Go deeper</summary>${lessonText(s.text)}${(s.evidence||[]).map(e=>`<blockquote>${esc(e.quote)} · ${esc(u.refs?.find(r=>r.id===e.source)?.label||e.source)}</blockquote>`).join("")}
 ${(b.keyTerms||[]).filter(x=>norm(s.text).includes(norm(x.term))).map(x=>`<p><b>${esc(x.term)}</b> ${esc(x.meaning)}</p>`).join("")}</details>
 ${last?retrieval(s,u,i,c):studyLinks(i)}
 </section>`).join("")}</div>`;
}
function resumeStream(c,u){
 const el=$("cardStream");if(!el||!u)return;
 const key="prism_position_"+c.id+"_"+(u.skills?.[0]?.id||u.name);
 try{el.scrollTop=Number(localStorage.getItem(key))||0;}catch{}
 el.addEventListener("scroll",()=>{try{localStorage.setItem(key,String(el.scrollTop));}catch{}},{passive:true});
}
