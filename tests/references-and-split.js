const APP=require('./_app');
const {chromium,devices}=require('playwright');let bodies=[];let hold=null;
const lec={title:'Rome',overview:'Rome fell (S1). According to S2, it was slow.',breadth:[],sections:[{heading:'Fall',teaching:'Rome fell in 476 [S2]. S1 says that taxes mattered (S1, S2). The S3 nerve root is unrelated to Rome.',sources:['S2','S1'],confidence:'high'},{heading:'Why',teaching:'Taxes strained Rome.',sources:['S1'],confidence:'high'},{heading:'After',teaching:'Odoacer ruled Italy.',sources:['S2'],confidence:'high'}],conflicts:[],coreIdeas:[{idea:'i'}],gaps:['Plague (S1)']};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;bodies.push(t);let j=lec;
  if(t.includes('Write study cards')){if(hold)await hold.p;j={reviewCards:[{front:'Why did the Western Roman Empire fall (S1)?',back:'Taxes',source:'S1',quote:'',section:1}],flashcards:[{front:'When did Rome fall in the West?',back:'476',source:'S2',quote:'',section:1}]}}
  else if(t.includes('strict fact-checker'))j={total:3,problems:[]};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();S.cards=[{id:'a',checked:true,badge:'WIKIPEDIA · OVERVIEW',title:'Fall of Rome',text:'Rome fell in 476 and taxes strained Rome under Odoacer for years. '.repeat(4)},{id:'b',checked:true,badge:'OPENALEX',title:'Roman tax study (2019)',year:2019,doi:'10.1/x',text:'Rome taxes rose and Rome fell in 476 when Odoacer ruled Italy after. '.repeat(4)}];$('topic').value='Rome';showTab('workbench');renderCards();setPane('sources')});
let res;hold={p:new Promise(r=>res=r)};
await p.click('#lecBtn');await p.waitForFunction(()=>S.build?.end,{timeout:8000});await p.waitForTimeout(150);
console.log('1 opened before cards',await p.evaluate(()=>[!!S.lecture,(S.lecture.flashcards||[]).length,!!S.cardsJob]),(await p.innerText('#buildBox')).split('\n').pop());
const m=bodies[0];console.log('  main prompt no cards',!m.includes('"flashcards"'),!m.includes('8 to 12 flashcards'),m.includes('Never write source ids'));
await p.click('[data-act=cards-open]');await p.waitForTimeout(100);res();hold=null;await p.waitForSelector('#cardDlg[open]');console.log('2 picker waited',await p.$$eval('#cardDlg .ex-topic',x=>x.length));await p.evaluate(()=>$('cardDlg').close());
console.log('3 text',await p.evaluate(()=>[S.lecture.overview,S.lecture.sections[0].teaching,S.lecture.gaps,S.lecture.reviewCards[0].front]));
console.log('  shown',(await p.innerText('#lectureView')).match(/\bS\d\b/g),await p.$$eval('#teach-0 sup',x=>x.map(e=>e.textContent)),await p.$$eval('.lec-block .chip',x=>x.map(e=>e.textContent).slice(0,3)));
console.log('4 refs',await p.$$eval('#references li',x=>x.map(e=>e.innerText)),await p.$$eval('#references a',x=>x.map(e=>e.href)));
await p.click('sup.ref button');await p.waitForTimeout(200);console.log('  drawer',await p.evaluate(()=>[$('srcDlg').open,$('srcTitle').textContent,$('srcBody').textContent.slice(0,90),document.querySelectorAll('#srcBody mark').length]));await p.click('[data-act=src-ref]');await p.waitForTimeout(250);console.log('  jump',await p.$$eval('#references li.on',x=>x.length));await p.screenshot({path:'rf1.png'});
await p.click('[data-act=lecture-vault]');await p.waitForTimeout(100);console.log('5 note\n'+await p.evaluate(()=>vault()[0].content));
// old lecture
await p.evaluate(()=>{const l={id:'o',topic:'Old',title:'Old',overview:'See [S1].',sections:[{heading:'H',teaching:'Old text (S1).',sources:['S1']}],coreIdeas:[],source:'x',sourceList:[{id:'S1',label:'WIKIPEDIA: Old thing',score:50,reasons:['r']}]};S.lecture=l;S.lecKey=null;renderLecture()});console.log('6 old',await p.evaluate(()=>[S.lecture.overview,S.lecture.sections[0].teaching]));
console.log('7 clean',await p.evaluate(()=>[cleanIds('The S1 heart sound and S2 nerve root stay. Fine (S1).',['S1','S2']),cleanIds('As S2 notes, it rose.',['S2']),cleanIds('Sources S1 and S2 agree.',['S1','S2']),cleanIds('Seen in S7 too.',['S1']),cleanIds('According to S2, it was slow. It rose, as S2 notes, then fell.',['S2'])]));
await p.evaluate(()=>{S.ai.splitCards=false;persistAI();openSettings('ai')});await p.waitForTimeout(100);console.log('8 setting',await p.evaluate(()=>[$('splitCards').checked,$('splitCards').closest('label').textContent.slice(0,60)]));
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,400));process.exit(1)});
