/* How the lessons connect: core/course-map.js decides where everything goes, and this draws it. Tap a lesson to see what it builds on. */
let mapPick={course:"",i:0};
const lessonParents=c=>{
 const owner=new Map(c.lessons.flatMap((u,i)=>(u.skills||[]).map(s=>[s.id,i])));
 return c.lessons.map((u,i)=>[...new Set((u.requires||[]).map(id=>owner.get(id)).filter(n=>n!=null&&n<i))].sort((a,b)=>a-b));
};
const lessonState=(c,u,i)=>(u.skills||[]).some(s=>s.gap&&!s.gap.resolved)?["gap","Needs review"]:u.done?["done","Passed"]:i===c.at?["now","You’re here"]:["",""];
const andList=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a.at(-1);
const pickedLesson=c=>{const i=mapPick.course===c.id?mapPick.i:c.at;return Math.max(0,Math.min(c.lessons.length-1,i));};
function mapHtml(c){
 const parents=lessonParents(c),map=courseMap(parents),pick=pickedLesson(c);
 const lit=links=>links.some(l=>mapLit(map,parents,pick,l))?" lit":"",near=i=>parents[pick].includes(i)||parents[i].includes(pick);
 const card=({i,x,w},left,pair)=>{
  const u=c.lessons[i],[state,words]=lessonState(c,u,i),from=parents[i].map(n=>n+1);
  return `<button type="button" class="map-card ${state}${near(i)?" near":""}${pair?" pair":""}" style="margin-left:${(x-w/2-left).toFixed(2)}%;width:${w}%" data-act="map-pick" data-course="${esc(c.id)}" data-i="${i}" aria-pressed="${i===pick}" aria-label="${esc(`Lesson ${i+1}. ${u.name}${/[.?!]$/.test(u.name)?"":"."}${words?` ${words}.`:""}${from.length?` Builds on ${andList(from)}.`:""}`)}">
   <span class="map-n">${i+1}</span><span class="map-name">${esc(u.name)}</span>${words?`<small>${words}</small>`:""}</button>`;
 };
 return map.rows.map((r,k)=>{
  let left=0;
  const cards=r.cards.map(x=>{const html=card(x,left,r.cards.length>1);left=x.x+x.w/2;return html;}).join("");
  // Lit arrows are drawn last, so they lie on top where two cross.
  const joins=[...(map.joins[k]||[])].map(j=>({...j,on:lit(j.links)})).sort((a,b)=>a.on.length-b.on.length);
  return `<div class="map-row">${r.lanes.length?`<svg class="map-lanes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${r.lanes.map(l=>`<path class="${lit(l.links).trim()}" d="M${l.x} 0V100"/>`).join("")}</svg>`:""}${cards}</div>`+(joins.length?`<div class="map-join" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${joins.map(j=>`<path class="${j.on.trim()}" d="M${j.x1} 0C${j.x1} 55 ${j.x2} 45 ${j.x2} 100"/>`).join("")}</svg>${joins.filter(j=>j.arrow).map(j=>`<i class="${j.on.trim()}" style="left:${j.x2}%"></i>`).join("")}</div>`:k<map.rows.length-1?`<div class="map-space"></div>`:"");
 }).join("");
}
function mapInfoHtml(c){
 const i=pickedLesson(c),u=c.lessons[i],parents=lessonParents(c),next=c.lessons.map((_,n)=>n).filter(n=>parents[n].includes(i)),[,words]=lessonState(c,u,i);
 const names=(label,list)=>list.length?`<div class="map-links"><span class="small muted">${label}</span>${list.map(n=>`<button type="button" class="link" data-act="map-pick" data-course="${esc(c.id)}" data-i="${n}">${n+1} · ${esc(c.lessons[n].name)}</button>`).join("")}</div>`:"";
 return `<span class="eyebrow">Lesson ${i+1} of ${c.lessons.length}${words?" · "+words:""}</span><strong>${esc(u.name)}</strong>${u.goal?`<p class="small muted">${esc(u.goal)}</p>`:""}
 ${names("Builds on",parents[i])}${names("Leads to",next)}
 ${(u.skills||[]).length?`<div class="map-skills"><span class="small muted">Skills</span>${u.skills.map(s=>`<div class="small">${esc(s.name)} · ${skillLabel(s)}${skillScore(s)==null?"":`<meter min="0" max="5" value="${skillScore(s)}" aria-label="Level"></meter>`}${skillDetail(s)}</div>`).join("")}</div>`:""}
 ${u.body&&i!==c.at?`<div>${courseButton("revisit","Open lesson",false,i)}</div>`:""}`;
}
function curriculumMap(c){
 if(!c.lessons.length)return "";
 return `<details class="item"><summary>How the lessons connect</summary><div class="stack"><p class="small muted">${c.lessons.length>1?"Each arrow leads to a lesson that builds on the one above. Tap a lesson for details.":"This course has one lesson."}</p>
 <div class="map" data-map="${esc(c.id)}">${mapHtml(c)}</div><div class="map-info" aria-live="polite">${mapInfoHtml(c)}</div></div></details>`;
}
actions["map-pick"]=el=>{
 const c=courses().find(x=>x.id===el.dataset.course),box=el.closest("details")?.querySelector(".map"),i=+el.dataset.i;if(!c?.lessons[i]||!box)return;
 mapPick={course:c.id,i};box.innerHTML=mapHtml(c);box.nextElementSibling.innerHTML=mapInfoHtml(c);
 box.querySelector(`[data-i="${i}"]`)?.focus({preventScroll:true});
};
