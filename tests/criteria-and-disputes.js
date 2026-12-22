// Version 1.4: discipline criteria for workouts and exams, named attribution in lectures, and dispute handling,
// tuned from the 2026-11-10 backup (Basel, ego depletion, AMOC, Turn of the Screw, minimum wage, fasting).
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>showTab('workbench'));

// 1. Criteria exist for every discipline and read as numbered checks.
const crit=await p.evaluate(()=>Object.keys(DISCIPLINES).map(k=>[k,!!CRITERIA[k],(criteriaBrief(k).match(/^\d\. /gm)||[]).length,!!CRITERIA[k]?.mark]));
ok('criteria for all 12 disciplines, 5 checks each',crit.length===12&&crit.every(x=>x[1]&&x[2]===5&&x[3]),JSON.stringify(crit.filter(x=>!(x[1]&&x[2]===5))));

// 2. Anchors: a figure, a quotation or a proper name mid-sentence.
const anc=await p.evaluate(()=>[anchored('Explain why the effect matters.'),anchored('In a 2016 multi-lab study, 2,141 people took part.'),anchored('What does Todorov mean by hesitation?'),anchored('The governess says "I saw him as I see you now".'),anchored('Why does this matter here?')]);
ok('anchored steps',JSON.stringify(anc)==='[false,true,true,true,false]',JSON.stringify(anc));

// 3. Workout checks: unanchored step, fixed answer on a disputed point, discipline anchor.
const src='Hagger and colleagues ran a multi-lab preregistered replication with 23 laboratories and found an effect size close to zero for ego depletion. Baumeister proposed the strength model in 1998.';
const mk=(o)=>Object.assign({sourceEvidence:'found an effect size close to zero for ego depletion',_secretFlawOrMechanism:'x',type:'text',widget:{}},o);
const wk=await p.evaluate(({src,steps})=>checkWorkout(steps,src,'Ego depletion','psychology',[{issue:'Whether an ego-depletion effect exists at all'}]),{src,steps:[
 mk({scenarioOrFlawedText:'Hagger ran a preregistered replication across 23 laboratories.',question:'Which confound in the 1998 strength-model studies could explain the gap?'}),
 mk({type:'choice',scenarioOrFlawedText:'Does an ego depletion effect exist at all, given the replication?',question:'Choose whether the ego depletion effect exists.',widget:{options:[{text:'Yes',correct:true,why:'a'},{text:'No',correct:false,why:'b'},{text:'Unclear',correct:false,why:'c'}]}}),
 mk({scenarioOrFlawedText:'think about the effect of the strength model on later behaviour',question:'how would the replication change the strength model prediction?'})]});
ok('workout: disputed fixed-answer step caught',wk.some(x=>/^Step 2: it has one fixed answer/.test(x)),JSON.stringify(wk));
ok('workout: unanchored step caught',wk.some(x=>/^Step 3: name the specific/.test(x))&&!wk.some(x=>/^Step 1: name/.test(x)));
const geo=await p.evaluate(()=>checkWorkout([1,2,3].map(i=>({sourceEvidence:'freshwater input at the sinking sites weakens the circulation',_secretFlawOrMechanism:'x',type:'text',widget:{},scenarioOrFlawedText:'Meltwater adds freshwater at the sinking sites.',question:'Predict how the circulation and 2 other outcomes change.'})),'Because sinking depends on density, freshwater input at the sinking sites weakens the circulation and meltwater outcomes change.','Atlantic meridional overturning circulation slowdown','geography',[]));
ok('workout: geography needs a named place',geo.some(x=>/At least 2 steps must name a real place/.test(x)),JSON.stringify(geo));

// 4. Lecture: vague attribution and "I computed", using wording from the backup.
const lec=await p.evaluate(()=>{const t='The sources test this with hosing experiments. One study describes its structure. One critic notes the pronoun. In these sources the evidence is short. One study found the reverse. The sources describe the loop.';
 return [vagueCount(t),checkLecture({sections:[{teaching:t,sources:['S1']},{teaching:'x',sources:['S1']},{teaching:'y',sources:['S1']}]},['S1']),impersonal('Adding the first four areas by hand gives 1 + 1/4 + 1/9 + 1/16 ≈ 1.4236, which I computed, already most of the way.'),impersonal('I calculated that the gap is 4.4.')]});
ok('vague attribution counted and sent back at 6',lec[0]===6&&lec[1].some(x=>/Say who holds each view/.test(x)),JSON.stringify(lec.slice(0,2)));
ok('"which I computed" removed',lec[2]==='Adding the first four areas by hand gives 1 + 1/4 + 1/9 + 1/16 ≈ 1.4236, already most of the way.'&&lec[3]==='The gap is 4.4.',JSON.stringify(lec.slice(2)));

// 5. Verdicts: slip, confidence, and the claims list.
const v=await p.evaluate(()=>{const n=c=>({cause:c,positions:[{sources:['S1'],extra:[],verified:true,quote:'a'},{sources:['S2'],extra:[],verified:true,quote:'b'}]});const map={S1:{badge:'WIKIPEDIA',text:'x'.repeat(2000)},S2:{badge:'WIKIPEDIA',text:'x'.repeat(2000)}};
 return ['error','confidence','interpretation','data'].map(c=>rankPositions(n(c),map,'maths').verdict).concat([shouldClose({cause:'error',stakes:3,margin:0}),shouldClose({cause:'confidence',stakes:3,margin:0})])});
