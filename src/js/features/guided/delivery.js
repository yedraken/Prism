// Independent timers avoid attributing parallel jobs to one another.
const runMeters=new WeakMap();
function timedCall(meter,stage){
 return async(prompt,opt={})=>{
  if(!meter)return ai(prompt,opt);
  const budget=meter.budget;
  if(budget){
   if(budget.coolUntil>Date.now())await new Promise(r=>setTimeout(r,budget.coolUntil-Date.now()));
   if(budget.halt||budget.used>=budget.cap)throw Object.assign(Error("Benchmark call limit reached."),{capped:true});
   budget.used++;
   opt={...opt,background:true,noRetry:true,fresh:true};
  }
  const start=performance.now(),event={stage,startMs:Math.round(start-meter.start)};
  meter.events.push(event);
  let result;
  try{
   result=await ai(prompt,opt);event.ok=true;return result;
  }catch(err){
   event.ok=false;event.status=err.status||0;
   if(budget&&(err.status===429||err.capped)){
    if(err.status===429){budget.workers=1;budget.coolUntil=Date.now()+10000;}
    else budget.halt=true;
   }
   throw err;
  }finally{
   event.ms=Math.round(performance.now()-start);
   event.tokens=opt.meta?.inTok||estTokens(prompt);
   event.tokens+=outputTokens(opt.meta,JSON.stringify(result||""));
  }
 };
}
function elapsed(m){return Math.round(performance.now()-m.start);}
function teachingMeter(){return {start:performance.now(),events:[]};}
function timePanel(b){
 if(!b.timing)return "";
 const t=b.timing,sec=v=>(v/1000).toFixed(1)+" s";
 return `<details class="small"><summary>Ready in ${sec(t.ready)} · performance</summary>
 <p>Reading search ${sec(t.search)} · First readable draft ${sec(t.first??t.draft)} · Reviewed lecture ${sec(t.ready)}</p>
 ${t.events.map(x=>`<div>${esc(x.stage)} · ${sec(x.ms)} · ~${x.tokens} tokens ${x.ok?"":"· incomplete"}</div>`).join("")}
 <small>Parallel stages overlap. Token counts are estimates, not billing data.</small></details>`;
}
function withinTime(promise,ms,fallback){
 let timer;
 return Promise.race([promise,new Promise(resolve=>{timer=setTimeout(()=>resolve(fallback),ms);})]).finally(()=>clearTimeout(timer));
}
function compactSources(refs,mode){
 const limit=mode==="academic"?3300:mode==="fast"?900:1550;
 return refs.slice(0,mode==="academic"?7:mode==="fast"?2:5).map(x=>({...x,text:x.text.slice(0,limit)}));
}
function localCards(b){
 for(const s of b.sections){
  const words=proseOf(s.text),lead=words.match(/^.{24,460}?[.!?](?=\s|$)/s)?.[0]||words;
  if(!s.micro?.idea)s.micro={...s.micro,idea:lead};
 }
}
function fallbackChecks(b,u,p){
 localCards(b);
 if(b.blocked)return;
 for(const s of b.sections)if(!s.check){
  s.check={...freePrompt(s,u,{title:p.topic||"",discipline:p.discipline}),local:true};
 }
}
function finishExtras(c,u,p,extras){
 const token=u.body.generation;
 const apply=()=>{
  if(courseWorking){setTimeout(apply,250);return;}
  const list=savedCourses(),now=list.find(x=>x.id===c.id),unit=now?.lessons.find(x=>x.body?.generation===token);
  if(!unit||unit.body.blocked)return;
  const body=unit.body;
  if(extras.videos)unit.videos=extras.videos;
  if(extras.quiz){
   const visible=S.tab==="guided"&&courses()[0]?.id===c.id&&now.lessons[now.at]===unit;
   const untouched=q=>{
    if(!visible)return true;
    const box=$("guidedView").querySelector(`[data-quiz="${q?.number-1}"]`);
    return !box||(!box.contains(document.activeElement)&&!box.querySelector("textarea")?.value);
   };
   mergeChecks(body,unit,{items:extras.quiz.items.filter(untouched),repairs:extras.quiz.repairs?.filter(untouched)},p);
   body.timing.events=p.meter.events;
  }
  now.edited=Date.now();now.rev=(now.rev||0)+1;
  if(!saveCourses(list))return;
  if(S.tab!=="guided"||courseScreen==="new"||courses()[0]?.id!==c.id||now.lessons[now.at]!==unit||unit.phase)return;
  // Never replace a response or move a reader to the top of a new page.
  if(extras.quiz)body.sections.forEach((s,i)=>{
   const box=$("guidedView").querySelector(`[data-quiz="${i}"]`);
   if(box&&s.check?.criteria&&!unit.responses?.[i]&&!box.contains(document.activeElement)&&!box.querySelector("textarea")?.value)
    {box.outerHTML=retrieval(s,unit,i,now);const card=$("cardStream")?.querySelector(`[data-check="${i}"]`);if(card&&card.querySelector("[data-bite-back]")?.hidden)biteChecked(now,unit,i);}
  });
  const container=$("guidedExtras");
  if(container&&extras.videos)container.innerHTML=furtherStudy(now,unit);
 };
 setTimeout(apply,0);
}
function recordLateExtras(c,u,p){
 for(const [name,job] of Object.entries(p.late||{})){
  job.then(value=>{if(value)finishExtras(c,u,p,{[name]:value});}).catch(()=>{});
 }
}
function isPresentationEdit(e){
 const strip=s=>s.normalize("NFKC").replace(/[ \t\r\n“”"‘’]/g,"").replace(/[.。]$/,"");
 return strip(e.original)===strip(e.replacement);
}
function refreshDependencies(copy,changes,terms){
 const changed=new Set();
 for(const [i,edits] of changes){
  if(!edits.some(e=>!isPresentationEdit(e)))continue;
  changed.add(i);
  if(i){
   const s=copy.sections[i-1];
   const keep=edits.every(e=>isPresentationEdit(e)||["wording","terminology"].includes(e.kind)&&e.replacement.trim());
   if(keep){
    for(const k of ["micro","check"])if(s[k]){
     const replace=x=>typeof x==="string"?edits.reduce((v,e)=>v.replaceAll(e.original,()=>e.replacement),x):Array.isArray(x)?x.map(replace):x;
     s[k]=Object.fromEntries(Object.entries(s[k]).map(([key,val])=>[key,replace(val)]));
    }
   }else{
    delete s.check;s.micro={idea:s.text};
   }
  }
 }
 if((changed.size||terms?.length)&&copy.keyTerms?.length){
  const fixes=new Map((Array.isArray(terms)?terms:[]).filter(t=>hasText(t?.term)&&hasText(t.meaning)).map(t=>[norm(t.term),t.meaning]));
  const edits=[...changes.values()].flat().filter(e=>!isPresentationEdit(e));
  copy.keyTerms=copy.keyTerms.flatMap(t=>{
   const term=norm(t.term);
   if(fixes.has(term))return [{...t,meaning:fixes.get(term)}];
   const conflict=edits.some(e=>e.kind!=="wording"&&(norm(e.original).includes(term)||norm(t.meaning).includes(norm(e.original))||e.terms?.some(x=>norm(x)===term)));
   return conflict?[]:[t];
  });
 }
 return [...changed];
}
function mergeChecks(b,u,result,p,repaired=false){
 if(!Array.isArray(result?.items)||b.blocked)return;
 const usable=result.items.filter(q=>{
  const i=q?.number,s=b.sections[i-1];if(!s||!hasText(q.quote)||u.responses?.[i-1])return false;
  if(b.materialEdits?.includes(i)&&!repaired)return false;
  return true;
 });
 attachQuiz(b,u,usable,p);
 if(result.repairs?.length)mergeChecks(b,u,{items:result.repairs},p,true);
 for(const item of usable){
  const s=b.sections[item.number-1];
  if(s.check?.question===item.question&&item.micro?.idea)s.micro=readMicro(item.micro);
 }
}
