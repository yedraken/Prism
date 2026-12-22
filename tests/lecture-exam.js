// The exam on one lecture: how it's set, checked and marked, and that a paper with an unconfirmed key never reaches you.
const APP=require('./_app');const {chromium,devices}=require('playwright');const exam=require('./_exam');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
let mock,marks=[],bodies=[];
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;bodies.push(t);const j=mock.reply(t)||{parts:marks,overall:'o',misconceptions:[]};return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const setup=async(d,opts)=>{mock=exam(opts);bodies=[];await p.evaluate(d=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.strong={provider:'deepseek',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;persistAI();S.lecture={id:'L'+d,topic:'Stoic '+d,discipline:d,level:'intermediate',overview:'ov',title:'T',sections:[{heading:'H',teaching:'Taught text here.',sources:[]}],coreIdeas:[{idea:'Core idea'}],source:'[S1 · x]\nsource text',sourceList:[]};S.exam=null;saveExam();S.lecKey=null;renderLecture();showTab('workbench');setPane('workout');setView('exam')},d);await p.waitForSelector('[data-act=ex-lecture]')};
const set=()=>p.click('[data-act=ex-lecture]').then(()=>p.waitForSelector('#challengeView .ex-q',{timeout:15000}));

// 1. A maths paper. The second part first comes back with the wrong marking, so only that part is written again.
await setup('maths',{marking:['answer','proof'],write:(q,i,round)=>i===1&&round===1?{...q,marking:'reasoned'}:null});
ok('maths is marked on right answers and proofs',(await p.$$eval('#challengeView .item strong',x=>x.map(e=>e.textContent))).join()==='Right answer needed,Proof');
await set();
ok('a part that fails the checks is replaced, and good parts are kept',mock.seen.join()==='plan,write,solve,review,write,solve,review'&&/"number":"2"/.test(bodies[4])&&!/^Write only these independent \w+ exam parts \[\{[^\]]*"number":"1"/.test(bodies[4]),mock.seen.join());
ok('the key is confirmed by a second solution',await p.evaluate(()=>S.exam.questions.length===2&&S.exam.questions.every(q=>q.keyChecked)));
// 2. Marking: the code checks the number and the quotes, whatever the model says.
await p.fill('#ex-a-0','The area is 3.9 so that is my number. Long confident words.');await p.fill('#ex-a-1','By induction this is tight because each step follows.');
marks=[{number:'1',mark:7,quote:'The area is 3.9 so that is my number',feedback:'f',improve:'i'},{number:'2',mark:5,quote:'I never wrote this sentence at all ever',feedback:'f',improve:'i'}];
await p.click('#exSubmit');await p.waitForSelector('#challengeView .score',{timeout:15000});
const M=await p.evaluate(()=>S.exam.result.parts.map(x=>[x.mark,x.quote,!!x.capNote]));
ok('a wrong final number loses the answer marks',M[0][0]===4&&M[0][2],JSON.stringify(M));
ok('a quote you never wrote is removed',M[1][1]===''&&M[1][0]===5);
ok('the result is kept with its lecture',await p.evaluate(()=>load('prism_exams',[])[0].lectureId==='Lmaths'));
await p.click('[data-act=ex-close]');await p.waitForSelector('[data-act=ex-lecture]');ok('and listed under it',/Your earlier papers/.test(await p.textContent('#challengeView')));
// 3. The independent solver disagrees with the key both times.
await setup('maths',{marking:['answer','proof'],solve:5.5});await p.click('[data-act=ex-lecture]');await p.waitForFunction(()=>/No paper was started/.test($('toasts').textContent),null,{timeout:15000});
ok('a paper whose key can\'t be confirmed is never shown',await p.evaluate(()=>!S.exam)&&mock.seen.filter(x=>x==='write').length===2);
// 4. Philosophy is marked on reasoning, against boundaries written with the paper.
await setup('philosophy',{marking:['reasoned']});ok('philosophy is marked on reasoning',(await p.$$eval('#challengeView .item strong',x=>x.map(e=>e.textContent))).join()==='Marked on reasoning');
await set();ok('boundaries come with the paper',await p.evaluate(()=>S.exam.questions.every(q=>RUBRIC.every(([k])=>q._markScheme.boundaries[k]))));
await p.evaluate(()=>showTab('exam'));await p.waitForSelector('#examView .ex-q');ok('the paper is on one screen at a time',await p.$$eval('#challengeView .ex-q',x=>x.length)===0);
await p.evaluate(()=>showTab('workbench'));await p.waitForSelector('#challengeView .ex-q');
// 5. The free checks.
const ck=await p.evaluate(()=>checkPaper([{number:'a',marking:'reasoned',marks:5,text:'List the causes.',_markScheme:{defensiblePositions:['one']}},{number:'b',marking:'answer',marks:10,text:'Copy of this exact long sentence that sits inside the material word for word okay now',_markScheme:{}}],['philosophy'],15,'copy of this exact long sentence that sits inside the material word for word okay now').join(' '));
ok('recall, copied material and a missing answer are caught',/only asks for recall/.test(ck)&&/copies the studied material/.test(ck)&&/final answer/.test(ck));
ok('no sideways scroll on a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
