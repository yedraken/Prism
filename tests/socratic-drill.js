// Version 1.5: the Socratic drill. Free diagnostic, one call for the question tree, free checks on every reply,
// narrowing when stuck, rival-source challenge at Level 4, one audit call at Level 5.
// 2.0: a right guess counts, confidence is optional, and a failed defence in the audit is feedback and a review card, never a demotion.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const SRC='[S1 · WIKIPEDIA · OVERVIEW: Ego depletion]\nBaumeister proposed the strength model, in which self-control draws on a limited resource. In the sequential-task paradigm participants do two self-control tasks in a row. Hagger and colleagues ran a multi-lab preregistered replication across 23 laboratories and found an effect size of 0.04, close to zero.\n\n====\n\n[S2 · EUROPE PMC · REVIEW: Ego depletion in 2016]\nThe depletion effect is widely observed in consecutive-task experiments with students, a meta-analysis of 198 tests reported.';
const lecture={id:'LEC1',topic:'Ego depletion',discipline:'psychology',title:'Ego depletion',overview:'Self-control as a resource, and the replication fight.',source:SRC,
 sections:[{heading:'The strength model',teaching:'Baumeister proposed the strength model: self-control draws on a limited resource, so one act of self-control weakens the next.',sources:['S1'],check:{question:'What does the strength model say happens after one act of self-control?',answer:'The next act of self-control is weaker because a limited resource is drawn down.'},pitfall:{mistake:'Thinking depletion means physical tiredness',why:'w',correct:'Depletion is a claim about a shared self-control resource'}},
  {heading:'The paradigm',teaching:'In the sequential-task paradigm participants do two self-control tasks in a row, and the second performance is measured.',sources:['S1'],check:{question:'How is depletion measured in the lab?',answer:'By performance on a second self-control task after a first one in the sequential-task paradigm.'}},
  {heading:'Replication',teaching:'Hagger and colleagues ran a multi-lab preregistered replication across 23 laboratories and found an effect size of 0.04.',sources:['S1','S2'],check:{question:'What did the multi-lab replication find?',answer:'An effect close to zero, 0.04, across 23 laboratories.'}}],
 coreIdeas:[{id:'K1',idea:'Self-control draws on a limited resource in the strength model.',terms:['strength model','limited resource']},{id:'K2',idea:'Depletion is inferred from second-task performance in the sequential-task paradigm.',terms:['sequential-task paradigm']},{id:'K3',idea:'A multi-lab preregistered replication found an effect close to zero.',terms:['preregistered replication']}],
 conflicts:[{issue:'Whether an ego-depletion effect exists at all',section:3,verdict:'Better supported',positions:[{sources:['S1'],claim:'The effect is close to zero',quote:'found an effect size of 0.04, close to zero',verified:true,extra:[]},{sources:['S2'],claim:'The effect is widely observed',quote:'the depletion effect is widely observed in consecutive-task experiments',verified:true,extra:[]}]}],
 sourceList:[{id:'S1',label:'WIKIPEDIA · OVERVIEW: Ego depletion'},{id:'S2',label:'EUROPE PMC · REVIEW: Ego depletion in 2016',year:2016}],prerequisites:[{concept:'Self-regulation'}]};
