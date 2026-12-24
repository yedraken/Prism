/* Points as you study, a daily surprise, small goals, a streak and badges. core/rewards.js does the sums.
   Everything is worked out on this device, with no AI calls. It can be switched off in Settings, under Study. */
const REWARDS_KEY="prism_rewards";
const rewardsOn=()=>S.ai?.rewards!==false;
const rewardRows=()=>load(REWARDS_KEY,[]);
const studyDays=()=>load("prism_activity",[]).filter(r=>r.ms>0).map(r=>localDay(new Date(r.at)));
const rewardState=()=>rewardTotals(rewardRows(),localDay(),studyDays());
/* What you did before there were points counts too, once. */
function rewardStart(){
 const log=load("prism_revlog",[]),all=courses().flatMap(c=>c.lessons),hist=all.flatMap(u=>(u.skills||[]).flatMap(s=>s.history||[])),n={card:log.length,saved:log.filter(r=>r.g>=3&&r.p>=0&&r.p<.7).length,skill:hist.filter(h=>h.pass&&h.kind!=="self").length,lesson:all.filter(u=>u.done).length,case:cases().filter(x=>x.reply?.sound).length,deep:deeps().filter(x=>x.doneAt).length};
 return {id:"start",at:Date.now(),day:"",xp:log.filter(r=>r.g>=3).length*POINTS.right+log.filter(r=>r.g<3).length*POINTS.card+n.skill*POINTS.skill+n.lesson*POINTS.lesson+n.case*POINTS.case+n.deep*POINTS.deep,n,rev:1};
}
/* Adds to today's row. counts is what happened, such as {card:1}. */
function reward(xp,counts={},say=true){
 if(!rewardsOn()||!window.prismReady)return;
 let device=load("prism_activity_device","");if(!device){device=uid();save("prism_activity_device",device);}
 const rows=rewardRows(),day=localDay(),id=device+"|"+day,was=rewardTotals(rows,day,studyDays());
 let row=rows.find(r=>r.id===id);if(!row){row={id,day,at:Date.now(),xp:0,n:{},rev:0};rows.push(row);}
 row.xp+=xp;row.at=Date.now();row.rev++;Object.entries(counts).forEach(([k,v])=>{row.n[k]=(row.n[k]||0)+v;});
 let now=rewardTotals(rows,day,studyDays());
 const goals=rewardGoals();let bonus=false;
 if(goals.length&&!now.day.goals&&goals.every(g=>goalNow(g,now)>=g.need)){row.xp+=POINTS.goals;row.n.goals=1;bonus=true;now=rewardTotals(rows,day,studyDays());}
 const won=badgeState(now).filter(b=>b.got&&!now.badges.has(b.id));if(won.length)row.badges=[...(row.badges||[]),...won.map(b=>b.id)];
 save(REWARDS_KEY,rows);
 if(!say)return;
 if(xp)rewardPop(xp);
 if(bonus)celebrate("All three goals done",`${POINTS.goals} extra points. That's today, done properly.`);
 if(now.level.n>was.level.n)celebrate(`Level ${now.level.n}`,now.level.name===was.level.name?`Still a ${now.level.name}, and getting better at it.`:`You're a ${now.level.name} now.`);
 if(won.length)celebrate(won[0].name,`${won[0].how}. That's a new badge${won.length>1?`, with ${won.length-1} more in Stats`:""}.`);
 const box=$("rewardStrip");if(box)box.outerHTML=rewardStrip();
}
/* The first time you open PRISM each day, on any device. */
function rewardOpen(){
 if(!rewardsOn()||!window.prismReady)return;
 const rows=rewardRows(),first=!rows.some(r=>r.id==="start");if(first)save(REWARDS_KEY,[...rows,rewardStart()]);
 const t=rewardState();if(t.day.open)return;
 reward(openPoints(t.streak.now?t.streak.n:t.streak.n+1),{open:1},!first);
 // Old work is counted quietly, and mentioned once.
 if(first){const now=rewardState();if(now.level.n>1)celebrate(`You're already level ${now.level.n}`,`What you've done so far counts: ${now.xp.toLocaleString()} points and ${now.badges.size} badge${now.badges.size===1?"":"s"}.`);}
}
/* Today's goals are picked once, so they don't move while you work on them. */
function rewardGoals(){
 const day=localDay(),kept=load("prism_goals",null);if(kept?.day===day)return kept.list;
 const c=courses()[0],u=c?.lessons[c.at],due=queue().filter(x=>!x.flagged&&(x.dueAt||0)<=Date.now()).length;
 const list=goalsFor(day,{due,ideas:u?.body&&!u.body.blocked?u.body.sections.filter((_,i)=>typeof u.responses?.[i]?.pass!=="boolean").length:0,session:!daily()?.finished&&dailyParts().some(p=>p.kind!=="new"||p.from==="section"),skills:!!u?.body&&!u.done});
 save("prism_goals",{day,list});return list;
}
/* Cards right in a row. Every fifth earns a little extra. */
let rewardRun=0;
function rewardCard(g,pred){
 if(!rewardsOn())return;
 if(g<3){rewardRun=0;return reward(POINTS.card,{card:1});}
 rewardRun++;const saved=pred!==null&&pred<.7,roll=rewardRun%5===0;
 reward((saved?POINTS.saved:POINTS.right)+(roll?POINTS.combo:0),{card:1,right:1,...(saved?{saved:1}:{}),...(roll?{combo:1}:{})});
 if(roll)rewardSay(`${rewardRun} in a row`);else if(saved)rewardSay("Nearly forgotten, and you got it");
}

