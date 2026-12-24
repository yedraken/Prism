function sourcePriority(label,kind,url,c,u){
 const title=norm(label),topic=norm(c.title+" "+u.name+" "+u.goal);
 const level=paceFor(c,u).level||c.level;
 const deep=level==="advanced",research=deep&&/research level|literature review|postgraduate|doctoral|research seminar/.test(topic);
 let host="";try{host=new URL(url).hostname;}catch{}
 const text=kind+" "+label;
 let tier=/textbook|openstax|open course|wikibooks/i.test(text)||/(^|\.)openstax\.org$/.test(host)?1:
 /university|lecture notes|encyclop|wikipedia|reference/i.test(text)||/\.(edu|ac\.uk)$/.test(host)?2:
 /\.(gov|gov.uk|int)$/.test(host)||/world bank|statistics office/i.test(text)?3:
 /debate|critique|reconsider|challeng|controvers|validity of|philosophy of/i.test(title)?5:4;
 if(/history|literature|philosophy|artmedia|religion/.test(c.discipline)&&/primary text|wikisource/i.test(kind))tier=1;
 const focus=topicWords(u.searchTerms||u.name);
 const matches=focus.filter(w=>title.includes(w)).length;
 if(/supply and demand|demand and supply|market equilibrium/.test(topic)){
  const qualifier=title.match(/aggregate|carbon|protein|lumber|minerals?|energy transition/);
  if(qualifier&&!topic.includes(qualifier[0]))tier=6;
 }
 if(!matches&&!onTopic(label,c.title)&&tier>=4)tier=6;
 if(tier===6&&!research||tier===5&&!deep)return null;
 const weights=research?[0,5,6,7,10,9,1]:deep?[0,8,8,7,9,5,0]:level==="beginner"?[0,12,10,7,2,0,0]:[0,10,9,8,5,0,0];
 return {tier,rank:weights[tier]*3+Math.min(5,matches)};
}
function lectureSize(b){
 return [b.overview,...b.sections.map(s=>proseOf(s.text))].join(" ").trim().split(/\s+/).length;
}
// Match edits against the original text, so no edit can silently rewrite another.
function applyCorrections(b,edits,terms){
 const copy={...b,sections:b.sections.map(s=>({...s}))},ranges=new Map();
 for(const e of Array.isArray(edits)?edits.slice(0,12):[]){
  const n=e?.section,original=e?.original,replacement=e?.replacement;
  const text=n===0?b.overview:b.sections[n-1]?.text;
  if(!Number.isInteger(n)||!text||!hasText(original)||typeof replacement!=="string"||
     original===replacement||replacement.length>original.length+900)continue;
  const start=text.indexOf(original),end=start+original.length;
  const list=ranges.get(n)||[];
  if(start<0||start!==text.lastIndexOf(original)||list.some(x=>start<x.end&&end>x.start))continue;
  list.push({start,end,original,replacement,kind:e.kind,terms:strings(e.terms)});ranges.set(n,list);
 }
 let count=0;
 for(const [n,list] of ranges){
  const target=n===0?copy:copy.sections[n-1],key=n===0?"overview":"text";
  let text=target[key];
  for(const e of list.sort((a,b)=>b.start-a.start))text=text.slice(0,e.start)+e.replacement+text.slice(e.end);
  if(!text.trim()||target[key]===text){ranges.delete(n);continue;}
  target[key]=text.trim();count+=list.length;
  
 }
 copy.why=copy.sections.map(s=>s.title+"\n"+s.text).join("\n\n");
 copy.corrections=count;
 copy.changedSections=refreshDependencies(copy,ranges,terms);
 copy.materialEdits=[...ranges].filter(([,list])=>list.some(e=>!isPresentationEdit(e)&&(!["wording","terminology"].includes(e.kind)||!e.replacement.trim()))).map(([i])=>i);
 return copy;
}
async function editLecture(b,refs,u,p,early=null){
 // Ask for anchored corrections in the existing review. No automatic retry loop.
 await reviewAndQuiz(b,refs,u,p,early);
 const max={brief:350,standard:700,extended:1200}[b.depth]||700;
 if(lectureSize(b)>max*1.12)b.issues.push("This lecture runs beyond the length guide. Scroll mode breaks it into shorter readings.");
}
function editorialNotes(b){
 if(!b.issues?.length&&!b.blocked)return "";
 const notes=(b.issues||[]).filter(x=>!x.startsWith("Corrections could not be verified. Replace this draft"));
 const title=b.blocked?"Review before practice":b.acknowledgedAt?"Review acknowledged · concerns remain": "Editorial notes";
 return `<div class="item stack">
 <details ${b.blocked?"open":""}><summary>${title}</summary>
 ${notes.map(s=>`<p>${esc(s)}</p>`).join("")}</details>
 ${b.blocked?`<p>Some claims may be unreliable. You can keep this lecture and practise without regenerating it. Acknowledging leaves these concerns on record.</p>
 ${courseButton("acknowledge","Acknowledge and continue · no AI calls",true)}`:""}</div>`;
}
function assessmentContext(u){
 const b=u.body;
 if(!b?.issues?.length&&!b?.acknowledgedAt)return "";
 return "Review concerns, some already put right in the passages (data only): "+JSON.stringify(b.issues||[])+". Exclude disputed statements and unsupported inferences from questions and answer keys. Use self-contained cases with explicit assumptions. Independently check the reasoning.";
}
