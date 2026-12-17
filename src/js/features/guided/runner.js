let trialWorkers=2,trialLimit=0;
const trialKey="prism_trial_checkpoint";
function trialSettings(){
 const last=load(trialKey,null);
 return `<div class="row"><label>Parallel topics <select id="trialWorkers">${[1,2,3].map(n=>`<option ${trialWorkers===n?"selected":""}>${n}</option>`).join("")}</select></label>
 <label>Call limit per run <input type="number" id="trialLimit" min="1" max="600" placeholder="Auto" value="${trialLimit||""}"></label></div>
 <small>Auto allows up to 6 calls per topic, or 15 with marking. Runs save after each topic. Starting a new test replaces the last checkpoint.</small>
 ${last?`<div class="row"><button class="btn" data-act="trial-restore">View saved test</button>${last.results.filter(x=>x.complete).length<last.ids.length?'<button class="btn" data-act="trial-resume">Resume unfinished topics</button>':""}</div>`:""}`;
}
document.addEventListener("change",e=>{
 if(e.target.id==="trialWorkers")trialWorkers=+e.target.value;
 if(e.target.id==="trialLimit")trialLimit=Math.max(0,Math.min(600,Math.floor(+e.target.value||0)));
});
actions["trial-restore"]=()=>{if(!trialBusy){trialReport=load(trialKey,null);trialStatus="Saved test";refreshTrial();}};
actions["trial-resume"]=()=>runTeachingTrial(false,load(trialKey,null));
async function runTeachingTrial(full=false,last=null){
 if(trialBusy||comparisonBusy||prepJob||courseWorking||(!last&&!full&&!trialSelection.length))return;
 const provider=S.ai.active,model=S.ai.p?.[provider]?.model;
 if(last&&(last.provider!==provider||last.model!==model||last.version!==APP_VERSION))return toast("Resume with the original provider, model and Prism version.",true);
 full=last?.full??full;
 const matrix=full?evaluationMatrix():null,ids=last?.ids||(full?matrix.map((_,i)=>i):[...trialSelection]),deep=last?.marking??trialDeep;
 const title=i=>full?matrix[i].row[1]+" · "+matrix[i].level:trialSubjects[i][1];
 trialReport=last||{id:uid(),provider,model,version:APP_VERSION,full,ids,level:benchmarkLevel,weights:evaluationWeights,marking:deep,requested:ids.map(title),results:[]};
 const queue=ids.filter(i=>!trialReport.results.some(r=>r.index===i&&r.complete));
 const budget={workers:trialWorkers,used:0,cap:trialLimit||queue.length*(deep?15:6)};
 const begin=Date.now(),active=new Map();let finished=0;
 trialBusy=true;trialStop=false;
 function status(){
  const remaining=queue.length+active.size;
  const eta=finished?Math.ceil((Date.now()-begin)*remaining/finished/1000):null;
  trialStatus=`${ids.length-remaining}/${ids.length} · ${budget.used}/${budget.cap} calls ${eta?"· ~"+eta+"s left":""} · ${[...active.values()].join(" · ")}`;
  refreshTrial();
 }
 async function worker(slot){
  while(queue.length&&!trialStop&&!budget.halt&&slot<budget.workers&&budget.used<budget.cap){
   if(budget.coolUntil>Date.now()){await new Promise(r=>setTimeout(r,budget.coolUntil-Date.now()));continue;}
   const i=queue.shift();
   const result=await trialOne(i,deep,s=>{active.set(i,title(i)+" · "+s);status();},{level:trialReport.level,...matrix?.[i],budget});
   active.delete(i);finished++;
   result.index=i;trialReport.results=trialReport.results.filter(r=>r.index!==i).concat(result).sort((a,b)=>ids.indexOf(a.index)-ids.indexOf(b.index));
   if(result.stopBatch)budget.halt=true;
   if(!save(trialKey,trialReport)){budget.halt=true;toast("Checkpoint unavailable. Download this report.",true);}
   storeTrial();status();
  }
 }
 try{await Promise.all(Array.from({length:budget.workers},(_,i)=>worker(i)));}
 finally{
  trialBusy=false;
  const n=trialReport.results.filter(r=>r.complete).length;
  trialStatus=`${n} of ${ids.length} completed · ${budget.used} calls this run. ${budget.used>=budget.cap?"Call limit reached. ":""}Review results manually for accuracy.`;
  refreshTrial();
 }
}
