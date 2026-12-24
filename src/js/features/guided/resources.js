function lessonSearch(c,u){
 const topic=c.title.trim(),focus=(u.searchTerms||u.name).trim();
 return norm(topic)===norm(focus)?topic:`${topic} ${focus}`;
}
function readingUrl(raw){
 try{
   const link=new URL(raw);
   return link.protocol==="https:"&&!link.username&&!link.password?link.href:"";
 }catch{return "";}
}
function studyAnchor(url,text){
 const href=readingUrl(url);
 return href?`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`:"";
}
function furtherStudy(c,u){
 const query=lessonSearch(c,u),q=encodeURIComponent(query);
 const scholar="https://scholar.google.com/scholar?q=";
 const reading=(u.reading||[]).map(r=>{
   const name=typeof r==="string"?r:r.label;
   return name?studyAnchor(readingUrl(r.url)||scholar+encodeURIComponent(name),name):"";
 }).filter(Boolean);
 const fields=c.discipline==="philosophy"?studyAnchor("https://plato.stanford.edu/search/searcher.py?query="+encodeURIComponent(c.title),"Search Stanford Encyclopedia of Philosophy"):"";
 return `<aside id="lessonLinks" class="item stack">
 <h3>Further reading &amp; watching</h3>
 ${watchBox(c,u)}
 <div class="stack"><h4>Read</h4>${reading.join("")}
 ${fields}${studyAnchor("https://en.wikipedia.org/wiki/Special:Search?search="+encodeURIComponent(c.title),"Look up "+c.title+" on Wikipedia")}
 ${studyAnchor(scholar+q,"Search Google Scholar for this lesson")}</div>
 <div class="row"><button class="btn" data-act="refresh-reading">Find related reading</button></div>
 <p class="small muted" role="status">${esc(u.resourceStatus||"Searches public abstracts. Results are suggestions for further study.")}</p></aside>`;
}
async function lessonVideos(c,u){
 const topic=lessonSearch(c,u),key=S.ai.p.youtube?.key;
 if(!key&&!NATIVE&&!S.ai.reader)return [];
 const q=`${watchQuery(c.title,watchIdeas(c.title,u.searchTerms)[0]||topic)} ${u.mode==="formal"?"worked examples":"lecture"}`;
 const hits=key?await youtubeApi(q,key,c.title,c.discipline):await youtubePage(q,c.title,c.discipline);
 const seen=new Set();
 return hits.filter(v=>{
  if(!/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(v.url)||seen.has(v.url)||!v.title||v.secs&&v.secs<90)return false;
  seen.add(v.url);
  return onTopic(v.title+" "+(v.about||""),c.title)||onTopic(v.title,u.searchTerms||u.name)&&topicWords(u.searchTerms||u.name).length>=2;
 }).sort((a,b)=>b.score-a.score).slice(0,3).map(({url,title,by,secs})=>({url,title,by,secs}));
}
function readingList(items){
 const seen=new Set(),list=[];
 for(const r of items){
   const label=typeof r==="string"?r:r.label,key=norm(label);
   if(!key||seen.has(key))continue;
   seen.add(key);list.push({label,url:readingUrl(r.url)});
 }
 return list.slice(0,6);
}
actions["refresh-reading"]=async el=>{
 if(courseWorking||el.disabled)return;
 const c=courses()[0],u=c?.lessons[c.at];if(!u)return;
 el.disabled=true;el.textContent="Looking for reading…";
 try{
  const found=await findEvidence(lessonSearch(c,u),c.title);
  if(!el.isConnected)return;
  const list=courses(),current=list[0],lesson=current?.lessons[current.at];
  if(current?.id!==c.id||current.at!==c.at||!lesson)return;
  lesson.reading=readingList([...found,...(lesson.reading||[])]);
  lesson.resourceStatus=found.length?"New reading is listed first.":"No new abstracts found.";
  rememberCourse(current);$("lessonLinks").outerHTML=furtherStudy(current,lesson);
 }catch(e){toast("Unable to refresh. The search links are still available.",true);}
 finally{el.disabled=false;el.textContent="Find related reading";}
};
