// Version 2.2: fixes from real use on a phone. Replies are recorded by default. A lecture build can always be cancelled, a dropped
// connection gets one retry, a full lecture is never rewritten behind your back (a one-tap fix is offered instead, and a failed
// rewrite keeps the first lecture), and the lecture shows before the disagreement check ends. A series is tracked per topic:
// a planned syllabus survives a reload, the Library and Today list it, and a started series shows every lecture and the next one.
// Your own figures and data reach the lecture as sources, are placed in a section, and a table is drawn as a chart on the device.
// The study switcher has Lecture and Workout, and a lecture ends with a way to go deeper.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const NOTES='Kidneys filter blood in the nephron. The loop of Henle concentrates urine. Aldosterone raises sodium reabsorption in the collecting duct. Filtration rate falls as pressure falls.';
const sec=(h,t,extra={})=>({heading:h,teaching:t,sources:['S1'],confidence:'high',check:{question:'q',answer:'a'},...extra});
const lec=(title,secs)=>({topic_mode:'mechanistic',title,overview:'o',breadth:[],sections:secs,coreIdeas:[{id:'K1',idea:'Kidneys filter blood.',terms:['nephron']}],keyTerms:[],conflicts:[],debates:[],gaps:[],mustRemember:[],prerequisites:[],unlocks:[],claimUpdates:[]});
const GOOD=t=>lec(t,[sec('Filtration','Kidneys filter blood in the nephron.'),sec('Concentration','The loop of Henle concentrates urine.'),sec('Hormones','Aldosterone raises sodium reabsorption in the collecting duct.')]);
const ABBR=t=>lec(t,[sec('Filtration','Kidneys filter blood in the nephron. GFR and RBF matter.'),sec('Concentration','The loop of Henle concentrates urine.'),sec('Hormones','Aldosterone raises sodium reabsorption in the collecting duct.')]);
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const prompts=[];let mode='good',drops=0,hold=null;
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;prompts.push(t);let o={};
  if(/lecturer preparing/.test(t)){const m=/one short lecture on "([^"]+)"/.exec(t)[1];
   if(drops>0){drops--;return r.abort('failed')}
   if(hold){await hold;}
   if(mode==='failfix'&&/previous attempt failed these checks/.test(t))return r.abort('failed');
   o=mode==='abbr'?ABBR(m):GOOD(m);
   if(mode==='own'){const f=/(S\d+) is their figure/.exec(t)?.[1],d=/(S\d+) is their data table/.exec(t)?.[1];o.sections[0].show=f||'';o.sections[2].show=d||'';o.sections[2].chart={x:'Pressure',y:['GFR'],kind:'line'}}}
  else if(/strict fact-checker/.test(t))o={total:1,problems:[]};else if(/(?:^|=== TASK ===\n)Write study cards/.test(t))o={reviewCards:[],flashcards:[]};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const setup=(topic)=>p.evaluate(({NOTES,topic})=>{showTab('workbench');S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.depth=1;S.ai.warmup=false;S.ai.verify=false;S.ai.gate=false;persistAI();renderAIQuick();setDiscipline('lifesci');$('topic').value=topic;
 S.cards=[{id:'n1',mine:true,checked:true,badge:'YOUR NOTES',title:'Kidney notes',text:NOTES}];S.visuals=[];renderCards();window.awake=[];const k=window.keepAwake;window.keepAwake=on=>{window.awake.push(on);return k(on)}},{NOTES,topic});
const lecCalls=()=>prompts.filter(t=>/lecturer preparing/.test(t)).length;

// 1. Replies are recorded by default, for testing.
ok('recording AI replies is on by default',await p.evaluate(()=>S.ai.logAI===true));

// 2. The study switcher has Lecture and Workout. Going deeper is a line at the end of a lecture.
const sw=await p.evaluate(()=>[...document.querySelectorAll('[data-act="view"]')].filter(e=>e.closest('.seg,.switch,.tabs,nav')||true).map(e=>e.dataset.v+':'+e.textContent.trim()));
ok('no Exam tab while you build or read a lecture',!sw.some(x=>/^exam:Exam$/.test(x)),JSON.stringify(sw));

// 3. A dropped connection gets one more try, and the screen is kept awake only while building.
await setup('Kidney filtration');drops=1;let n0=lecCalls();
await p.evaluate(()=>buildLecture('Kidney filtration',$('lecBtn')));
await p.waitForFunction(()=>S.lecture?.topic==='Kidney filtration'&&S.build?.end,null,{timeout:10000});
const R=await p.evaluate(()=>({aw:window.awake,deep:$('lectureView').querySelector('.deep-line [data-act=deep-go]')?.dataset.from}));
ok('a dropped connection is retried once and the lecture arrives',lecCalls()-n0===2,String(lecCalls()-n0));
ok('the screen stays awake while building, then is released',R.aw[0]===true&&R.aw[R.aw.length-1]===false,JSON.stringify(R.aw));
ok('the lecture ends with a way to go deeper on it',/^O\|.*kidney filtration/.test(R.deep),R.deep);

