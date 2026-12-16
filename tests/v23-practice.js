// Version 2.3: Practice. Four short modes in one tab: Quick Fire (due cards and one-step applications, timed, free, resumable),
// a short Socratic Tutor session ending in a free teach-back, Bug Hunt (a flipped link in your own causal map), and an Exam that
// is offered at milestones. The Exam tab is gone from the bottom bar, and Today offers Quick Fire for due cards.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();await p.setViewportSize({width:412,height:900});
const errs=[];p.on('pageerror',e=>errs.push(e.message));const calls=[];
await c.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(/deepseek|openai|anthropic|gemini/.test(u))calls.push(u);return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);

// A lecture with check questions and a causal diagram, and some cards: 5 flashcards due, 1 due later, 1 transfer card due.
await p.evaluate(()=>{
  const src='Aldosterone raises sodium reabsorption. Sodium reabsorption raises blood volume. Blood volume raises blood pressure. Aldosterone raises potassium secretion.';
  const D={kind:'causal',title:'Aldosterone',fromSource:true,checked:true,nodes:[['a','Aldosterone'],['b','Sodium reabsorption'],['c','Blood volume'],['d','Blood pressure'],['k','Potassium secretion']].map(([id,label])=>({id,label})),
    edges:[['a','b','Aldosterone raises sodium reabsorption.'],['b','c',''],['c','d',''],['a','k','']].map(([from,to,quote])=>({from,to,sign:'+',...(quote?{check:'ok',quote}:{})}))};
  S.lecture={id:'L1',topic:'Renal sodium',title:'Renal sodium',discipline:'lifesci',source:src,overview:'o',sourceList:[{id:'S1',label:'Notes'}],
    coreIdeas:[{id:'K1',idea:'Aldosterone raises sodium reabsorption, and water follows.',terms:['sodium','water']},{id:'K2',idea:'Blood volume sets blood pressure.',terms:['volume','pressure']}],
    sections:[{heading:'Aldosterone',teaching:'Aldosterone raises sodium reabsorption.',sources:['S1'],check:{question:'If aldosterone is blocked, what happens to sodium reabsorption?',answer:'It falls.'},diagram:D},
      {heading:'Volume',teaching:'Blood volume raises blood pressure.',sources:['S1'],check:{question:'If blood volume falls, what happens to pressure?',answer:'Pressure falls.'}}]};
  saveStudied(S.lecture);
  const now=Date.now(),card=(id,kind,due)=>({id,kind,topic:'Renal sodium',scenario:'Q '+id,expertKey:'A '+id,dueAt:now+due*60000});
  save('prism_spaced_queue',[card('f1','fact',-50),card('f2','fact',-40),card('f3','fact',-30),card('f4','fact',-20),card('f5','fact',-10),card('later','fact',600),card('t1','transfer',-5)]);
  counts();saveSession();return flushStore();
});

// 1. The bottom bar has Practice, not Exam; Practice shows four modes, and the exam waits for a milestone.
const nav=await p.evaluate(()=>[...document.querySelectorAll('.tab')].map(t=>t.dataset.tab));
ok('the bottom bar has Practice and no Exam tab',nav.includes('practice')&&!nav.includes('exam'),JSON.stringify(nav));
await p.click('.tab[data-tab=practice]');
const H=await p.evaluate(()=>({cards:[...document.querySelectorAll('.practice-card h3')].map(h=>h.textContent),locked:!!document.querySelector('.practice-card.locked'),qf:document.querySelector('.qf-card')?.textContent||''}));
ok('Practice offers Quick Fire, the Tutor, Bug Hunt and the Exam',H.cards.length===4&&/Quick Fire/.test(H.cards[0])&&/Tutor/.test(H.cards[1])&&/Bug Hunt/.test(H.cards[2])&&/Exam/.test(H.cards[3]),JSON.stringify(H.cards));
ok('with nothing earned yet, the exam is locked and says how to unlock it',H.locked&&/after you apply a topic/.test(await p.textContent('#practiceBox')));
ok('Quick Fire says how many are ready, counting the open lecture\'s checks',/8 ready now/.test(H.qf),H.qf.slice(0,200));

// 2. Today offers Quick Fire for due cards.
const today=await p.evaluate(()=>todayPlan().map(x=>[x.t,x.a]));
ok('Today offers Quick Fire instead of a flashcard deck',today.some(([t,a])=>/^Quick Fire: 5 cards due/.test(t)&&a==='qf-start'),JSON.stringify(today));

