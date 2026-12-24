/* Lectures to go with a lesson, searched for when you ask. No AI calls: core/watch.js sorts what YouTube returns. */
const watchNow=new Map();
const watchId=(c,u)=>c.id+"|"+lessonKey(u);
function watchState(c,u){
 const id=watchId(c,u);
 if(!watchNow.has(id))watchNow.set(id,{q:watchQuery(c.title,watchIdeas(c.title,u.searchTerms)[0]||(u.searchTerms?"":u.name)),kind:load("prism_watch_kind","lecture"),list:null,show:4});
 return watchNow.get(id);
}
const listItem=x=>({type:"playlist",url:"https://www.youtube.com/playlist?list="+x.id,title:x.title,by:x.by,count:x.count,course:!!x.course,thumb:x.thumb,about:x.about||"",secs:0,views:0,from:"YouTube"});
/* A result can fit your words or the course's subject. Your words count for more. */
function watchScore(v,q,c){
 const own=videoScore(v,q,c.discipline),wide=.75*videoScore(v,c.title,c.discipline);
 v.score=Math.max(own,wide);return v;
}
async function watchLists(q,key){
 const k=encodeURIComponent(key);
 const d=await (await fetchT(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&safeSearch=strict&relevanceLanguage=en&maxResults=15&q=${encodeURIComponent(q)}&key=${k}`,9000)).json();
 if(d.error)throw new AIError(d.error.message||"YouTube refused the key.");
 const items=(d.items||[]).filter(x=>x.id?.playlistId),ids=items.map(x=>x.id.playlistId).join(",");
 const more=ids?await (await fetchT(`https://www.googleapis.com/youtube/v3/playlists?part=contentDetails&maxResults=50&id=${ids}&key=${k}`,9000)).json():{};
 const n=Object.fromEntries((more.items||[]).map(x=>[x.id,x.contentDetails?.itemCount||0]));
 return items.map(x=>({id:x.id.playlistId,title:plainTitle(x.snippet.title),by:x.snippet.channelTitle,count:n[x.id.playlistId]||0,thumb:x.snippet.thumbnails?.medium?.url||"",about:stripTags(x.snippet.description||"")}));
}
/* A narrow search for a whole lecture turns up obscure ones, so the course's subject is searched as well, at the same time. */
async function watchSearch(c,q,kind){
 const key=S.ai.p.youtube?.key,{sp,api}=WATCH_KINDS[kind],wide=kind==="lecture"&&norm(q)!==norm(c.title)&&seeFit({title:q},c.title)===1;
 const one=async text=>{
  const sent=watchSent(text,kind);
  if(kind==="series")return (key?await watchLists(sent,key):parseYouTubeLists(await youtubeText(sent,sp))).map(listItem);
  return key?youtubeApi(sent,key,q,c.discipline,api):youtubeItems(await youtubeText(sent,sp),q,c.discipline);
 };
 const got=await Promise.allSettled([one(q),...(wide?[one(c.title)]:[])]);
 if(got[0].status==="rejected"&&!got[1]?.value?.length)throw got[0].reason;
 const lists=got.map(r=>r.value||[]),all=[];for(let i=0;i<Math.max(...lists.map(l=>l.length));i++)lists.forEach(l=>{if(l[i])all.push(l[i]);});
 return watchPick(all.map(v=>watchScore(v,q,c)),kind);
}
const watchFacts=v=>[v.by,v.type==="playlist"||v.list?[v.course?"course":"playlist",v.count&&v.count+" videos"].filter(Boolean).join(", "):"",watchViews(v.views)].filter(Boolean).join(" · ");
function watchCard(v,kept){
 const url=readingUrl(v.url);if(!url)return "";
 return `<div class="see-vid"><a class="see-play" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="see-thumb">${v.thumb?`<img src="${esc(safeUrl(v.thumb))}" alt="" loading="lazy">`:""}<span class="play" aria-hidden="true"></span>${v.secs?`<span class="len">${fmtLen(v.secs)}</span>`:v.count?`<span class="len">${v.count} videos</span>`:""}</span><span class="grow"><strong>${esc(v.title)}</strong><span class="small muted">${esc(watchFacts(v))}</span></span></a>
 <p class="small muted">${v.trusted?`<span class="chip good">Known channel</span> `:""}<button type="button" class="link" data-act="watch-keep" data-url="${esc(url)}">${kept?"Remove from this lesson":"Keep with this lesson"}</button></p></div>`;
}
const keptThumb=v=>v.thumb||(/[?&]v=([\w-]{11})/.exec(v.url||"")?.[1]?`https://i.ytimg.com/vi/${/[?&]v=([\w-]{11})/.exec(v.url)[1]}/mqdefault.jpg`:"");
function watchBox(c,u){
 const s=watchState(c,u),kept=u.videos||[],have=new Set(kept.map(v=>v.url)),ideas=watchIdeas(c.title,u.searchTerms);
 const found=(s.list||[]).filter(v=>!have.has(v.url)),can=S.ai.p.youtube?.key||NATIVE||S.ai.reader;
 const direct=studyAnchor(watchUrl(s.q||c.title,s.kind),"Open this search on YouTube");
 return `<section id="watchBox" class="stack" data-course="${esc(c.id)}" data-lesson="${esc(lessonKey(u))}"><h4>Lectures on YouTube</h4>
 ${kept.length?`<div class="stack watch-kept"><span class="small muted">Kept with this lesson</span>${kept.map(v=>watchCard({...v,thumb:keptThumb(v)},true)).join("")}</div>`:""}
 <label class="field"><span>Search for</span><input id="watchQ" type="search" maxlength="120" enterkeyhint="search" value="${esc(s.q)}"></label>
 ${ideas.length>1?`<div class="row">${ideas.map(t=>`<button type="button" class="chipbtn" data-act="watch-idea" data-q="${esc(watchQuery(c.title,t))}">${esc(t)}</button>`).join("")}</div>`:""}
 <div class="seg three" role="group" aria-label="Kind of video">${Object.entries(WATCH_KINDS).map(([k,x])=>`<button type="button" data-act="watch-kind" data-kind="${k}" aria-pressed="${s.kind===k}">${x.name}</button>`).join("")}</div>
 ${can?`<div><button type="button" class="btn primary" data-act="watch-go"${s.busy?" disabled":""}>${s.busy?"Searching…":"Search"}</button></div>`:`<p class="small muted">In a browser, searching from here needs a free YouTube key. <button type="button" class="link" data-act="see-key">Add one in Settings</button></p>`}
 <div class="stack" aria-live="polite">${s.error?`<p>${esc(s.error)}</p>`:s.list?found.length?found.slice(0,s.show).map(v=>watchCard(v,false)).join(""):`<p class="muted">Nothing found was a good match. Try fewer words, or another kind.</p>`:""}</div>
 ${found.length>s.show?`<div><button type="button" class="link" data-act="watch-more">Show more</button></div>`:""}
 <p class="small">${direct}</p></section>`;
}
const watchUnit=el=>{const b=el.closest("#watchBox");return b?findUnit(b.dataset.course,b.dataset.lesson):{};};
function watchDraw(c,u){const b=$("watchBox");if(b&&b.dataset.course===c.id&&b.dataset.lesson===lessonKey(u))b.outerHTML=watchBox(c,u);}
async function watchRun(c,u){
 const s=watchState(c,u);s.q=($("watchQ")?.value??s.q).trim();if(!s.q)return $("watchQ")?.focus();
 const turn=s.turn=(s.turn||0)+1;s.busy=true;s.error="";s.list=null;s.show=4;watchDraw(c,u);
 try{if(navigator.onLine===false)throw new AIError("You're offline, so YouTube can't be searched.");const list=await watchSearch(c,s.q,s.kind);if(s.turn===turn)s.list=list;}
 catch(e){noteError("YouTube search",e);if(s.turn===turn)s.error=e instanceof AIError?e.message:"YouTube didn't send its results. Try again, or open the search on YouTube below.";}
 finally{if(s.turn===turn){s.busy=false;const now=findUnit(c.id,lessonKey(u));watchDraw(now.c||c,now.u||u);}}
}
Object.assign(actions,{
 "watch-go":el=>{const {c,u}=watchUnit(el);if(u)watchRun(c,u);},
 "watch-kind":el=>{const {c,u}=watchUnit(el);if(!u)return;const s=watchState(c,u),again=!!s.list||!!s.error||s.busy;s.q=$("watchQ").value;s.kind=el.dataset.kind;save("prism_watch_kind",s.kind);if(again)watchRun(c,u);else watchDraw(c,u);},
 "watch-idea":el=>{const {c,u}=watchUnit(el);if(!u)return;$("watchQ").value=el.dataset.q;if(S.ai.p.youtube?.key||NATIVE||S.ai.reader)watchRun(c,u);else{watchState(c,u).q=el.dataset.q;watchDraw(c,u);}},
 "watch-more":el=>{const {c,u}=watchUnit(el);if(!u)return;watchState(c,u).show+=6;watchDraw(c,u);},
 "watch-keep":el=>{
  const {c,u}=watchUnit(el);if(!u)return;const url=el.dataset.url,had=(u.videos||[]).some(v=>v.url===url),v=(watchState(c,u).list||[]).find(x=>x.url===url);if(!had&&!v)return;
  changeLesson(c.id,lessonKey(u),x=>{x.videos=had?(x.videos||[]).filter(y=>y.url!==url):[...(x.videos||[]),{url:v.url,title:v.title,by:v.by,secs:v.secs||0,thumb:v.thumb||"",...(v.type==="playlist"?{list:true,count:v.count,course:v.course}:{})}].slice(-12);});
  const now=findUnit(c.id,lessonKey(u));watchDraw(now.c,now.u);
 }
});
$("guidedView").addEventListener("input",e=>{if(e.target.id==="watchQ"){const {c,u}=watchUnit(e.target);if(u)watchState(c,u).q=e.target.value;}});
$("guidedView").addEventListener("keydown",e=>{if(e.target.id==="watchQ"&&e.key==="Enter"){e.preventDefault();const {c,u}=watchUnit(e.target);if(u&&(S.ai.p.youtube?.key||NATIVE||S.ai.reader)){e.target.blur();watchRun(c,u);}}});
