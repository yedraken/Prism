// Making a course: the first lesson is written while the plan arrives, the draft can be read at once, and later work is ready early.
// BENCH=1 prints how long each stage takes at a realistic writing speed. PRISM_URL can point at an older copy to compare.
const APP=require('./_app');const {chromium,devices}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const stand=(scale)=>{ // A stand-in AI that thinks, then writes at a steady rate, like the real ones.
 const K=1/scale,names=['Ordinary sentences to symbols','What "if" really promises','When an argument is valid','Finding the counterexample','Where logic runs out','Putting it to work'];
 const say=(n,seed)=>Array.from({length:n},(_,i)=>['a','promise','is','broken','only','when','rain','falls','and','nobody','drives'][(i*7+seed)%11]).join(' ')+'.';
 const lesson=(name,i)=>({name,searchTerms:'logical connective',skills:[1,2,3].map(k=>({name:`Do ${k} of ${name}`.slice(0,90),criterion:say(18,k)})),requires:i?[i]:[],goal:`Handle ${name.toLowerCase()} in a new case`,use:'You can tell what a contract really commits you to.',concepts:['Connective','Conditional'],mode:'formal'});
 window.log=[];window.simStart=performance.now();window.simNow=()=>Math.round((performance.now()-simStart)/K/1000);
 window.replies=t=>{
  if(/already designed, and lesson one is being taught/.test(t))return ['details',JSON.stringify({lessons:names.slice(1).map((n,i)=>{const {name,goal,...x}=lesson(n,i+1);return {number:i+2,...x}})}),4];
  if(/"later" holds the others/.test(t))return ['plan',JSON.stringify({outline:names,lessons:[lesson(names[0],0)],later:names.slice(1).map((n,i)=>({name:n,goal:lesson(n,i+1).goal})),capability:'c'}),4];
  if(t.startsWith('Plan a'))return ['plan',JSON.stringify({outline:names,capability:'c',lessons:names.map(lesson)}),4];
  if(/"look" is/.test(t)&&/Reference material:/.test(t))return ['lecture',JSON.stringify({title:'Lecture',overview:say(50,1),sections:[1,2,3,4].map(k=>({heading:'Section '+k,teaching:say(140,k),evidence:[]})),keyTerms:[1,2,3,4].map(k=>({term:'T'+k,meaning:say(20,k)})),debates:[],gaps:[],bigPicture:say(40,2),unlocks:[],look:[]}),4];
  if(t.startsWith('Check this finished')){ // Checking half a lesson takes about half the thought, and no longer describing a diagram saves about a third of the reply.
   const early=/are written so far/.test(t),part=early||/checked line by line separately/.test(t)?.5:1;
   return [early?'early':'review',JSON.stringify({issues:early&&window.earlyIssue?[earlyIssue]:[],skillStages:['explained','explained','explained'],termFixes:[],edits:(early?window.earlyEdits:window.edits)||[],blocking:early&&!!window.earlyBlock,concepts:early?[]:['Conditional'],diagram:null,pad:say(Math.round((/"diagram":null/.test(t)?260:170)*part),3)}),6*part];}
  if(t.startsWith('Write one constructed'))return ['quiz',JSON.stringify({items:[]}),4];
  if(t.startsWith('Set practice'))return ['practice',JSON.stringify({tasks:[1,2].map(k=>({flash:{front:'f'+k,back:'b'},operation:'op'+k,question:`Case ${k}: decide whether this ${k===1?'landlord’s letter':'bus timetable'} follows, and justify each step you take. ${say(20,k*3)}`,answer:say(40,k),reason:say(40,k+1),level:k===1?3:4,covers:k===1?[1,2]:[2,3]}))}),6];
  if(t.startsWith('Solve these'))return ['solve',JSON.stringify({solutions:[1,2].map(k=>({answer:say(90,k),problem:''}))}),12];
  if(t.startsWith('Compare each key'))return ['audit',JSON.stringify({checks:[1,2].map(()=>({pass:true,reason:say(20,1)}))}),12];
  if(t.startsWith('Evaluate the student'))return ['mark',JSON.stringify({pass:window.pass!==false,feedback:'Right.',points:[]}),4];
  if(t.startsWith('Suggest')||t.startsWith('Choose'))return ['see','{"look":[]}',1];
  return ['other','{}',1];
 };
 window.ai=ai=async(t,o={})=>{
  const [kind,text,think]=replies(t),e={kind,from:simNow(),prompt:t};log.push(e);const rate=60*4/K; // 60 tokens a second, about 4 letters each.
  const nap=ms=>new Promise((y,n)=>{const w=setTimeout(y,ms);o.signal?.addEventListener('abort',()=>{clearTimeout(w);n(Object.assign(new Error('x'),{name:'AbortError',quiet:true}))},{once:true})});
  if(window.fail===kind){await nap(20);throw new AIError('Server busy');}
  await nap(think*K*1000);const begin=performance.now();
  for(;;){const n=Math.floor((performance.now()-begin)/1000*rate);o.onText?.(text.slice(0,n));if(n>=text.length)break;await nap(25);}
  e.to=simNow();return JSON.parse(text);
 };
};
(async()=>{const b=await chromium.launch(),errs=[],bench=!!process.env.BENCH,scale=bench?3:25,c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await c.route(/^https?:/,async r=>{await new Promise(y=>setTimeout(y,1200/scale));return r.abort()});await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(stand,scale);await p.evaluate(()=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.visuals=false;persistAI();if(typeof aheadPause!=='undefined')aheadPause=30;courseScreen='new';showTab('guided')});
const begin=async()=>{await p.fill('#courseTopic','Propositional logic');await p.selectOption('#courseSubject','philosophy');await p.evaluate(()=>{log.length=0;simStart=performance.now()});await p.click('[data-step=plan]')};
if(bench){ // The same clicks a person would make, as soon as each is offered.
 const at=async(name,fn)=>{await fn();console.log(`${String(await p.evaluate(()=>simNow())).padStart(4)} s  ${name}`)};await begin();
 await at('first words to look at',()=>p.waitForFunction(()=>/Ordinary sentences/.test(document.querySelector('#guidedView').textContent),null,{polling:20,timeout:90000}));
 if(!await p.evaluate(()=>typeof makeCourse!=='undefined')){await p.waitForSelector('[data-step=write]',{timeout:90000});console.log(`${String(await p.evaluate(()=>simNow())).padStart(4)} s  plan done, tap to write the lesson`);await p.click('[data-step=write]');}
 await at('first lesson can be read',()=>p.waitForFunction(()=>((document.querySelector('#makeDraft')||document.querySelector('#guidedPreview')||{}).textContent||'').length>250,null,{polling:20,timeout:90000}));
 await at('first lesson checked',()=>p.waitForSelector('.journal .eyebrow',{timeout:120000}));
 await b.close();return;}
await begin();const NAMES=await p.waitForFunction(()=>making?.names.length===6&&!making.draft&&/Finding the counterexample/.test(document.querySelector('#makePanel').textContent),null,{timeout:8000}).then(()=>true,e=>e.message.slice(0,200));await p.waitForSelector('#makeDraft .lede p');

ok('the first lesson starts being written while the later ones are still being planned',await p.evaluate(()=>{const l=log.find(x=>x.kind==='lecture'),d=log.find(x=>x.kind==='details');return d&&(!d.to||l.from<d.to)}));
ok('the lesson names show before the lesson does',NAMES===true,NAMES===true?'':NAMES);
await p.waitForFunction(()=>making?.planned);ok('the plan is saved as soon as it is whole, before the lesson is ready',await p.evaluate(()=>{const c=savedCourses()[0];return c?.lessons.length===6&&!c.lessons[0].body}));
await p.evaluate(()=>showTab('today'));await p.evaluate(()=>showTab('guided'));ok('leaving and coming back keeps showing it',await p.isVisible('#makePanel'));
await p.waitForFunction(()=>making?.whole);ok('it says the draft is still being checked',/checking it/.test(await p.textContent('#makePanel [role=status]')));
await p.evaluate(()=>{const h=[...document.querySelectorAll('#makeDraft h3')][2];window.scrollTo(0,scrollY+h.getBoundingClientRect().top-120);window.was=h.getBoundingClientRect().top});
await p.waitForSelector('.journal .eyebrow');await p.waitForTimeout(60);
ok('when it is ready, you stay on the section you were reading',await p.evaluate(()=>{const h=document.querySelectorAll('.journal > section > h3')[2];return Math.abs(h.getBoundingClientRect().top-was)<30}));
ok('the first lesson knows how many lessons there are',await p.evaluate(()=>{const f=planSoFar('{"outline":["A, b","C \\"d\\""],"capability":"x","les'),g=planSoFar('{"outline":["A","Half a na');return f.names.length===2&&f.names[1]==='C "d"'&&!f.first&&g.names.length===1&&/"lecture":1,"of":6/.test(log.find(x=>x.kind==='quiz').prompt)}));
ok('one plan and one lecture were asked for, and nothing was written twice',await p.evaluate(()=>log.filter(x=>x.kind==='plan').length===1&&log.filter(x=>x.kind==='details').length===1&&log.filter(x=>x.kind==='lecture').length===1));
const same=await p.evaluate(()=>{const c=savedCourses()[0],u=JSON.parse(JSON.stringify(c.lessons[0]));delete u.body;const strip=s=>s.replace(/"history":\[[^\]]*\]/g,'');return [strip(newLecturePrompt({...c},{...u,skills:u.skills.map(s=>({...s,stage:undefined})),concepts:['Connective','Conditional']},[]))===strip(log.find(x=>x.kind==='lecture').prompt),c.lessons[0].skills.length,c.lessons[1].requires.length]});
ok('starting early changes nothing in what the lesson is asked for, and later lessons still build on it',same[0]&&same[1]===3&&same[2]===3,JSON.stringify(same));
// Practice while reading, the next lesson during the last question.
await p.evaluate(()=>{const s=document.querySelectorAll('.journal > section');s[Math.floor(s.length/2)].scrollIntoView()});await p.waitForFunction(()=>log.some(x=>x.kind==='practice'));
await p.locator('[data-step=try]').last().click();await p.waitForSelector('#courseAnswer');ok('practice starts while you read, and pressing Practise early waits for it instead of paying twice',await p.evaluate(()=>log.filter(x=>x.kind==='practice').length===1));
const answer=async()=>{await p.fill('#courseAnswer','Because the rule is broken only then.');await p.click('[data-step=check]');await p.waitForSelector('[data-step=next]')};
ok('the next lesson is not started on the first question',await p.evaluate(()=>log.filter(x=>x.kind==='lecture').length===1));
await answer();await p.click('[data-step=next]');await p.waitForFunction(()=>log.filter(x=>x.kind==='lecture').length===2);
ok('it starts on the last question, and knows how the first ones went',await p.evaluate(()=>/passed first time/.test(log.filter(x=>x.kind==='lecture')[1].prompt)&&!savedCourses()[0].lessons[0].done));
await p.evaluate(()=>{pass=false});await p.fill('#courseAnswer','Hm.');for(let i=0;i<2;i++){await p.click('[data-step=check]');await p.waitForFunction(()=>!courseWorking&&/Try again/.test(document.querySelector('#guidedView').textContent))}await p.evaluate(()=>{pass=true});
await answer();await p.click('[data-step=next]');await p.waitForSelector('#aheadDraft, .journal .eyebrow');ok('reaching it early shows it being written',await p.evaluate(()=>savedCourses()[0].at===1&&(!!document.querySelector('#aheadDraft')||!!savedCourses()[0].lessons[1].body)));
await p.waitForSelector('.journal .eyebrow');ok('it opens by itself when it is ready',await p.evaluate(()=>!!savedCourses()[0].lessons[1].body&&savedCourses()[0].lessons[0].done===true));
await p.click('[data-step=rewrite]');await p.waitForFunction(()=>savedCourses()[0].lessons[1].body.adjusted==='Prerequisite review');ok('if the last question went badly, a version with more support is offered',await p.evaluate(()=>/Bridge these earlier gaps[^\n]*Do \d of Ordinary sentences/.test(log.filter(x=>x.kind==='lecture').at(-1).prompt)));
// Stopping and failing.
await p.evaluate(()=>{courseScreen='new';showTab('guided')});await begin();await p.waitForFunction(()=>making?.names.length);await p.click('[data-act=make-stop]');await p.waitForSelector('#courseTopic');ok('it can be stopped, and your topic is still there',await p.inputValue('#courseTopic')==='Propositional logic'&&await p.evaluate(()=>!courseWorking&&savedCourses().length===1));
await p.evaluate(()=>{fail='lecture'});await begin();await p.waitForSelector('[data-step=write]');ok('if the lesson fails, the plan is kept and you can try again',await p.evaluate(()=>savedCourses().length===2&&!savedCourses()[0].lessons[0].body));
await p.evaluate(()=>{fail='plan';courseScreen='new';showTab('guided')});await begin();await p.waitForSelector('#courseTopic');await p.waitForFunction(()=>!courseWorking);ok('if the plan fails, nothing is saved',await p.evaluate(()=>savedCourses().length===2)&&await p.inputValue('#courseTopic')==='Propositional logic');
ok('small slips in a plan are put right without asking again',await p.evaluate(()=>{const r=tidyPlan({lessons:[{name:'A',goal:'g '.repeat(300),mode:'Formal reasoning',concepts:'x, y'},{name:'B',goal:'h',mode:'?',skills:[{name:'S'}]},{name:'C',goal:'i',mode:'history',concepts:['z']}]});return planFits(r,false)&&r.lessons[0].mode==='formal'&&r.lessons[1].concepts[0]==='S'}));
// A first plan that breaks the rules is asked for again, and the lesson written from it is dropped.
await p.evaluate(()=>{fail='';log.length=0;const old=replies;let n=0;replies=t=>{const r=old(t);if(r[0]==='plan'){const v=JSON.parse(r[1]);n++;if(n===1)v.later[2].name=v.later[1].name;else v.lessons[0].goal='A better goal for the first lesson';r[1]=JSON.stringify(v)}return r};courseScreen='new';showTab('guided')});
await begin();await p.waitForSelector('.journal .eyebrow',{timeout:60000});ok('if the plan has to be redone, the first lesson matches the new one',await p.evaluate(()=>{const u=savedCourses()[0].lessons[0],l=log.filter(x=>x.kind==='lecture').at(-1);return u.goal==='A better goal for the first lesson'&&l.prompt.includes(u.goal)&&!!u.body}));
// The second part of the plan: a slip is asked for again, and a failure never costs you the lesson you're reading.
await p.evaluate(()=>{log.length=0;planPause=20;const old=replies;let n=0;replies=t=>{const r=old(t);if(r[0]==='details'&&++n===1){const v=JSON.parse(r[1]);v.lessons.splice(1,1);r[1]=JSON.stringify(v)}return r};courseScreen='new';showTab('guided')});
await begin();await p.waitForSelector('.journal .eyebrow',{timeout:60000});ok('a later lesson left out of the plan is asked for once more',await p.evaluate(()=>{const c=savedCourses()[0];return log.filter(x=>x.kind==='details').length===2&&log.filter(x=>x.kind==='lecture').length===1&&c.lessons.length===6&&c.lessons.slice(1).every(u=>u.skills.length===3&&u.concepts.length===2)&&c.lessons[2].requires.length===3}));
await p.evaluate(()=>{fail='details';log.length=0;$('toasts').innerHTML='';courseScreen='new';showTab('guided')});await begin();await p.waitForSelector('.journal .eyebrow',{timeout:60000});
const D=await p.evaluate(()=>{const c=savedCourses()[0];return {tries:log.filter(x=>x.kind==='details').length,lectures:log.filter(x=>x.kind==='lecture').length,body:!!c.lessons[0].body,names:c.lessons.map(u=>u.name).length,goals:c.lessons.slice(1).every(u=>u.skills[0].name===u.goal&&u.requires.length>0),told:/couldn't plan the later lessons in full/.test($('toasts').textContent)}});
ok('if they can’t be planned at all, lesson one stays, the others are taught from their goals, and it says so',D.tries===2&&D.lectures===1&&D.body&&D.names===6&&D.goals&&D.told,JSON.stringify(D));await p.evaluate(()=>{fail=''});
await p.evaluate(()=>{log.length=0;S.ai.p.ollama={...(S.ai.p.ollama||{}),model:'local'};courseScreen='new';showTab('guided')});
ok('the two parts ask for the same course, with the same guidance',await p.evaluate(()=>{const [w,f,r]=['whole','first','rest'].map(part=>planRequest('Logic','philosophy','intermediate',tempoDefaults(),{part,design:{later:[{number:2,name:'B',goal:'g'}]}})),cut=x=>x.slice(0,x.indexOf(JSON.stringify(paths)));return cut(w)===cut(f)&&cut(f)===cut(r)&&cut(w).length>3000&&/lessons 2 to 2/.test(r)&&!/"goal":"observable/.test(r)}));
await p.evaluate(()=>{courseScreen='new';showTab('guided')});await p.check('#checkFirst');await begin();await p.waitForSelector('[data-step=diagnose]');ok('three questions first is still there if you want it, and is remembered',await p.evaluate(()=>!log.some(x=>x.kind==='lecture')&&load('prism_learning_options',{}).checkFirst===true));
ok('it fits a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,700));process.exit(1)});