// 3. A Quick Fire round: most overdue first, an application every third item, a timer, and misses come back.
await p.click('#practiceBox [data-act=qf-start]');await p.waitForSelector('.qf');
const R=await p.evaluate(()=>S.qf.items.map(x=>x.t==='check'?'C':x.app?'A':x.id));
ok('a round is due cards, most overdue first, with an application every third item',JSON.stringify(R)==='["f1","f2","A","f3","f4","C","f5","C"]',JSON.stringify(R));
await p.waitForTimeout(2200);
const clock=await p.textContent('#qfClock');ok('the clock counts down from 3 minutes',/^2:5\d$/.test(clock),clock);
await p.click('[data-act=qf-show]');await p.click('[data-act=qf-grade][data-ok="0"]');
const M=await p.evaluate(()=>({items:S.qf.items.map(x=>(x.again?'*':'')+(x.id||x.t)),f1:queue().find(c=>c.id==='f1')}));
ok('a miss is graded Again and comes back three items later in the same round',M.items[4]==='*f1'&&M.f1.st>0&&M.f1.dueAt-Date.now()<15*60000,JSON.stringify(M.items));
await p.click('[data-act=qf-show]');await p.click('[data-act=qf-grade][data-ok="1"]');
ok('a right answer moves the card out to its next FSRS review',await p.evaluate(()=>{const c=queue().find(c=>c.id==='f2');return c.st>0&&c.dueAt-Date.now()>DAY/2}));

// 4. Leaving the app mid-round and coming back resumes it.
await p.evaluate(()=>flushStore());await p.reload();await p.waitForFunction(()=>window.prismReady===true);
await p.click('.tab[data-tab=practice]');
const Re=await p.evaluate(()=>({i:S.qf?.i,shown:/3 of 9/.test(document.querySelector('.qf')?.textContent||'')}));
ok('a round you leave is resumed where you were',Re.i===2&&Re.shown,JSON.stringify(Re));
// The application item: a transfer card. Then answer the rest; miss the lecture check so it becomes a review card.
for(let k=0;k<20;k++){const done=await p.evaluate(()=>!S.qf||S.qf.done);if(done)break;
  const isCheck=await p.evaluate(()=>S.qf.items[S.qf.i].t==='check'&&!S.qf.items[S.qf.i].again);
  await p.click('[data-act=qf-show]');await p.click(`[data-act=qf-grade][data-ok="${isCheck?0:1}"]`);}
const F=await p.evaluate(()=>({txt:document.querySelector('.qf')?.textContent||'',days:load('prism_qf_days',[]),checks:queue().filter(c=>c.kind==='check').map(c=>c.scenario),log:load('prism_qf_log',[])[0]}));
ok('the round ends with a score and a streak',/Quick Fire done/.test(F.txt)&&/right first time/.test(F.txt)&&/1 day in a row/.test(F.txt)&&F.days.length===1,F.txt.slice(0,200));
ok('a missed lecture check goes to Review as a card',F.checks.some(t=>/blocked|falls/.test(t)),JSON.stringify(F.checks));
ok('only first tries count toward the score',F.log&&F.log.n===8&&F.log.right===5,JSON.stringify(F.log));
ok('Quick Fire made no AI call',calls.length===0,String(calls.length));
await p.click('[data-act=qf-close]');

// 5. Bug Hunt: one link of your own map is flipped. A wrong guess gets another try; the right one shows the source.
await p.click('#practiceBox [data-act=bug-start]');await p.waitForSelector('.bug-link');
const B=await p.evaluate(()=>({k:S.bug.k,links:[...document.querySelectorAll('.bug-link')].map(x=>x.textContent),svg:!!document.querySelector('#practiceBox svg')}));
ok('Bug Hunt flips a link your sources state, and draws the map',B.k===0&&B.svg&&/Aldosterone lowers sodium reabsorption/.test(B.links[0]),JSON.stringify(B));
await p.click('.bug-link[data-j="1"]');ok('a wrong pick says the link is right and allows another try',/That link is right as drawn/.test(await p.textContent('#practiceBox')));
await p.click('.bug-link[data-j="0"]');
const B2=await p.textContent('#practiceBox');
ok('the right pick shows the real direction with the source sentence',/Found it/.test(B2)&&/aldosterone raises sodium reabsorption/i.test(B2)&&/Your source/.test(B2),B2.slice(0,300));
ok('Bug Hunt results are kept',await p.evaluate(()=>load('prism_bughunt',[])[0]?.found===true));
await p.click('[data-act=bug-close]');