// 4. Cancel works during the lecture call, and the panel always finishes.
await setup('Kidney concentration');let release;hold=new Promise(r=>release=r);
const job=p.evaluate(()=>buildLecture('Kidney concentration',$('lecBtn')).then(()=>'done',e=>'threw:'+e.name));
await p.waitForFunction(()=>S.build&&!S.build.end&&document.querySelector('[data-act="build-cancel"]'),null,{timeout:5000});
await p.click('[data-act="build-cancel"]');const outcome=await job;release();hold=null;
const C=await p.evaluate(()=>({end:!!S.build?.end,head:$('buildBox').textContent,topic:S.lecture?.topic,aw:window.awake.slice(-1)[0]}));
ok('Cancel stops a lecture that is still being written; the panel finishes and the old lecture stays',/threw/.test(outcome)&&C.end&&/Cancelled/.test(C.head)&&C.topic==='Kidney filtration'&&C.aw===false,JSON.stringify([outcome,C]));

// 5. A full lecture with problems is shown at once with a one-tap fix; a failed fix keeps the lecture.
await setup('Renal blood flow');mode='abbr';n0=lecCalls();
await p.evaluate(()=>buildLecture('Renal blood flow',$('lecBtn')));
await p.waitForFunction(()=>S.lecture?.topic==='Renal blood flow'&&S.build?.end,null,{timeout:10000});
const F=await p.evaluate(()=>({n:S.lecture.fixable?.length,id:S.lecture.id,note:document.querySelector('.fixnote')?.textContent||''}));
ok('no automatic rewrite: one call, and the lecture offers a rewrite you can choose',lecCalls()-n0===1&&F.n>0&&/Rewrite to fix/.test(F.note),JSON.stringify([lecCalls()-n0,F]));
mode='failfix';await p.click('[data-act="lec-fix"]');
await p.waitForFunction(()=>S.build?.end,null,{timeout:10000});await p.waitForTimeout(200);
const G=await p.evaluate(()=>({id:S.lecture?.id,topic:S.lecture?.topic,fail:!!S.build?.fail,shown:/Filtration/.test($('lectureView').textContent)}));
ok('a rewrite that fails keeps the first lecture, and the panel says so instead of hanging',G.id===F.id&&G.fail&&G.shown,JSON.stringify(G));
mode='abbr';await p.click('[data-act="lec-fix-ok"]');
ok('"Fine as it is" clears the note',await p.evaluate(()=>!document.querySelector('.fixnote')&&!S.lecture.fixable.length));
mode='good';

// 6. The lecture is shown before the disagreement check finishes, and Hide replaces Cancel then.
await setup('Kidney hormones');let free;const gate=new Promise(r=>free=r);
await p.exposeFunction('gateInvestigate',()=>gate);
await p.evaluate(()=>{const inv=window.investigate;window.investigate=async(...a)=>{await window.gateInvestigate();return inv(...a)}});
const job2=p.evaluate(()=>buildLecture('Kidney hormones',$('lecBtn')));
await p.waitForFunction(()=>S.lecture?.topic==='Kidney hormones'&&S.build?.stage==='check',null,{timeout:10000});
const V=await p.evaluate(()=>({text:/Aldosterone raises sodium/.test($('lectureView').textContent),hide:!!document.querySelector('#buildBox [data-act="build-hide"]'),cancel:!!document.querySelector('#buildBox [data-act="build-cancel"]')}));
free();await job2;
ok('you can read the lecture while sources are compared, with Hide instead of Cancel',V.text&&V.hide&&!V.cancel,JSON.stringify(V));

// 7. A planned series is remembered per topic, through a reload; the Library and Today list it.
await p.evaluate(()=>{const o={key:norm('Renal physiology'),topic:'Renal physiology',discipline:'lifesci',scope:'series',at:Date.now(),lectures:['Filtration','Tubular transport','Concentrating urine','Acid-base'].map(t=>({title:t,covers:t}))};keepOffer(o);return flushStore()});
await p.reload();await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{showTab('workbench');setDiscipline('lifesci');$('topic').value='Renal physiology';renderSeries();renderPacks()});
const P=await p.evaluate(()=>({panel:!$('seriesPanel').hidden,box:$('seriesBox').textContent,lib:!$('seriesLib').hidden&&/Planned as 4 lectures/.test($('seriesList').textContent),today:seriesPlan().map(x=>x.t)}));
ok('a planned series is still there after a reload, for that topic',P.panel&&/4-lecture series/.test(P.box),P.box.slice(0,120));
ok('the Library lists a planned series that has not started',P.lib);
ok('Today reminds you of the planned series',P.today.some(t=>/You planned a 4-lecture series on Renal physiology/.test(t)),JSON.stringify(P.today));
await p.evaluate(()=>{$('topic').value='Something else';S.seriesOffer=null;renderSeries();showTab('vault')});
await p.click('[data-act="series-resume"]');
ok('"Look at the plan" opens the syllabus again',await p.evaluate(()=>$('topic').value==='Renal physiology'&&!$('seriesPanel').hidden&&S.seriesOffer?.lectures.length===4));

