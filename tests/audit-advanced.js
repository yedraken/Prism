const APP=require('./_app');
const {chromium,devices}=require('playwright');let bodies=[];
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7']});
await c.route('**/*',async r=>{const u=decodeURIComponent(r.request().url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('openalex')&&u.includes('filter=doi'))return r.fulfill({json:{results:[{doi:'https://doi.org/10.1/x',title:'Bad paper',is_retracted:true}]},headers:H});
 if(u.includes('openalex')&&u.includes('type:review'))return r.fulfill({json:{results:[{title:'Big new review',doi:'https://doi.org/10.2/y'}]},headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;bodies.push(t);let j={};
  if(t.includes('rigorous university examiner'))j={parts:[{number:'1',mark:14,quote:'',rubric:{thesis:3,evidence:3,validity:3,objection:3,resolution:3},thesisQuote:'Stoic assent survives the slipping hand case',objectionQuote:'A critic will say the slip was not chosen',invented:false}],overall:'o',misconceptions:[]};
  if(t.includes('Play a student'))j={questions:[{q:'Q1',correct:'C1',studentAnswer:'S1',right:true,why:''},{q:'Q2',correct:'C2',studentAnswer:'S2',right:false,why:'You never said what assent is.'}],verdict:'Good start.'};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI()});
// lineage
console.log('1 lineage',await p.evaluate(()=>[lineageFamilies([{badge:'WIKIPEDIA',text:'Vitamin D prevents falls in elderly adults (Smith, 1998) and more.'},{badge:'EUROPE PMC',text:'As Smith et al. (1998) showed, Vitamin D prevents falls in elderly adults.'},{badge:'OPENALEX',text:'Vitamin D prevents falls in elderly adults per our own trial.'}],'Vitamin D prevents falls in elderly adults'),[...citeKeys('see Jones and Brown (2004) and doi 10.1000/abc123.')]]));
// rubric marking
await p.evaluate(()=>{S.exam={id:'x',title:'Stoa',instructions:'',minutes:15,topics:['Stoicism'],disciplines:['philosophy'],conf:60,questions:[{number:'1',marks:15,marking:'reasoned',text:'Is assent compatible?',_markScheme:{}}],answers:['Stoic assent survives the slipping hand case because the will is untouched. A critic will say the slip was not chosen, but the reply is that assent concerns judgement, not motion. Therefore I conclude it holds, though uncertainty remains.'],confs:[95]};saveExam();showTab('exam')});
await p.waitForTimeout(200);await p.click('#exSubmit');await p.waitForSelector('#examView .score',{timeout:8000});
console.log('2 rubric',await p.evaluate(()=>[S.exam.result.parts[0].mark,JSON.stringify(S.exam.result.parts[0].rubric)]),(await p.innerText('#examView')).match(/Thesis \d\/3/)?.[0]);
console.log('  meta logged',await p.evaluate(()=>load('prism_metacog',[]).length));
// superseded
console.log('3 superseded',await p.evaluate(()=>{save('prism_spaced_queue',[{id:'o1',kind:'fact',topic:'Old bones',scenario:'Does vitamin D supplementation prevent fractures in healthy adults?',expertKey:'Yes, vitamin D supplementation prevents fractures',dueAt:1}]);markSuperseded({topic:'Vitamin D',conflicts:[{verdict:'Better supported',positions:[{claim:'Vitamin D supplementation does not reduce fractures in healthy adults, per meta-analyses'},{claim:'Vitamin D supplementation prevents fractures in healthy adults'}]}]});return queue()[0].superseded?.topic}));
// watch
await p.evaluate(async()=>{await idb('readwrite',st=>st.put({key:'lifesci|vitd',topic:'Vitamin D',discipline:'lifesci',savedAt:1,lecture:{topic:'Vitamin D',discipline:'lifesci',at:Date.now()-90*DAY,sourceList:[{id:'S1',url:'https://doi.org/10.1/x'}]}}));save('prism_watch_at',0);await literatureWatch();showTab('today')});
await p.waitForTimeout(150);console.log('4 watch',await p.evaluate(()=>load('prism_updates',[]).map(x=>x.kind+':'+x.title)),(await p.innerText('#todayView')).includes('was retracted'));
await p.evaluate(async()=>{await literatureWatch()});console.log('  monthly only',await p.evaluate(()=>load('prism_updates',[]).length));
// novice
await p.evaluate(()=>{S.lecture={id:'L',topic:'Stoicism',title:'Stoicism',overview:'o',discipline:'philosophy',sections:[{heading:'H',teaching:'Assent is judgement.',sources:[],pitfall:{mistake:'Stoics feel no emotion.',why:'w',correct:'c'}}],coreIdeas:[{idea:'Assent'}]};S.lecKey=null;renderLecture();actions['novice-open']()});
await p.fill('#noviceIn','Stoics think we control our judgements, called assent, and emotions follow from judgements. They do not reject feeling, they reject false judgements about value. So training judgement changes emotion over time.');
await p.click('[data-act=novice-go]');await p.waitForFunction(()=>$('noviceOut').textContent.length>5);console.log('5 novice',(await p.innerText('#noviceOut')).replace(/\n/g,' | ').slice(0,160));await p.evaluate(()=>$('noviceDlg').close());
// graph warm
await p.evaluate(()=>{save('prism_kg',{nodes:[{data:{id:'a',label:'Stoicism'}},{data:{id:'b',label:'Assent'}},{data:{id:'c',label:'Emotion'}},{data:{id:'d',label:'Virtue'}}],edges:[{data:{id:'e1',source:'a',target:'b',label:'relies on'}},{data:{id:'e2',source:'a',target:'c',label:'reframes'}},{data:{id:'e3',source:'a',target:'d',label:'aims at'}}]});S.exam={id:'y',title:'P',minutes:15,topics:['Stoicism'],disciplines:['philosophy'],questions:[{number:'1',marks:15,text:'q',marking:'reasoned',_markScheme:{}}],answers:[]};saveExam();showTab('exam')});
await p.waitForTimeout(150);await p.click('[data-act=graph-warm]');await p.waitForTimeout(100);console.log('6 warm items',await p.$$eval('#warmBody .item',x=>x.length));
const right=await p.evaluate(()=>S.warm[0].opts.indexOf(S.warm[0].right));await p.click(`[data-act=warm-pick][data-i="0"][data-j="${right}"]`);console.log('  pick',await p.innerText('#warm-0'));await p.evaluate(()=>$('warmDlg').close());
// viva without mic
await p.evaluate(()=>{window.spoken=[];window.speak=undefined;});
console.log('7 viva fn',await p.evaluate(()=>{const said=[];const orig=speak;return typeof lectureViva==='function'&&typeof voiceCard==='function'}));
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,400));process.exit(1)});
