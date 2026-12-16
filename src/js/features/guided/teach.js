function advisingGrid(){
 return `<fieldset id="advisingGrid" class="item stack"><legend>Change who advises whom</legend>
 <table><thead><tr><th>Adviser</th><th>Mira</th><th>Jo</th></tr></thead><tbody>${["Ravi","Bea"].map((name,i)=>`<tr><th>${name}</th>${["Mira","Jo"].map((student,j)=>`<td><input type="checkbox" aria-label="${name} advises ${student}" ${i===j?"checked":""}></td>`).join("")}</tr>`).join("")}</tbody></table><output aria-live="polite"></output></fieldset>`;
}
function updateAdvisers(){
 const box=$("advisingGrid");if(!box)return;
 const [a,b,c,d]=Array.from(box.querySelectorAll("input"),el=>el.checked);
 const each=(a||c)&&(b||d),shared=(a&&b)||(c&&d),one=a!==c&&b!==d;
 box.querySelector("output").innerHTML=[["Each student has an adviser",each],["One adviser covers both",shared],["Each has exactly one",one]].map(([s,v])=>`<div class="spread">${s}<b class="${v?"good":"muted"}">${v?"True":"False"}</b></div>`).join("");
}
$("guidedView").addEventListener("change",e=>{if(e.target.closest("#advisingGrid"))updateAdvisers();});
function lessonText(t){
 return String(t).split(/\n+|(?<=\.)\s+(?=Step \d)/).filter(Boolean).map(s=>`<p class="lessonCopy${/^[∀∃¬(]|^[A-Z]\([a-z]/.test(s)&&s.length<125?" expression":""}">${esc(s.trim())}</p>`).join("");
}
function renderTeaching(c,u){
 const b=u.body;
 const intro=b.problem.replace(/^Puzzle[.:]\s*/i,"");
 const why=Array.isArray(b.sections)?b.sections.map(x=>`<h3>${esc(x.title)}</h3>${lessonText(x.text)}`).join(""):lessonText(b.why);
 return `<div class="lessonOpening">${lessonText(intro)}</div>${why}
 <h3>Worked example</h3>${lessonText(b.example)}
 <h3>What changes?</h3>${lessonText(b.contrast)}
 ${c.id==="predicate-foundations"&&[5,6,7].includes(c.at)?advisingGrid():""}
 `;
}
function focusedGoal(r){
 return hasText(r?.goal)&&r.goal.length<=280&&hasText(r.name)&&r.name.length<=160&&Object.hasOwn(paths,r.mode);
}
function focusedLesson(b){
 return b&&hasText(b.problem)&&b.problem.length<=220&&Array.isArray(b.sections)&&b.sections.length>=2&&b.sections.length<=6&&b.sections.every(s=>hasText(s?.title)&&s.title.length<=80&&hasText(s.text)&&s.text.length<=1600)&&hasText(b.example)&&hasText(b.contrast)&&b.contrast.length<=800&&Array.isArray(b.tasks)&&b.tasks.length>=1&&b.tasks.length<=3&&b.tasks.every(t=>hasText(t?.question)&&t.question.length<=650&&hasText(t.answer)&&hasText(t.reason)&&!/\(b\).*\(c\)/is.test(t.question))&&new Set(b.tasks.map(t=>taskSignature(t.question))).size===b.tasks.length;
}