// 8. A started series: every lecture, its status, and Continue. Typing any lecture's title shows the tracker.
await p.evaluate(()=>{const s={id:'s1',topic:'Renal physiology',discipline:'lifesci',lectures:[{title:'Filtration',status:'done'},{title:'Tubular transport',status:'built'},{title:'Concentrating urine'},{title:'Acid-base'}],ledger:{notation:[],terms:[],examples:[]},at:Date.now(),edited:Date.now(),rev:1};saveSeries([s]);dropOffer({key:norm('Renal physiology'),discipline:'lifesci'});S.seriesOffer=null;S.lecture=null;showTab('workbench');$('topic').value='Tubular transport';renderSeries();renderPacks()});
const T=await p.evaluate(()=>({box:$('seriesBox').textContent,cont:document.querySelector('#seriesBox [data-act="series-open"]')?.dataset.k,here:!!document.querySelector('#seriesBox .series-row.here'),lib:$('seriesList').textContent,today:seriesPlan()[0]}));
ok('a series topic shows the whole series with each lecture\'s status',/2 of 4 lectures ready/.test(T.box)&&/✓/.test(T.box)&&/●/.test(T.box)&&T.here,T.box.slice(0,200));
ok('Continue goes to the first lecture not yet built',T.cont==='2',String(T.cont));
ok('the Library and Today both show the series and the next lecture',/Renal physiology/.test(T.lib)&&/lecture 3 of 4/.test(T.today?.t||'')&&T.today?.d==='Concentrating urine',JSON.stringify(T.today));
await p.evaluate(()=>showTab('vault'));await p.click('#seriesList [data-act="series-delete"]');await p.click('#askYes');await p.waitForTimeout(150);
ok('a series can be deleted from the Library',await p.evaluate(()=>!seriesAll().length&&$('seriesLib').hidden));

// 9. Your own figure and data: sources of their own, placed in a section, and a table drawn as a chart on the device.
const tb=await p.evaluate(()=>parseTable('Pressure,GFR,"Note, quoted"\n60,40,"low"\n80,90,"a ""mid"" one"\n100,120,high\n120,125,high'));
ok('a CSV with quoted fields is read into columns and rows',tb.cols.join('|')==='Pressure|GFR|Note, quoted'&&tb.rows[1][2]==='a "mid" one'&&tb.rows.length===4,JSON.stringify(tb));
await setup('Kidney autoregulation');mode='own';
await p.evaluate(tb=>{const px='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
 S.visuals=[{type:'image',url:px,title:'nephron.png',caption:'Nephron with the loop of Henle labelled',pins:[],mine:true,sel:true}];
 S.cards.push({id:'d1',mine:true,checked:true,badge:'YOUR DATA',title:'Autoregulation',text:tableSummary(tb,'Autoregulation'),table:tb});renderCards();renderGallery()},tb);
n0=prompts.length;await p.evaluate(()=>buildLecture('Kidney autoregulation',$('lecBtn')));
await p.waitForFunction(()=>S.lecture?.topic==='Kidney autoregulation'&&S.build?.end,null,{timeout:10000});
const lp=prompts.slice(n0).find(t=>/lecturer preparing/.test(t));
const O=await p.evaluate(()=>{S.lecKey=null;renderLecture();const v=$('lectureView');return{fig:!!v.querySelector('figure.own img'),cap:v.querySelector('figure.own figcaption')?.textContent||'',chart:!!v.querySelector('figure.own.data svg.chart path.ln'),own:Object.keys(S.lecture.own||{}).length}});
ok('the lecture call is told which sources are your figure and your table, with the table\'s numbers',/is their figure/.test(lp)&&/is their data table/.test(lp)&&/GFR: numbers from 40 to 125/.test(lp)&&/Nephron with the loop of Henle/.test(lp));
ok('your figure is shown in the section that uses it, with your caption',O.fig&&/Your figure/.test(O.cap)&&/loop of Henle/.test(O.cap),JSON.stringify(O));
ok('your table is drawn as a chart from your own numbers',O.chart&&O.own===2,JSON.stringify(O));
await p.evaluate(()=>{const l=S.lecture;l.sections.forEach(x=>{delete x.show;delete x.chart});placeOwn(l,packetItems())});
const U=await p.evaluate(()=>S.lecture.sections.map(x=>x.show||''));
ok('anything the lecture left out is placed beside the section it matches best, so nothing you add is ignored',U.filter(Boolean).length===2,JSON.stringify(U));

console.log('errs',errs);await b.close()})();
