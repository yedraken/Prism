function readingPage(c,u){
 const b=u.body,refs=u.refs||[],f=parseFigure(b.diagram,b,true);
 const disclosures=(title,items,render,kind="item")=>items?.length?`<details class="${kind}"><summary>${esc(title)} · ${items.length}</summary><div class="stack">${items.map(render).join("")}</div></details>`:"";
 return `<div class="journal">
 <div class="eyebrow">Lesson ${c.at+1} of ${c.lessons.length}</div>
 <h2>${esc(b.title||u.name)}</h2>
 <div class="small muted">${Math.max(1,Math.ceil(proseOf(taughtText(b)).split(/\s+/).length/200))} min read · ${b.authored?"your notes":refs.length?refs.length+(refs.length===1?" source":" sources"):"no sources found"}${b.adjusted?" · "+esc(b.adjusted):""}${u.phase?"":`<span id="lessonCheckProgress">${lessonProgress(u)}</span>`}</div>
 ${b.sourceWarning?`<p>${esc(b.sourceWarning)}</p>`:""}
 ${b.blocked?editorialNotes(b):""}
 <div class="lede">${lessonText(b.overview)}</div>
 ${b.sections.map((s,i)=>`<section><h3><span>${String(i+1).padStart(2,"0")}</span> ${typeset(s.title)}</h3>${lessonText(s.text)}
 ${disclosures("Sources for this part",s.evidence||[],item=>{
   const ref=refs.find(r=>r.id===item.source);
   return `<blockquote>${esc(item.quote)}<br>${ref?studyAnchor(ref.url,ref.label)||esc(ref.label):""}</blockquote>`;
 },"small quiet")}${f?.section===i+1?figureHtml(f):""}${b.logicLab&&i===Math.min(1,b.sections.length-1)?logicBuilder():""}${b.blocked?"":seeSlot(lessonSee(c,u),b.see,i+1)}${!u.phase&&!b.blocked?retrieval(s,u,i,c):""}</section>`).join("")}
 ${b.bigPicture?`<aside class="item">${lessonText(b.bigPicture)}</aside>`:""}
 <div class="menu">${disclosures("Terms",b.keyTerms,(x,i)=>`<p><b>${typeset(x.term)}</b> ${typeset(x.meaning)}</p>${!b.blocked&&!u.phase?studyLinks(i,"term"):""}`)}
 ${disclosures("Where views differ",b.debates,x=>`<p><b>${esc(x.issue)}</b> ${esc(x.summary)}</p>`)}
 ${disclosures("Open questions",b.gaps,s=>`<p>${esc(s)}</p>`)}
 ${disclosures("Where it leads",b.unlocks,s=>`<p>${esc(s)}</p>`)}
 ${disclosures("What it drew on",refs,x=>`<p>${esc(x.id)} · ${studyAnchor(x.url,x.label)||esc(x.label)} <small>${esc(x.kind)}</small></p>`)}
 <details class="item"><summary>How this lesson was made</summary><div class="stack"><p class="small">${lectureSize(b)} words · ${esc(b.level||c.level)} · ${esc(u.entry?.answers?.length===3?"Starting check "+u.entry.items.filter((x,i)=>x.correct===u.entry.answers[i]).length+"/3":u.basis||c.basis||"Course settings")}${b.corrections?` · ${b.corrections} ${b.corrections===1?"correction":"corrections"} made when it was checked`:""}</p>
 <p class="small muted">${b.authored?"Your own notes, not independently checked.":"Source passages match the text that was found. Explanations without one may rest on the AI's general knowledge."}${b.reviewed?" A second AI reading checked it for errors.":""}</p>${b.blocked?"":editorialNotes(b)}${timePanel(b)}</div></details></div>
 </div>`;
}
function lecturerTools(c,u){
 return `<details class="item stack"><summary>Ask about this lesson</summary>
 <div id="lectureDialogue" class="stack">${(u.dialogue||[]).map(x=>`<p><strong>${esc(x.question)}</strong></p>${lessonText(x.answer)}`).join("")}</div>
 <label class="field">Your question<textarea id="lectureQuery" rows="2" maxlength="1200" placeholder="Which assumption makes this conclusion possible?"></textarea></label>
 <button class="btn" data-act="lecture-query">Ask · 1 call</button></details>${visualPanel(c,u)}`;
}
actions["lecture-query"]=el=>busy(el,"Thinking…",async()=>{
 const [c,u]=currentUnit(),question=$("lectureQuery").value.trim();
 if(!question||!u||courseWorking)return;
 const r=await ai(`Answer a student's question in the context of this lecture. ${SOURCE_RULE} Be precise, give a different example if helpful, acknowledge limits and identify any background knowledge.
${visualGuide("","none or one")}
Return JSON {"answer":"..."}. Data: ${JSON.stringify({lecture:taughtText(u.body),conversation:(u.dialogue||[]).slice(-3),question})}`,{fresh:true});
 if(!hasText(r.answer))throw Error("No answer returned.");
 if(!el.isConnected)return;
 const [now,unit]=currentUnit();
 if(c.id!==now.id||u.name!==unit.name)return;
 unit.dialogue=[...(unit.dialogue||[]),{question,answer:r.answer}].slice(-12);rememberCourse(now);
 $("lectureDialogue").insertAdjacentHTML("beforeend",`<p><strong>${esc(question)}</strong></p>${lessonText(r.answer)}`);$("lectureQuery").value="";
});