ok('slip and confidence verdicts',JSON.stringify(v)==='["Probably a slip","Agree in direction","Open debate","Close call",true,true]',JSON.stringify(v));

// 6. Near-identical sides merge; the depth-2 reply drops a side that is only an example, and "Side 1" is relabelled.
const merged=await p.evaluate(()=>{const map={S1:{id:'S1',text:'the effect is widely doubted after the replication crisis in social psychology'},S2:{id:'S2',text:'the depletion effect is widely doubted after the replication crisis began'},S3:{id:'S3',text:'depletion effects are widely observed in consecutive-task experiments with students'}};
 return verifyDisputes([{issue:'Whether an ego-depletion effect exists at all',section:1,positions:[{sources:['S1'],claim:'The effect is widely doubted after the replication crisis',quote:'the effect is widely doubted after the replication crisis'},{sources:['S2'],claim:'The depletion effect is widely doubted after the replication crisis',quote:'the depletion effect is widely doubted after the replication crisis'},{sources:['S3'],claim:'Depletion effects are widely observed in consecutive-task experiments',quote:'depletion effects are widely observed in consecutive-task experiments'}]}],map).kept.map(k=>k.positions.map(p=>p.sources.join('+')))});
ok('near-identical sides merge',JSON.stringify(merged)==='[["S1+S2","S3"]]',JSON.stringify(merged));
const deep=await p.evaluate(async()=>{const items=[{id:'S1',label:'A',badge:'WIKIPEDIA',text:'the effect is widely doubted after the replication crisis in psychology'},{id:'S2',label:'B',badge:'OPENALEX',text:'depletion effects are widely observed in consecutive-task experiments'},{id:'S3',label:'C',badge:'OPENALEX',text:'depletion was demonstrated to impair prospective memory performance in adults'}];
 S.discipline='psychology';S.ai.depth=2;S.lecture={topic:'Ego depletion',conflicts:[{issue:'Whether an ego-depletion effect exists at all',section:1,positions:[{sources:['S1'],claim:'The effect is widely doubted',quote:'the effect is widely doubted after the replication crisis'},{sources:['S2'],claim:'Depletion effects are widely observed',quote:'depletion effects are widely observed in consecutive-task experiments'},{sources:['S3'],claim:'Depletion impairs prospective memory',quote:'depletion was demonstrated to impair prospective memory performance'}]}]};
 let sent='';const real=window.ai;window.ai=async q=>{sent=q;return {disputes:[{id:'D1',cause:'method',why:'Side 1 rests on preregistered replications while Side 2 rests on older experiments.',notRival:[3],stakes:3}]}};
 try{await investigate('Ego depletion',items,null)}finally{window.ai=real}const c=S.lecture.conflicts[0];return [c.positions.length,c.why,/Side 1: /.test(sent)&&!/Side 0/.test(sent),/notRival/.test(sent)&&/confidence \(/.test(sent)]});
ok('example side dropped, sides numbered from 1, labels match the screen',deep[0]===2&&deep[1].startsWith('side 1 rests')&&deep[2]&&deep[3],JSON.stringify(deep));

// 7. Saved disputes skip slips and record which side won.
const cl=await p.evaluate(()=>{save('prism_claims',[]);S.discipline='maths';S.lecture={sig:'x',conflicts:[{issue:'Year Mengoli posed it',cause:'error',verdict:'Probably a slip',why:'',positions:[{claim:'1644'},{claim:'1650'}]},{issue:'Does the effect exist',cause:'method',verdict:'Better supported',why:'w',positions:[{claim:'Widely doubted'},{claim:'Widely observed'}]}]};saveClaims('Basel problem');return claims().map(c=>[c.issue,c.winner])});
ok('claims skip slips and name the winner',JSON.stringify(cl)==='[["Does the effect exist","Widely doubted"]]',JSON.stringify(cl));

// 8. Exams: criteria in the setting prompt, credit rules in the marking prompt, anchor check on parts.
const ex=await p.evaluate(async()=>{const pr=await(async()=>{const real=ai;let all='';ai=async t=>{all+=t;if(/^Design/.test(t))return {parts:[{ids:[1],objective:'o',difficulty:'d',level:4,marking:'reasoned',marks:8},{ids:[1],objective:'o2',difficulty:'d',level:4,marking:'reasoned',marks:7}]};throw Error('stop')};try{await verifiedPaper([{topic:'Minimum wage employment effects',discipline:'socsci',material:'m'}],15,'advanced',()=>{})}catch{}finally{ai=real}return all})();
 const mk=examMarkPrompt({disciplines:['socsci'],questions:[{number:'1',marks:15,marking:'reasoned',text:'q',_markScheme:{}}],answers:['a']});
 const bad=checkPaper([{number:'1(a)',marks:15,marking:'reasoned',text:'Evaluate whether this policy would help the workers it targets more than it harms them.',_markScheme:{defensiblePositions:['a','b']}}],['socsci'],15,'');
 return [/"criteria":"[^"]{20}/.test(pr)&&/"assessment":"[^"]{20}/.test(pr),/What earns credit in Social Sci/.test(mk),bad.some(x=>/name the specific/.test(x))]});
ok('exam prompts carry the criteria',JSON.stringify(ex)==='[true,true,true]',JSON.stringify(ex));
console.log('errs',errs);await b.close()})();
