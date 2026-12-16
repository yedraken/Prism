const APP=require('./_app');
const {chromium,devices}=require('playwright');let mode='ok',gist=null,hold=null;
const lec={title:'Rome',overview:'o',breadth:[],sections:[{heading:'Fall',teaching:'Rome fell in 476.',sources:['S1'],confidence:'high'},{heading:'Why',teaching:'Taxes strained it.',sources:['S1'],confidence:'high'}],coreIdeas:[{idea:'i'}],flashcards:[],reviewCards:[]};
(async()=>{const b=await chromium.launch();const mk=async o=>{const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark',...o});
await c.route('**/*',async r=>{const u=r.request().url(),m=r.request().method(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(u.startsWith('file:'))return r.continue();if(m==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('api.github.com')){if(u.includes('/gists?'))return r.fulfill({json:gist?[{id:'g',files:{'prism-sync.json':{}}}]:[],headers:H});if(m==='GET')return r.fulfill({json:{files:{'prism-sync.json':{content:gist}}},headers:H});const q=JSON.parse(r.request().postData());gist=q.files['prism-sync.json'].content;return r.fulfill({json:{id:'g'},headers:H})}
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData());if(mode==='401')return r.fulfill({status:401,json:{error:{message:'bad key'}},headers:H});
  if(hold&&q.stream){await hold.p;}
  const body=q.stream?`data: ${JSON.stringify({choices:[{delta:{reasoning_content:'hm'}}]})}\n\ndata: ${JSON.stringify({choices:[{delta:{content:JSON.stringify(lec)}}]})}\n\ndata: [DONE]\n\n`:JSON.stringify({choices:[{message:{content:JSON.stringify(q.messages[0].content.includes('strict fact-checker')?{total:1,problems:[]}:q.messages[0].content.includes('examining why')?{disputes:[]}:lec)}}]});
  return r.fulfill({body,contentType:q.stream?'text/event-stream':'application/json',headers:H})}
 return r.abort()});return c};
const c=await mk();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const seed=()=>p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();S.cards=[{id:'a',checked:true,mine:true,badge:'WIKIPEDIA',title:'Rome',text:'Rome fell in 476 and taxes strained it for many years before that. '.repeat(4)}];$('topic').value='Rome';showTab('workbench');renderCards()});
await seed();
let res;hold={p:new Promise(r=>res=r)};
await p.click('#lecBtn').catch(()=>{});await p.evaluate(()=>{});await p.waitForTimeout(300);
console.log('1 waiting',(await p.innerText('#buildBox')).replace(/\n+/g,' | '));await p.screenshot({path:'b1.png'});
res();hold=null;await p.waitForFunction(()=>S.build?.end,{timeout:9000});console.log('2 done',(await p.innerText('#buildBox')).replace(/\n+/g,' | '));await p.screenshot({path:'b2.png'});
await p.waitForTimeout(6300);console.log('  hidden after',await p.isHidden('#buildBox'));
// stage order
await p.evaluate(()=>{window.seen=[];const o=buildDraw;});
mode='401';await p.evaluate(()=>clearCache());await p.evaluate(()=>{S.lecture=null;S.lecKey=null;renderLecture();setPane('sources')});await p.click('#lecBtn');await p.waitForFunction(()=>S.build?.fail,{timeout:6000});console.log('3 fail',(await p.innerText('#buildBox')).replace(/\n+/g,' | '));await p.screenshot({path:'b3.png'});await p.click('[data-act=build-hide]');mode='ok';
// reset study clears exam
const seedExam=()=>p.evaluate(()=>{S.exam={id:'y',title:'Live',questions:[{text:'q',marks:5}],answers:[],minutes:15,topics:['Rome'],disciplines:['history'],conf:60};saveExam();save('prism_exams',[{id:'x',title:'Old',percent:50,grade:'2:2',date:1,topics:['Rome']}]);save('prism_calibration',[{at:2,topic:'Exam: Old',topics:['Rome'],score:50},{at:3,topic:'Rome',score:70}]);save('prism_vault',[{id:'v',title:'t',content:'c',date:1}])});
await seedExam();await p.evaluate(()=>openSettings('data'));await p.waitForTimeout(100);await p.screenshot({path:'b4.png',fullPage:false});console.log('4 tab visible',await p.evaluate(()=>{const r=document.querySelector('.dtabs [data-s=data]').getBoundingClientRect();return [r.left>=0,r.right<=innerWidth]}));
await p.click('[data-act=reset-exams]');await p.click('#askYes');await p.waitForTimeout(250);console.log('5 exams',await p.evaluate(()=>[load('prism_exams',[]).length,localStorage.prism_exam,load('prism_calibration').map(x=>x.topic),vault().length,!!S.exam,$('setDlg').open]));
await seedExam();await p.evaluate(()=>openSettings('data'));await p.waitForTimeout(100);await p.click('[data-act=reset-study]');await p.click('#askYes');await p.waitForTimeout(600);console.log('6 study',await p.evaluate(()=>[!!S.exam,!!S.lecture,load('prism_exams',[]).length,vault().length]));
// sync reset
await seed();await p.evaluate(()=>{S.ai.p.github={key:'t'};persistAI();save('prism_vault',[{id:'v',title:'t',content:'c',date:1}]);save('prism_exams',[{id:'x',title:'Old',percent:50,date:1,topics:['R']}])});await p.evaluate(()=>syncNow());
const c2=await mk();const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);await q.evaluate(()=>{S.ai.p.github={key:'t'};persistAI()});await q.evaluate(()=>syncNow());console.log('7 device2 has',await q.evaluate(()=>[vault().length,load('prism_exams',[]).length]));
await p.evaluate(()=>openSettings('data'));await p.waitForTimeout(100);await p.fill('#resetWord','RESET');await p.click('#resetAll');await p.click('#askYes');await p.waitForTimeout(900);
console.log('8 after reset',await p.evaluate(()=>[Object.keys(localStorage).filter(k=>/^prism_/.test(k)),S.ai.syncOff,S.ai.resetSeen>0]),gist.slice(0,40));
await p.waitForTimeout(1800);console.log('  auto sync stays empty',await p.evaluate(()=>[vault().length,load('prism_exams',[]).length]));
await q.evaluate(()=>syncNow().catch(()=>{}));await q.waitForTimeout(800);console.log('9 device2 follows',await q.evaluate(()=>[vault().length,load('prism_exams',[]).length,S.ai.resetSeen>0]));
await p.evaluate(()=>save('prism_vault',[{id:'new',title:'n',content:'c',date:9}]));await p.evaluate(()=>syncNow());await q.evaluate(()=>syncNow());await q.waitForTimeout(300);console.log('10 new work syncs',await q.evaluate(()=>vault().length));
await b.close();console.log('errs',errs)})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
