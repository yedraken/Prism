function isPredicateLesson(topic,u,b){
 return /predicate logic|first.order logic|quantif(?:ier|ied)|universal instantiation/i.test([topic,u.name,u.goal,b.title].join(" "));
}
function logicBuilder(){
 return `<aside class="item stack" data-countermodel>
 <strong>Test a countermodel</strong>
 <p>All humans are mortal. Socrates is human. Must he be mortal? Toggle the predicates to try to keep both premises true and the conclusion false.</p>
 <div class="expression">1. ∀x (H(x) → M(x))<br>2. H(s)<br>3. H(s) → M(s) · instantiate 1<br>4. M(s) · modus ponens, 2 and 3</div>
 <table><thead><tr><th>Object</th><th>Human</th><th>Mortal</th></tr></thead><tbody>
 ${["Socrates","Plato","Object C"].map((name,i)=>`<tr><th>${name}</th>${["Human","Mortal"].map((v,j)=>`<td><input type="checkbox" aria-label="${name} · ${v}" ${i!==2||j?"checked":""}></td>`).join("")}</tr>`).join("")}</tbody></table>
 <label>Inference<select data-rule><option>H(s) therefore M(s)</option><option>M(s) therefore H(s)</option></select></label>
 <output aria-live="polite">${modelVerdict([true,true,true,true,false,true],false)}</output>
 <details><summary>Why change the direction?</summary>The first inference is valid for any interpretation satisfying both premises. A finite search alone cannot prove validity. For the converse, make Socrates mortal but not human.</details></aside>`;
}
function modelVerdict(bits,reverse){
 const universal=bits.every((v,i)=>i%2||!v||bits[i+1]);
 const premise=bits[reverse?1:0],conclusion=bits[reverse?0:1];
 return `Universal: ${universal}. Singular premise: ${premise}. Conclusion: ${conclusion}. ${universal&&premise&&!conclusion?"Countermodel found.":!universal||!premise?"At least one premise fails.":"The conclusion holds."}`;
}
$("guidedView").addEventListener("change",e=>{
 const box=e.target.closest("[data-countermodel]");if(!box)return;
 box.querySelector("output").textContent=modelVerdict([...box.querySelectorAll("input")].map(x=>x.checked),box.querySelector("select").selectedIndex===1);
});
function gradingRules(){
 return "Return marks for 2–4 distinct criteria in points, each with label, earned, possible (positive integer) and reason. Award partial credit for valid steps. Mark missing, incorrect or contradictory reasoning explicitly. Pass only when the core inference is valid and at least 70% of points are earned. Never accept a fatal contradiction on total alone.";
}
function scoredReply(r){
 const points=r?.points;
 if(!Array.isArray(points)||points.length<2||points.length>6||points.some(x=>!hasText(x?.label)||!hasText(x.reason)||!Number.isInteger(x.possible)||x.possible<1||x.possible>20||!Number.isFinite(x.earned)||x.earned<0||x.earned>x.possible))return {...r,points:null};
 const sum=k=>points.reduce((n,x)=>n+x[k],0);
 const got=sum("earned"),total=sum("possible");
 return {...r,points,got,total,pass:r.pass===true&&got>=.7*total};
}
function pointBreakdown(r){
 if(!r?.points?.length)return "";
 return `<div class="item"><strong>${r.got} / ${r.total} points</strong>${r.points.map(x=>`<p>${esc(x.label)} · ${x.earned}/${x.possible}<br>${esc(x.reason)}</p>`).join("")}</div>`;
}
function questionQuality(t,seen){
 if(t.question.trim().split(/\s+/).length>110)return "Shorten the student question to 90 words or fewer.";
 if(/acceptable answers|accept (?:a |any )?defensible|award (?:full |partial )?(?:credit|marks)|mark(?:ing)? scheme|deduct points/i.test(t.question))return "Remove instructions for markers.";
 const form=asText(t.operation).toLowerCase().trim();
 if(form&&seen.has(form))return "Use a different reasoning operation.";
 if(form)seen.add(form);
 return "";
}
function skillStage(s){
 if(s.history?.some(h=>h.pass&&h.independent&&h.level>=3)&&skillScore(s)>=4&&(!s.gap||s.gap.resolved))return "Mastered";
 if(s.history?.some(h=>h.kind!=="diagnostic"))return "Practised";
 return s.stage||"Planned";
}