const cart={_plan:'p',skills:['K1','K2','K3','P1','D1'].map(id=>({id,_check:'c',probe:`Probe for ${id}: what happens in the case Baumeister described?`,unprompted_probe:`Unprompted ${id}: apply it to a new case.`,required_anchors:id==='K3'?['preregistered replication','0.04','made-up anchor not in lecture']:id==='K2'?['sequential-task paradigm','second']:['limited resource','strength model'],narrow_1:`Narrow one ${id}?`,narrow_2:`Narrow two ${id}?`,narrow_2_answer:id==='K3'?'zero':'resource',model_answer:'Baumeister proposed the strength model in which self-control draws on a limited resource.',why_probe:`Why ${id}?`})),devils_advocate:{objection:'Effects vanish when tasks are preregistered.',holder:''},synthesis:'How do the model, the paradigm and the replication fit together?'};
(async()=>{const b=await chromium.launch();const c=await b.newContext();const calls=[];
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;calls.push({t,think:q.thinking?.type,effort:q.reasoning_effort});
  const o=/(?:^|=== TASK ===\n)Write a Socratic cartridge/.test(t)?cart:/(?:^|=== TASK ===\n)Audit a Socratic drill/.test(t)?{items:[...t.matchAll(/^(A\d+) \(/gm)].map(m=>({id:m[1],verdict:'pass',why:'fine',fix:''})),synthesis:{verdict:'pass',why:'Joins all three.',missing:[]},student:{questions:[1,2,3].map(n=>({q:'Q'+n,correct:'c',studentAnswer:'s',right:true,why:''})),verdict:'Clear.'}}:{};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(l=>{showTab('workbench');S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;persistAI();setDiscipline('psychology');
 save('prism_studied',[{key:'psychology|self regulation',topic:'Self-regulation',discipline:'psychology',prereqs:[],date:Date.now()-20*864e5}]);
 save('prism_misconceptions',[{id:'M1',concept:'Ego depletion and tiredness',mistake:'Depletion is just being physically tired',discipline:'Psychology',topic:'Ego depletion',count:3},{id:'M0',concept:'Ego depletion strength model',mistake:'The resource is glucose in the blood',discipline:'Psychology',topic:'Ego depletion',count:1}]);
 S.lecture=l;saveStudied(l);$("topic").value=l.topic;
 S.cartridge=[{type:'order',stepTitle:'Chain',scenarioOrFlawedText:'Put the paradigm in order',question:'Order the sequential-task paradigm steps',widget:{items:['First task','Resource drawn down','Second task','Second performance measured']}}];S.cartFor={id:l.id};},lecture);

// 1. Subskills and diagnostic need no AI call.
await p.click('[data-v=socratic]');await p.waitForSelector('[data-act=socratic-start]');
const pre=await p.evaluate(()=>{const sk=socSkills(S.lecture),dg=socDiag(S.lecture);return [sk.map(s=>s.id).join(','),dg.map(d=>d.kind).join(',')]});
ok('subskills from core ideas, pitfalls and disputes',pre[0]==='K1,K2,K3,P1,D1',pre[0]);
ok('diagnostic from check questions and one workout step',pre[1]==='check,check,check,step',pre[1]);
await p.click('[data-act=socratic-start]');await p.waitForSelector('#socIn');
await p.fill('#socIn','The next act of self-control is weaker because a limited resource is drawn down.');await p.click('[data-act=soc-diag]');
await p.click('[data-act=soc-diag-skip]');
await p.fill('#socIn','I am not sure at all.');await p.click('[data-act=soc-diag]');
ok('no calls during the diagnostic',calls.length===0,String(calls.length));
for(const j of [0,1,2,3]) await p.click(`[data-act=soc-tap][data-j="${j}"]`);
await p.waitForFunction(()=>S.soc?.stage==='drill',null,{timeout:5000});

// 2. Call 1: thinking on (1.9: the answers are worked out before the questions), plan first, anchors checked against the lecture, weakest skill first.
const c1=calls[0];ok('one call for the question tree, thinking on, answers worked first',calls.length===1&&c1.think==='enabled'&&/"_plan"/.test(c1.t)&&/"_check"/.test(c1.t)&&/"_worked_solution"/.test(c1.t),JSON.stringify([calls.length,c1?.think,c1?.effort]));
const st=await p.evaluate(()=>({k3:S.soc.cart.skills.find(x=>x.id==='K3').anchors,diag:S.soc.skills.map(s=>s.id+':'+s.diag).join(' '),first:S.soc.turn.skill,devils:S.soc.devils.map(d=>d.q)}));
ok('anchors not in the lecture are dropped',JSON.stringify(st.k3)==='["preregistered replication","0.04"]',JSON.stringify(st.k3));
ok('diagnostic marks weak skills and starts on one',/K2:0/.test(st.diag)&&/K1:1/.test(st.diag)&&['K2','K3','D1'].includes(st.first),st.diag+' first '+st.first);
ok('rival challenge quotes the weaker side and names its source',/^“Ego depletion in 2016” \(2016, Europe PMC\) argues: “the depletion effect is widely observed/.test(st.devils[0]),st.devils[0]);

// 3. Free checks: anchors, negation, figures, rounding, formulas.
const chk=await p.evaluate(()=>{const l=S.lecture,a=['limited resource','strength model'];return [
 socCheck('The strength model says self-control uses a limited resource that runs down.',a,l).pass,
 socCheck('The strength model says self-control does not use a limited resource at all.',a,l).notes.join(' '),
 socCheck('The strength model says a limited resource is used, and 4,500 people took part.',a,l).notes.join(' '),
 socCheck('The replication found an effect size of 0.04, so the preregistered replication undercut it.',['preregistered replication','0.04'],l).pass,
 anchorIn('so the sum is pi^2/6 which is about 1.6449','π²/6'),anchorIn('we get y = 2x + 2 here','y = 2(x + 1)'),
 rounded('1.6449','the value is 1.644934 exactly'),rounded('1.65','the value is 1.644934')]});
ok('anchors pass',chk[0]===true);ok('a "not" next to an anchor is caught',/sentence that denies it/.test(chk[1]),chk[1]);ok('figures not in the sources are caught',/4500/.test(chk[2])||/4,500/.test(chk[2]),chk[2]);
ok('figures and anchors as values',chk[3]===true&&chk[4]===true&&chk[5]===true,JSON.stringify(chk.slice(3,6)));ok('roundings allowed, wrong roundings not',chk[6]===true&&chk[7]===false,JSON.stringify(chk.slice(6)));

// 4. Stuck: narrow 1, narrow 2, then back to the main question.
const answerTurn=async(text,conf='75')=>{await p.fill('#socIn',text);await p.click(`[data-act=soc-conf][data-v="${conf}"]`);await p.click('[data-act=soc-answer]');await p.waitForTimeout(30);return p.evaluate(()=>({kind:S.soc.turn?.kind,skill:S.soc.turn?.skill,level:S.soc.level,checks:S.soc.checks,stage:S.soc.stage,msg:S.soc.last?.msg}))};
await p.evaluate(()=>{S.soc.turn={kind:'probe',skill:'K1',q:S.soc.cart.skills.find(x=>x.id==='K1').probe};renderSocratic()});
let t=await answerTurn('I really do not remember any of this part.');ok('fail goes to narrow 1',t.kind==='narrow1',JSON.stringify(t));
t=await answerTurn('No idea.');ok('then narrow 2',t.kind==='narrow2',JSON.stringify(t));
t=await answerTurn('a resource');ok('narrow 2 passed returns to the main question',t.kind==='probe'&&t.skill==='K1'&&t.checks===0,JSON.stringify(t));
// 5. 2.0: a right answer counts even when you say you were guessing, and you get the strong answer to read. No forced homework.
t=await answerTurn('The strength model says one act of self-control draws on a limited resource, so the next is weaker.','50');
const rv=await p.evaluate(()=>S.soc.last.reveal||'');
ok('right + guessing counts, with the strong answer to read',t.checks===1&&t.kind!=='why'&&/it counts/.test(t.msg)&&/limited resource/.test(rv),JSON.stringify([t,rv.slice(0,60)]));
// Confidence is optional: an answer with no rating still counts.
await p.evaluate(()=>{S.soc.pending=null;S.soc.turn={kind:'probe',skill:'K2',q:'q'};renderSocratic()});
await p.fill('#socIn','In the sequential-task paradigm the second task is measured after the first one drains self-control.');await p.click('[data-act=soc-answer]');await p.waitForTimeout(30);
t=await p.evaluate(()=>({kind:S.soc.turn?.kind,skill:S.soc.turn?.skill,level:S.soc.level,checks:S.soc.checks,stage:S.soc.stage,msg:S.soc.last?.msg}));
ok('two checks lift you to Level 3',t.level===3&&t.checks===0&&/Level 3/.test(t.msg)&&t.kind==='unprompted',JSON.stringify(t));
await p.evaluate(()=>{S.soc.turn={kind:'unprompted',skill:'K1',q:'u'};});
t=await answerTurn('A limited resource is drawn down in the strength model, so the next task suffers.');ok('Level 3 needs something specific named',t.kind==='narrow1'||t.checks===0,JSON.stringify(t));
await p.evaluate(()=>{S.soc.pending=null;S.soc.turn={kind:'unprompted',skill:'K1',q:'u'};});
t=await answerTurn('Baumeister\'s strength model says a limited resource is drawn down, so after a hard diet a student resists less.');
await p.evaluate(()=>{S.soc.turn={kind:'unprompted',skill:'K3',q:'u'};});
t=await answerTurn('Hagger ran a preregistered replication in 23 laboratories and found an effect of 0.04, which is close to nothing.');
ok('Level 4 reached, prerequisite credited',t.level===4&&t.kind==='devil',JSON.stringify(t));
const credit=await p.evaluate(()=>load('prism_studied',[]).find(x=>x.topic==='Self-regulation').creditAt>0);ok('prerequisites credited at Level 4',credit);
const cleared=await p.evaluate(()=>mistakes().map(m=>m.id+':'+!!m.fixed).join(' '));ok('Level 4 clears only mistakes the drill showed fixed',cleared==='M1:false M0:true',cleared);
// 6. Level 4: the rival source, in the second voice's tint.
ok('rival challenge shown',await p.$eval('.soc-rival',e=>/Europe PMC/.test(e.textContent)));
t=await answerTurn('That claim rests on older consecutive-task experiments with students. The flaw is method: small samples and flexible analysis, whereas the preregistered replication across 23 laboratories found 0.04, so the observed effect is probably an artefact of method.');
t=await answerTurn('A critic says effects vanish when preregistered, and I agree because the preregistered replication found 0.04 across 23 laboratories, so the effect depends on flexible methods and small samples rather than a real limited resource.');
ok('two defences reach Level 5',t.level===5&&t.stage==='teach',JSON.stringify(t));
const seed=await p.evaluate(()=>S.soc.seed);ok('confused student seeded with your recurring mistake',seed.id==='M1'&&/physically tired/.test(seed.mistake),JSON.stringify(seed));
// 7. Call 2: the audit at Important jobs, with the confused student's quiz in the same call.
await p.fill('#socSyn','The strength model predicts that a limited resource runs down, the sequential-task paradigm tests it by measuring a second task, and the preregistered replication across 23 laboratories found 0.04, so the model is in doubt.');
await p.fill('#socTeach','Depletion is not tiredness of the body. It is a claim that self-control uses one shared limited resource, tested by a second task, and big replications found almost nothing.');
await p.click('[data-act=soc-conf][data-v="75"]');await p.click('[data-act=soc-teach]');await p.waitForFunction(()=>S.soc.stage==='done',null,{timeout:5000});
const c2=calls[1];ok('exactly 2 calls in the whole drill',calls.length===2,String(calls.length));
ok('audit runs at Important jobs with the student quiz and defences',c2.think==='enabled'&&c2.effort==='high'&&/Play a student who believes this mistake/.test(c2.t)&&/A\d \(reply to a rival/.test(c2.t)&&/Depletion is just being physically tired/.test(c2.t),JSON.stringify([c2.think,c2.effort]));
const fin=await p.evaluate(()=>({m:S.soc.mastered,fixed:mistakes().find(x=>x.id==='M1').fixed,cal:load('prism_calibration',[])[0]?.topic,meta:load('prism_metacog',[]).length,saved:!!load('prism_studied',[]).find(x=>x.key==='psychology|ego depletion').socratic,rev:load('prism_studied',[]).find(x=>x.key==='psychology|ego depletion').socratic.rev}));
ok('Level 5 mastered, mistake fixed, calibration and confidence logged',fin.m&&fin.fixed&&fin.cal==='Socratic: Ego depletion'&&fin.meta>=8,JSON.stringify(fin));
ok('saved with the topic, with an edit count for sync',fin.saved&&fin.rev>3,JSON.stringify(fin));
// 8. Sync keeps the newer drill, and a rebuilt lecture keeps the record.
const merged=await p.evaluate(()=>{const mine=load('prism_studied',[]),theirs=JSON.parse(JSON.stringify(mine));const t=theirs.find(x=>x.key==='psychology|ego depletion');t.socratic.level=2;t.socratic.rev=1;t.date=Date.now()+5000;t.prereqs=['Rebuilt on the laptop'];const m=mergeData({prism_studied:mine},{prism_studied:theirs}).prism_studied.find(x=>x.key==='psychology|ego depletion');return m.socratic.level+'|'+m.prereqs[0];return mergeList(mine,theirs,new Set()).find(x=>x.key==='psychology|ego depletion').socratic.level});
ok('sync merges each part: the drill with more edits, the newer lecture',merged==='5|Rebuilt on the laptop',String(merged));
const kept=await p.evaluate(()=>{saveStudied(S.lecture);return !!load('prism_studied',[]).find(x=>x.key==='psychology|ego depletion').socratic});ok('rebuilding keeps the drill record',kept);
// 9. 2.0: a failed defence in the audit is feedback and a review card. You are never sent back from Level 5 to Level 4.
const back=await p.evaluate(async()=>{const s=S.soc;Object.assign(s,{level:5,stage:'teach',mastered:false,turn:{kind:'teach'},l5:null});s.audit.push({id:'A9',kind:'devil',devil:0,q:'q',a:'a'});const before=queue().length;
 const real=window.ai;window.ai=async()=>({items:[{id:'A9',verdict:'fail',why:'It ignores the 23-lab result.',fix:'Name the preregistered replication.'}],synthesis:{verdict:'pass',why:'',missing:[]},student:{questions:[1,2,3].map(()=>({q:'q',right:true})),verdict:'v'}});try{await socAudit('a '.repeat(25),'b '.repeat(20),75)}finally{window.ai=real}
 renderSocratic();const card=queue().slice(before).find(c=>/Ego depletion: /.test(c.scenario));return [s.level,s.stage,s.l5.weakNotes.length,!!card&&/23-lab/.test(card.expertKey),/didn't hold up in the audit/.test($('socraticView').textContent)]});
ok('failed defence: feedback and a review card, no demotion',JSON.stringify(back)==='[5,"done",1,true,true]',JSON.stringify(back));
// 10. Daily limit is checked once, before anything starts.
const cap=await p.evaluate(async()=>{const s=S.soc;await actions['soc-reset']?.call;S.soc=null;const all=load('prism_studied',[]);delete all.find(x=>x.key==='psychology|ego depletion').socratic;save('prism_studied',all);
 S.ai.dailyCap=1;save('prism_usage',{day:new Date().toDateString(),calls:1});let asked='';const real=window.ask;window.ask=async t=>{asked=t;return false};try{await socStart(false)}catch(e){}finally{window.ask=real}return [asked,!!S.soc]});
ok('daily limit warns once up front',/needs about 3 AI calls/.test(cap[0])&&cap[1]===false,JSON.stringify(cap));
// 11. Voice: the rival speaks in the second voice, and spoken confidence is understood.
const voice=await p.evaluate(()=>{const said=[];const real=window.speak;window.speak=(t,done,v)=>{said.push([t.slice(0,30),v||'']);};
 S.soc={...socLoad(S.lecture)||{},stage:'drill',level:4,cart:{skills:[],synthesis:'x'},devils:[{q:'Rival says X',tries:0}],turn:{kind:'devil',devil:0,q:'Rival says X'},history:[],audit:[],devilsPassed:[],skills:[]};speech.soc=true;socVoice();speech.soc=false;window.speak=real;return said});
ok('voice: rival challenge in the second voice',voice[0]&&voice[0][1]==='challenger',JSON.stringify(voice));
// 12. Confused-student button seeds from your mistakes too.
await p.evaluate(()=>{save('prism_misconceptions',[{id:'M2',concept:'Ego depletion replication',mistake:'One big study proves it is real',discipline:'Psychology',topic:'Ego depletion',count:2}]);actions['novice-open']()});
ok('teach a confused student uses a recurring mistake',await p.$eval('#noviceBody',e=>/One big study proves it is real/.test(e.textContent)));
await p.evaluate(()=>$('noviceDlg').close());
await p.setViewportSize({width:380,height:800});await p.evaluate(()=>{setView('socratic');renderSocratic()});
ok('no sideways scroll on a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
console.log('errs',errs);await b.close()})();