// 6. A Tutor session: three counted questions, then a free teach-back; a missed idea goes to Review.
await p.evaluate(()=>{const l=S.lecture,s={v:1,key:studiedKey(l),lectureId:l.id,topic:l.topic,discipline:'lifesci',at:Date.now(),
  skills:[{id:'K1',kind:'core',text:'Aldosterone raises sodium reabsorption, and water follows.',terms:[],section:0,diag:null,pass:0,fails:0,asked:0},{id:'K2',kind:'core',text:'Blood volume sets blood pressure.',terms:[],section:1,diag:null,pass:0,fails:0,asked:0}],
  diag:[],cart:{skills:[{id:'K1',anchors:['sodium','water follows'],syn:{},traps:[],probe:'A drug blocks aldosterone. What happens to sodium and water?',unprompted:'Predict the effect on urine volume.',model:'Less sodium is reabsorbed, so less water follows and urine volume rises.',checks:{},commits:{}},
    {id:'K2',anchors:['volume','pressure'],syn:{},traps:[],probe:'After a bleed, what happens to blood pressure?',unprompted:'Predict pressure after a transfusion.',model:'Blood volume falls, so pressure falls.',checks:{},commits:{}}]},
  devils:[],devilsPassed:[],level:2,checks:0,turns:0,done:{},history:[],audit:[],stage:'drill',conf:null,credited:[]};
  s.turn=socNext(s);S.soc=s;socSave()});
await p.click('.tab[data-tab=practice]');
ok('the Tutor card offers a session on the open lecture',/Three questions on Renal sodium/.test(await p.textContent('#practiceBox')));
await p.click('#practiceBox [data-act=tutor-start]');await p.waitForSelector('.tutor-bar');
ok('a session shows its progress bar over the drill',/question 1 of 3, then teach it back/.test(await p.textContent('.tutor-bar')));
for(let k=0;k<3;k++)await p.evaluate(()=>{const t=S.soc.turn,a=t.skill==='K1'?'Less sodium is reabsorbed in the kidney, so less water follows it back into the blood.':'Blood volume falls after the bleed, so the pressure in the arteries falls too.';socAnswer(a,75);renderSocratic()});
const T=await p.evaluate(()=>({teach:S.soc.session.teach,n:S.soc.session.n,box:!!$('tutorTeach'),bar:document.querySelector('.tutor-bar')?.textContent||''}));
ok('after three questions the session asks you to teach it back',T.teach&&T.n===3&&T.box&&/teach it back/.test(T.bar),JSON.stringify(T));
await p.fill('#tutorTeach','Aldosterone makes the kidney keep more sodium, and water follows the sodium by osmosis, so more fluid stays in the body. That is why blocking it leads to more urine and a drier patient.');
await p.click('[data-act=tutor-teach]');
const T2=await p.evaluate(()=>({res:S.soc.session.result?.per?.map(x=>x.id+':'+x.pass),done:S.soc.session.done,txt:$('socraticView').textContent,card:queue().some(c=>c.kind==='card'&&/explain to a confused student/.test(c.scenario))}));
ok('the teach-back is marked for free against each idea you were asked about',T2.done&&JSON.stringify(T2.res)==='["K1:true","K2:false"]',JSON.stringify(T2.res));
ok('the summary shows what you covered, and the idea you left out goes to Review',/Tutor session done/.test(T2.txt)&&/3 of 3 questions right/.test(T2.txt)&&/covered 1 of the 2 ideas/.test(T2.txt)&&T2.card,T2.txt.slice(0,240));
await p.click('[data-act=tutor-again]');
ok('another session starts fresh, at the same drill level',await p.evaluate(()=>S.soc.session.n===0&&!S.soc.session.done&&S.soc.level>=2));
ok('the Tutor made no AI call',calls.length===0,String(calls.length));

// 7. Milestones: a topic you've applied unlocks an exam, which opens the exam screen under Practice.
await p.evaluate(()=>{unlockTransfer('Renal sodium','workout');showTab('practice')});
const E=await p.evaluate(()=>document.querySelector('.practice-card.ready')?.textContent||'');
ok('applying a topic unlocks an exam offer',/Renal sodium is ready for an exam/.test(E),E.slice(0,200));
await p.click('.practice-card.ready [data-act=go-tab]');
ok('the exam opens, with Practice marked in the bottom bar',await p.evaluate(()=>!document.querySelector('[data-view=exam]').hidden&&document.querySelector('.tab[aria-current=page]')?.dataset.tab==='practice'));

await p.evaluate(()=>showTab('practice'));await p.screenshot({path:'practice.png',fullPage:true});
console.log('errs',errs);await b.close()})();
