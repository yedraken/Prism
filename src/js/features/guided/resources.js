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
 const videos=(u.videos||[]).map(v=>studyAnchor(v.url,[v.title,v.by,fmtLen(v.secs)].filter(Boolean).join(" · "))).filter(Boolean);
 const watch=encodeURIComponent(`${query} ${u.mode==="formal"?"worked examples":"lecture"}`);
 const fields=c.discipline==="philosophy"?studyAnchor("https://plato.stanford.edu/search/searcher.py?query="+encodeURIComponent(c.title),"Search Stanford Encyclopedia of Philosophy"):"";
 return `<aside id="lessonLinks" class="item stack">
 <h3>Further reading &amp; watching</h3>
 <div class="stack"><strong>Watch</strong>${videos.join("")}
 ${studyAnchor("https://www.youtube.com/results?search_query="+watch,"Search YouTube for "+query)}</div>
 <div class="stack"><strong>Read</strong>${reading.join("")}
 ${fields}${studyAnchor("https://en.wikipedia.org/wiki/Special:Search?search="+encodeURIComponent(c.title),"Look up "+c.title+" on Wikipedia")}
 ${studyAnchor(scholar+q,"Search Google Scholar for this lesson")}</div>
 <div class="row"><button class="btn" data-act="refresh-reading">Find related resources</button></div>
 <p class="small muted" role="status">${esc(u.resourceStatus||"Searches public abstracts and, when enabled, YouTube. Results are suggestions for further study.")}</p></aside>`;
}
async function lessonVideos(c,u){
 const topic=lessonSearch(c,u),key=S.ai.p.youtube?.key;
 if(!key&&!NATIVE&&!S.ai.reader)return [];
 const q=`${topic} ${u.mode==="formal"?"worked examples":"lecture"}`;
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
 el.disabled=true;el.textContent="Looking for resources…";
 try{
  const [read,watch]=await Promise.allSettled([findEvidence(lessonSearch(c,u),c.title),lessonVideos(c,u)]);
  if(!el.isConnected)return;
  const list=courses(),current=list[0],lesson=current?.lessons[current.at];
  if(current?.id!==c.id||current.at!==c.at||!lesson)return;
  lesson.reading=readingList([...(read.value||[]),...(lesson.reading||[])]);
  if(watch.value?.length)lesson.videos=watch.value;
  lesson.resourceStatus=watch.value?.length?"Video suggestions are ranked by relevance.":lesson.videos?.length?"No new video suggestions.":"No direct video results. The YouTube search link works without an API key.";
  if(!read.value?.length)lesson.resourceStatus+=" No new abstracts found.";
  rememberCourse(current);$("lessonLinks").outerHTML=furtherStudy(current,lesson);
 }catch(e){toast("Unable to refresh. The search links are still available.",true);}
 finally{el.disabled=false;el.textContent="Find related resources";}
};
