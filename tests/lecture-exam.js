const APP=require('./_app');
const {chromium,devices}=require('playwright');let calls=[],bodies=[],paperN=0;
const mp={title:'Limits paper',instructions:'Answer all.',questions:[
 {number:'1(a)',_plan:'p',marking:'answer',_workedSolution:'2+2',_markScheme:{finalAnswer:'4.5',finalValue:4.5,tolerance:0.01,finalMarks:3,mustInclude:[]},marks:7,topics:['t'],text:'Compute the area under the novel curve to one decimal place.'},
 {number:'1(b)',_plan:'p',marking:'proof',_workedSolution:'Proof...',_markScheme:{mustInclude:[]},marks:8,topics:['t'],text:'Prove or refute that the bound in part (a) is tight.'}]};
const ph={title:'Free will paper',instructions:'',questions:[
 {number:'1',_plan:'p',marking:'reasoned',_markScheme:{defensiblePositions:['Yes because','No because'],firstClassAnswer:'x'},marks:15,topics:['t'],text:'Is the Stoic account of assent compatible with a surgeon whose hand slips? Defend a position.'},
 ]};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;bodies.push(t);let j,k;
  if(t.includes('senior university examiner')){k='paper';paperN++;j=global.P;if(global.badFirst&&paperN===1)j={...global.P,questions:[{...global.P.questions[0],marking:'reasoned'}]}}
  else if(t.includes('Solve these exam parts')){k='solve';j={answers:[{number:'1(a)',working:'w',finalAnswer:global.other||'4.5',finalValue:global.otherV??4.5}]}}
  else if(t.includes('solutions to these exam parts disagree')){k='reconcile';j={fixes:[{number:'1(a)',workedSolution:'fixed',finalAnswer:'5.5',finalValue:5.5,ambiguous:false}]}}
  else if(t.includes('rigorous university examiner')){k='mark';j={parts:global.M,overall:'o',misconceptions:[]}}
  calls.push(k);return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const setup=(d)=>p.evaluate(d=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.strong={provider:'deepseek',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();S.lecture={id:'L'+d,topic:'Stoic '+d,discipline:d,level:'intermediate',overview:'ov',title:'T',sections:[{heading:'H',teaching:'Taught text here.',sources:[]}],coreIdeas:[{idea:'Core idea'}],source:'[S1 · x]\nsource text',sourceList:[]};S.exam=null;saveExam();S.lecKey=null;renderLecture();showTab('workbench');setPane('workout');setView('exam')},d);
global.P=mp;await setup('maths');await p.waitForTimeout(150);
console.log('1 tabs',await p.$$eval('#workTabs button',x=>x.map(e=>e.textContent)),'modes',await p.$$eval('#challengeView .item strong',x=>x.map(e=>e.textContent)));await p.screenshot({path:'x1.png'});
global.badFirst=true;await p.click('[data-act=ex-lecture]');await p.waitForSelector('#challengeView .ex-q',{timeout:8000});global.badFirst=false;console.log('2 calls',calls,'chips',await p.$$eval('#challengeView .chip.cool',x=>x.map(e=>e.textContent)),'keyChecked',await p.evaluate(()=>S.exam.questions[0].keyChecked));await p.screenshot({path:'x2.png',fullPage:true});
const pr=bodies[0];console.log('  prompt',['Use an object not worked','How to set Maths','hardest question','tempting wrong turn','answer, proof'].map(x=>pr.includes(x)));
calls=[];
await p.fill('#ex-a-0','The area is 3.9 so that is my number. Long confident words.');await p.fill('#ex-a-1','By induction this is tight because each step follows.');
global.M=[{number:'1(a)',mark:7,quote:'The area is 3.9 so that is my number',feedback:'f',improve:'i'},{number:'1(b)',mark:5,quote:'I never wrote this sentence at all ever',feedback:'f',improve:'i'}];
await p.click('#exSubmit');await p.waitForSelector('#challengeView .score',{timeout:8000});console.log('3 marks',await p.evaluate(()=>S.exam.result.parts.map(x=>[x.mark,x.quote,!!x.capNote])),await p.textContent('#challengeView .score'));await p.screenshot({path:'x3.png',fullPage:true});
const mk=bodies[bodies.length-1];console.log('  rules',mk.includes('answer: Check the final'),mk.includes('proof: Follow'),mk.includes('reasoned: There'));
console.log('  progress',await p.evaluate(()=>topicStats().map(t=>t.topic+':'+t.score)),await p.evaluate(()=>load('prism_exams')[0].lectureId));
await p.click('[data-act=ex-close]');await p.waitForTimeout(150);console.log('4 back',await p.$$eval('#challengeView h3',x=>x.map(e=>e.textContent)));
// wrong key corrected
global.other='5.5';global.otherV=5.5;calls=[];await p.click('[data-act=ex-lecture]');await p.waitForSelector('#challengeView .ex-q');console.log('5 clash',calls,await p.evaluate(()=>[S.exam.questions[0]._markScheme.finalValue,S.exam.questions[0].keyChecked]));await p.evaluate(()=>{S.exam=null;saveExam()});global.other=null;global.otherV=null;
// humanities
paperN=0;global.P=ph;await setup('philosophy');await p.waitForTimeout(150);console.log('6 modes',await p.$$eval('#challengeView .item strong',x=>x.map(e=>e.textContent)));calls=[];await p.click('[data-act=ex-lecture]');await p.waitForSelector('#challengeView .ex-q');console.log('  calls',calls,'note',await p.textContent('#challengeView .ex-q .small.muted'));
await p.evaluate(()=>{showTab('exam')});await p.waitForTimeout(200);console.log('7 tab shows paper',await p.$$eval('#examView .ex-q',x=>x.length),'study emptied',await p.$$eval('#challengeView .ex-q',x=>x.length));
await p.evaluate(()=>showTab('workbench'));await p.waitForTimeout(200);console.log('  back',await p.$$eval('#challengeView .ex-q',x=>x.length));
// checks
console.log('8 check',await p.evaluate(()=>checkPaper([{number:'a',marking:'reasoned',marks:5,text:'List the causes.',_markScheme:{defensiblePositions:['one']}},{number:'b',marking:'answer',marks:10,text:'Copy of this exact long sentence that sits inside the material word for word okay now',_markScheme:{}}],['philosophy'],15,'copy of this exact long sentence that sits inside the material word for word okay now')));
console.log('9 nums',await p.evaluate(()=>[numbersIn('3/4 and 1,200 and 3 x 10^5'),sameAnswer({finalValue:.75,tolerance:0},{finalValue:'0.75'}),sameAnswer({finalAnswer:'dx/dt = 3'},{finalAnswer:'dx/dt = 4'})]));
console.log('overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await b.close();console.log('errs',errs)})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