/* ---------- Showing it ---------- */
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
let popSum=0,popTimer=0;
function rewardLayer(){let x=$("rewardLayer");if(!x){x=document.createElement("div");x.id="rewardLayer";x.setAttribute("role","status");document.body.append(x);}return x;}
function rewardPop(n){
 popSum+=n;clearTimeout(popTimer);const box=rewardLayer();let p=box.querySelector(".reward-pop");
 if(!p){p=document.createElement("div");p.className="reward-pop";box.append(p);}
 p.textContent="+"+popSum;popTimer=setTimeout(()=>{popSum=0;p.remove();},1500);
}
function rewardSay(t){const p=document.createElement("div");p.className="reward-say";p.textContent=t;rewardLayer().append(p);setTimeout(()=>p.remove(),1900);}
const partyQueue=[];let partyOn=false;
/* Nothing here blocks what you're doing: it can't be tapped, and it goes by itself. */
function celebrate(title,line){partyQueue.push([title,line]);if(!partyOn)partyNext();}
function partyNext(){
 const next=partyQueue.shift();if(!next){partyOn=false;return;}partyOn=true;
 const p=document.createElement("div");p.className="reward-party";p.innerHTML=`<strong>${esc(next[0])}</strong><span>${esc(next[1])}</span>${calm()?"":Array.from({length:22},(_,i)=>`<i style="--x:${Math.round(Math.cos(i*2.4)*(70+i*5))}px;--y:${Math.round(Math.sin(i*2.4)*(50+i*4)-30)}px;--r:${i*47%360}deg;--d:${i%5*40}ms" class="c${i%4}"></i>`).join("")}`;
 rewardLayer().append(p);setTimeout(()=>{p.remove();partyNext();},2600);
}
const flame=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-10z"/></svg>`;
function rewardStrip(){
 if(!rewardsOn())return "";
 const t=rewardState(),l=t.level,goals=rewardGoals(),done=goals.filter(g=>goalNow(g,t)>=g.need).length,s=t.streak;
 return `<section id="rewardStrip" class="reward-strip" aria-label="Your streak, level and goals">
 <button type="button" class="reward-head" data-act="reward-open"><span class="reward-streak${s.now?" on":""}">${flame}<b>${s.n}</b><small>day${s.n===1?"":"s"}</small></span>
 <span class="reward-level"><span class="spread"><b>Level ${l.n} · ${l.name}</b><small>${l.of-l.at} to go</small></span><progress max="${l.of}" value="${l.at}" aria-label="Progress to level ${l.n+1}"></progress></span></button>
 ${t.day.gift?"":`<button type="button" class="reward-gift" data-act="reward-gift"><span aria-hidden="true">🎁</span> Open today's surprise</button>`}
 ${goals.length?`<details${done===goals.length?"":" open"}><summary>${done===goals.length?"All of today's goals done":`Today's goals · ${done} of ${goals.length}`}</summary><ul class="reward-goals">${goals.map(g=>{const n=goalNow(g,t),ok=n>=g.need;return `<li class="${ok?"done":""}"><span aria-hidden="true">${ok?"✓":""}</span>${esc(g.text)}<small>${ok?"Done":`${n} of ${g.need}`}</small></li>`;}).join("")}</ul></details>`:""}</section>`;
}
/* Something worth reading comes with the points: a thing you still remember, or a question to wonder about. */
function giftLine(){
 const best=memoryBest(load("prism_revlog",[]),queue()).long,day=new Date().getDate();
 if(best&&day%2)return `You still knew this after ${best.days} days: “${(recallPair(best.card).stem||recallPair(best.card).front).slice(0,110)}”`;
 const q=STARTERS[Math.floor(Date.now()/DAY)%STARTERS.length]?.[0];return q?`Something to wonder about: ${q}`:"";
}
function badgesHtml(t){
 const all=badgeState(t),got=all.filter(b=>b.got),next=all.filter(b=>!b.got).sort((a,b)=>b.have/b.need-a.have/a.need);
 const tile=b=>`<div class="badge${b.got?" got":""}"><b>${esc(b.name)}</b><small>${esc(b.how)}</small>${b.got?"<small>✓ Earned</small>":`<progress max="${b.need}" value="${b.have}" aria-label="${b.have} of ${b.need}"></progress><small>${b.have} of ${b.need}</small>`}</div>`;
 return `${got.length?`<div class="badges">${got.map(tile).join("")}</div>`:""}${next.length?`<small class="muted">Closest</small><div class="badges">${next.slice(0,4).map(tile).join("")}</div>`:""}${next.length>4?`<details><summary>${next.length-4} more to earn</summary><div class="badges">${next.slice(4).map(tile).join("")}</div></details>`:""}`;
}
Object.assign(actions,{
 "reward-open":()=>actions["study-stats"](),
 "reward-gift":()=>{
  const t=rewardState();if(t.day.gift||!rewardsOn())return;
  const n=giftOf(localDay()),line=giftLine();reward(n,{gift:1});
  celebrate(n>=100?"Jackpot: 100 points":n>=40?`Lucky day: ${n} points`:`${n} points`,line||"See you tomorrow for another.");
 }
});
window.addEventListener("prismready",()=>{safely("rewards",()=>{rewardOpen();if(S.tab==="today")renderToday();});},{once:true});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&window.prismReady){const was=rewardState().day.open;rewardOpen();if(!was&&S.tab==="today"&&!dailyRunning())renderToday();}});
