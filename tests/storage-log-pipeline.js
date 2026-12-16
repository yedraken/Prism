const APP=require('./_app');
const {chromium,devices}=require('playwright');let net=[],mode='good',gist=null,hold=null;
const lec={title:'Rome',overview:'o',breadth:[],sections:[{heading:'A',teaching:'Rome fell in 476 under Odoacer. Rome was a large empire in the west.',sources:['S1'],confidence:'high'},{heading:'B',teaching:'Taxes strained Rome for years. The army was paid in 235 coins.',sources:['S1'],confidence:'high'},{heading:'C',teaching:'Odoacer ruled Italy.',sources:['S1'],confidence:'high'}],coreIdeas:[{idea:'i'}]};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7']});
await c.route('**/*',async r=>{const u=r.request().url(),m=r.request().method(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(u.startsWith('file:'))return r.continue();if(m==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('api.github.com')){if(u.includes('/gists?'))return r.fulfill({json:gist?[{id:'g',files:{'prism-sync.json':{}}}]:[],headers:H});if(m==='GET')return r.fulfill({json:{files:{'prism-sync.json':{content:gist}}},headers:H});gist=JSON.parse(r.request().postData()).files['prism-sync.json'].content;return r.fulfill({json:{id:'g'},headers:H})}
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;let j=lec,k='lecture';
  if(t.includes('rigorous university examiner marking')){k='mark';j={parts:[{number:'1',mark:mode==='second'?9:12,quote:'',feedback:'f'}],overall:'o',misconceptions:[]}}
  else if(t.includes('strict fact-checker')){k='claims';const hit=/([^"\\.]*\bnot\b[^"\\.]*\.)/.exec(t);j={total:3,problems:hit?[{section:t.includes('was not a large')?1:2,claim:hit[1].trim(),verdict:'unsupported',why:'reversed',fix:''}]:[]}}
  else if(t.includes('Write study cards')){k='cards';j={reviewCards:[],flashcards:[]}}
  else if(t.includes('"stepTitle"')){k='workout';j=mode==='bad'?{challenges:'oops'}:{challenges:[{stepTitle:'s',type:'text',question:'q',hint1:'h',hint2:'h'}]}}
  net.push(k+(q.reasoning_effort?':'+q.reasoning_effort:''));
  if(hold&&q.stream)await hold;
  const body=q.stream?`data: ${JSON.stringify({choices:[{delta:{reasoning_content:'thinking hard'}}]})}\n\ndata: ${JSON.stringify({choices:[{delta:{content:JSON.stringify(j)}}]})}\n\ndata: [DONE]\n\n`:JSON.stringify({choices:[{message:{content:JSON.stringify(j),reasoning_content:'plan'}}]});
  return r.fulfill({body,contentType:q.stream?'text/event-stream':'application/json',headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const setup=()=>p.evaluate(()=>{S.ai.p.deepseek={key:'SECRETKEY',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.logAI=true;S.ai.warmup=false;persistAI()});await setup();
// shape + log
mode='bad';console.log('1 bad shape',await p.evaluate(async()=>{const r=await ai('Make "stepTitle" things',{job:'workout'});return typeof r.challenges}),net);net=[];mode='good';
await p.evaluate(async()=>{await ai('Make "stepTitle" things now',{job:'workout'});await ai('Make "stepTitle" things now',{job:'workout'})});console.log('2 cached second',net);net=[];
await p.waitForTimeout(300);console.log('3 log',await p.evaluate(async()=>(await kv.all('log:')).map(([k,v])=>[v.shape,v.ok,(v.problems||[]).join('|'),v.retry,v.thinking,v.prompt.length>5])));
console.log('  errors',await p.evaluate(()=>load('prism_errors',[]).map(x=>x.where)),'ls cache',await p.evaluate(()=>localStorage.getItem('prism_cache')));
await p.evaluate(()=>typeof flushStore==='function'&&flushStore()).catch(()=>{});await p.reload();await p.waitForFunction(()=>window.prismReady===true);await p.waitForTimeout(300);await p.evaluate(async()=>{await ai('Make "stepTitle" things now',{job:'workout'})});console.log('4 cache survives reload',net.length===0);
await p.evaluate(()=>openSettings('diag'));await p.waitForTimeout(300);console.log('5 diag',await p.$$eval('#logList details',x=>x.length),(await p.innerText('#logList')).split('\n')[0],await p.$$eval('#setDlg [role=tab]',x=>x.length));await p.screenshot({path:'d1.png'});
const d=await p.evaluate(async()=>{const x=await diagnostics();return [JSON.stringify(x).includes('SECRETKEY'),x.settings.providers.deepseek,x.aiLog.length,x.version,x.preset]});console.log('  diagnostics',d);
// presets + tune
await p.evaluate(()=>openSettings('ai'));await p.click('[data-act=preset][data-p=fast]');console.log('6 preset',await p.evaluate(()=>[S.ai.verify,S.ai.think.lecture,S.ai.depth,presetNow(),$('presetLine').textContent.slice(0,30)]));
await p.evaluate(()=>{$('verify').click()});await p.waitForTimeout(50);console.log('  custom',await p.evaluate(()=>[presetNow(),$('presetLine').textContent.slice(0,20)]));await p.click('[data-act=preset][data-p=balanced]');
console.log('7 tune',await p.evaluate(()=>{const now=Date.now();save('prism_studied',[{key:'h|x',topic:'X',discipline:'history',date:now}]);save('prism_calibration',[{at:now,topics:['X'],topic:'X',score:65}]);const a=topicStats()[0].status;S.ai.tune={strongScore:60};const b=topicStats()[0].status;S.ai.tune={};return [a,b]}));
await p.evaluate(()=>$('setDlg').close());
// lecture + cancel
await p.evaluate(()=>{S.cards=[{id:'a',checked:true,badge:'WIKIPEDIA',title:'Rome',text:'Rome fell in 476 under Odoacer. Rome was a large empire in the west. Taxes strained Rome for years. The army was paid in 235 coins. Odoacer ruled Italy. '.repeat(3)}];$('topic').value='Rome';showTab('workbench');setPane('sources');renderCards()});
let rel;hold=new Promise(z=>rel=z);await p.click('#lecBtn');await p.waitForSelector('[data-act=build-cancel]');await p.click('[data-act=build-cancel]');await p.waitForFunction(()=>S.build?.fail);console.log('8 cancel',(await p.innerText('#buildBox')).replace(/\n+/g,' | '),await p.evaluate(()=>!S.lecture));rel();hold=null;await p.click('[data-act=build-hide]');await p.evaluate(()=>setPane('sources'));
await p.click('#lecBtn');await p.waitForFunction(()=>S.build?.end&&S.lecture);await p.waitForTimeout(500);
console.log('9 material',await p.evaluate(async()=>[load('prism_studied')[0].material===undefined,(await kv.get('material:'+load('prism_studied')[0].key))?.text.length>10,(await examPool()).find(t=>t.topic==='Rome').material.length>10]));
// planted
await p.evaluate(()=>openSettings('diag'));await p.click('[data-act=planted-test]');await p.waitForFunction(()=>$('plantedOut').textContent.length>5);console.log('10 planted',(await p.innerText('#plantedOut')).replace(/\n+/g,' | ').slice(0,260),await p.evaluate(()=>S.lecture.sections[0].teaching.includes('476')));await p.evaluate(()=>$('setDlg').close());
// exam paper storage + recheck
await p.evaluate(()=>{S.exam={id:'P1',title:'Rome paper',instructions:'',minutes:15,topics:['Rome'],disciplines:['history'],conf:60,questions:[{number:'1',marks:15,marking:'points',text:'Why did Rome fall?',_markScheme:{mustInclude:['x']}}],answers:['Because taxes strained it and Odoacer took over.']};saveExam();showTab('exam')});await p.waitForTimeout(200);
await p.click('#exSubmit');await p.waitForSelector('#examView .score');await p.waitForTimeout(200);
console.log('11 paper',await p.evaluate(async()=>[Object.keys(load('prism_exams')[0]).includes('questions'),load('prism_exams')[0].percent,!!(await kv.get('paper:P1'))?.questions]));
mode='second';await p.click('[data-act=ex-recheck]');await p.waitForFunction(()=>S.exam.result.second);console.log('12 recheck',(await p.innerText('#examView .scn-box')).slice(0,150),await p.evaluate(async()=>(await kv.get('paper:P1')).result.second.percent));mode='good';
await p.click('[data-act=ex-close]');await p.waitForSelector('[data-act=ex-past]');await p.click('[data-act=ex-past]');await p.waitForSelector('#examView .score');console.log('13 past opens',await p.textContent('#examView .score'));await p.click('[data-act=ex-close]');
// legacy migration
await p.evaluate(async()=>{const ex=load('prism_exams');ex.push({id:'OLD',title:'Old',percent:40,grade:'Third',date:5,topics:['Rome'],questions:[{text:'q',marks:5}],answers:['a'],result:{parts:[{mark:2}],percent:40,grade:'Third'}});save('prism_exams',ex);const st=load('prism_studied');st.push({key:'h|legacy',topic:'Legacy',discipline:'history',material:'legacy text here',date:1});save('prism_studied',st);save('prism_cache',{zz:{text:'{}',at:1}});await flushStore();localStorage.removeItem('prism_schema')});
await p.evaluate(()=>typeof flushStore==='function'&&flushStore()).catch(()=>{});await p.reload();await p.waitForFunction(()=>window.prismReady===true);await p.waitForTimeout(500);console.log('14 migrated',await p.evaluate(async()=>[load('prism_exams').some(x=>x.questions),!!(await kv.get('paper:OLD')),load('prism_studied').some(x=>x.material),(await kv.get('material:h|legacy'))?.text,load('prism_cache',null),!!CACHE.zz,load('prism_schema')]));
// backup + sync + reset
const bk=await p.evaluate(async()=>{await tidyBodies();return (await bodies()).map(b=>b.key).sort()});console.log('15 bodies',bk);
await p.evaluate(()=>{S.ai.p.github={key:'t'};persistAI()});await p.evaluate(()=>syncNow());
const c2=await b.newContext();await c2.route('**/*',async r=>{const u=r.request().url(),m=r.request().method(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};if(u.startsWith('file:'))return r.continue();if(m==='OPTIONS')return r.fulfill({status:204,headers:H});if(u.includes('/gists?'))return r.fulfill({json:[{id:'g',files:{'prism-sync.json':{}}}],headers:H});if(m==='GET')return r.fulfill({json:{files:{'prism-sync.json':{content:gist}}},headers:H});gist=JSON.parse(r.request().postData()).files['prism-sync.json'].content;return r.fulfill({json:{id:'g'},headers:H})});
const q=await c2.newPage();q.on('pageerror',x=>e.push(x.message));await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);await q.evaluate(()=>{S.ai.p.github={key:'t'};persistAI()});await q.evaluate(()=>syncNow());
console.log('16 device2',await q.evaluate(async()=>[load('prism_exams').map(x=>x.id),!!(await kv.get('paper:P1'))?.questions,(await kv.get('material:h|legacy'))?.text]));
await p.evaluate(()=>openSettings('data'));await p.click('[data-act=reset-exams]');await p.click('#askYes');await p.waitForTimeout(400);console.log('17 reset exams',await p.evaluate(async()=>[(await kv.all('paper:')).length,load('prism_exams',[]).length]));
await p.evaluate(()=>openSettings('data'));await p.fill('#resetWord','RESET');await p.click('#resetAll');await p.click('#askYes');await p.waitForTimeout(1200);console.log('18 reset all',await p.evaluate(async()=>[(await kv.all('')).map(x=>x[0]).filter(k=>!/^cache$/.test(k)),storedKeys().sort()]));
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,500));process.exit(1)});
