const evaluationCases=[
 ["socsci","Supply and demand","mechanism application formal","Does the market model distinguish movement, shifts and what data can establish?"],
 ["maths","Differentiation","formal application","Check the derivative, its meaning and a limiting case."],
 ["philosophy","Utilitarianism","argument interpretation","Does the objection challenge the argument on its own terms?"],
 ["philosophy","Predicate logic","formal","Test scope and independent translation."],
 ["physsci","Newton’s laws","formal mechanism application","Check forces, units and acceleration."],
 ["history","Wars of the Roses","history","Check chronology, evidence and rival causes."],
 ["psychology","Working memory","application mechanism","Does the measure isolate the construct?"],
 ["maths","Bayesian inference","formal application","Check priors, conditioning and normalisation."],
 ["lifesci","Homeostasis","mechanism","Check feedback signs and the response to a disturbance."],
 ["literature","Unreliable narration","interpretation","Are different readings assessed against textual evidence?"],
 ["geography","Urban heat islands","mechanism application","Does the spatial scale support the claim?"],
 ["artmedia","Visual composition","interpretation application","Can the learner link a formal choice to an observed effect?"]
];
const evaluationWeights={"Factual accuracy":20,Depth:15,Clarity:15,"Assessment validity":15,Adaptation:10,"Worked examples":10,"Visual integration":5,"Source relevance":5,"Speed and cost":5};
function evaluationMatrix(){
 return evaluationCases.flatMap(row=>["beginner","intermediate","advanced"].map(level=>({row,level})));
}
function weightedRating(scores){
 const entries=Object.entries(evaluationWeights);
 return entries.every(([k])=>scores?.[k]>=1&&scores[k]<=5)?entries.reduce((n,[k,w])=>n+w*scores[k]/5,0):null;
}
function ratingPanel(row,i){
 return `<details><summary>Rate this lecture · <span data-score="${i}">${weightedRating(row.ratings)??"Pending"}</span> / 100</summary>
 ${Object.entries(evaluationWeights).map(([k,w])=>`<label class="spread">${esc(k)} (${w}%)<select data-rating="${i}" data-metric="${esc(k)}"><option value="">Rate</option>${[1,2,3,4,5].map(n=>`<option ${row.ratings?.[k]===n?"selected":""}>${n}</option>`).join("")}</select></label>`).join("")}</details>`;
}
function storeTrial(){
 if(!trialReport)return;
 const id=trialReport.id;
 const reports=load("prism_evaluations",[]).filter(r=>r.id!==id);
 const summary={id,version:trialReport.version,provider:trialReport.provider,results:trialReport.results.map(r=>({topic:r.topic,level:r.level,complete:r.complete,seconds:r.elapsedSeconds,score:weightedRating(r.ratings),ratings:r.ratings}))};
 save("prism_evaluations",[summary,...reports].slice(0,8));
}
function evaluationPanel(){
 const last=load("prism_evaluations",[]);
 return `<details class="item"><summary>Benchmark · 12 topics × 3 levels</summary>
 <p>Use the same provider and compare with your November archive in the blind comparison tool. Rate each dimension from 1 (poor) to 5 (excellent). Download the full report before starting another run.</p>
 <p>36 lectures · about 144 AI calls, or 360 with practice and marking. Retries may add calls.</p>
 ${!trialBusy?'<button class="btn" data-act="evaluate-all">Run all 36 with my provider</button>':""}
 ${last.map(r=>`<details><summary>${esc(r.version)} · ${esc(r.provider)} · ${r.results.length} cases</summary>${r.results.map(t=>`<p>${esc(t.topic)} · ${esc(t.level||"")} · ${t.score??"Unrated"} · ${t.seconds}s</p>`).join("")}</details>`).join("")}</details>`;
}
document.addEventListener("change",e=>{
 if(e.target.dataset.rating===undefined||!trialReport)return;
 const i=+e.target.dataset.rating,row=trialReport.results[i];
 row.ratings={...row.ratings,[e.target.dataset.metric]:Number(e.target.value)};
 row.score=weightedRating(row.ratings);document.querySelector(`[data-score="${i}"]`).textContent=row.score??"Pending";storeTrial();
});
actions["evaluate-all"]=async()=>{
 if(trialBusy||courseWorking||comparisonBusy||prepJob)return;
 if(await ask("Run 36 live lectures using approximately "+(trialDeep?360:144)+" AI calls plus retries?","Start benchmark"))await runTeachingTrial(true);
};
