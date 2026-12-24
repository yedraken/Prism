// Version 2.0: lecture series. The related-titles call also judges scope for free. A series topic is held before a crammed
// lecture: an editable syllabus, a free placement check, the series' own sources, a shared ledger of notation and terms,
// earlier lectures as prerequisites, the next lecture on Today, and one problem across the series.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const L=['Propositions and formal translation','Connectives and truth tables','Logical equivalence','Entailment and countermodels','Natural deduction'];
const chk=(q,a)=>({q,options:[a,'Something else','Neither'],answer:0});
const related={inside:[],around:[],prereqs:[{title:'Validity and soundness',discipline:'philosophy',breaks:'entailment',depth:'bridge',after:[],gate:chk('Can a valid argument have a false conclusion?','Yes')}],scope:'series',
 series:[...L.map((t,i)=>({title:t,covers:'part '+(i+1),check:chk('Q'+(i+1),'A'+(i+1))})),{title:'Propositional logic',covers:'the whole topic again'}]};
const NOTES='Propositional logic studies propositions joined by connectives. A truth table lists every assignment. Two formulas are equivalent when their truth tables match. An argument is valid when no row makes the premises true and the conclusion false. Natural deduction derives conclusions by rules such as modus ponens.';
const lecture=(title,ledger)=>({topic_mode:'formal_procedural',title,overview:'o',breadth:[],sections:[1,2,3].map(n=>({heading:`${title} part ${n}`,teaching:`Propositional logic studies propositions joined by connectives, part ${n} of ${title}.`,sources:['S1'],confidence:'high',worked:{input:'P',steps:'s',output:'o'},move:'m'})),coreIdeas:[{id:'K1',idea:'Connectives join propositions.',terms:['connective']}],keyTerms:[],conflicts:[],debates:[],gaps:[],mustRemember:[],prerequisites:[],unlocks:[],claimUpdates:[],ledger});
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const prompts=[];
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;prompts.push(t);let o={};
  if(/file its material under other titles/.test(t))o=/"Propositional logic"/.test(t)&&!/lecture \d of/.test(t)?related:/"Modal logic"/.test(t)?{inside:[],around:[],scope:'field'}:{inside:[],around:[]};
  else if(/lecturer preparing/.test(t)){const m=/one short lecture on "([^"]+)"/.exec(t)[1];o=lecture(m,m===L[1]?{notation:['→: if-then','¬: not'],terms:['truth table'],examples:['If it rains, the street is wet']}:{notation:['∧: and'],terms:['equivalence'],examples:[]})}
  else if(/strict fact-checker/.test(t))o={total:1,problems:[]};else if(/(?:^|=== TASK ===\n)Write study cards/.test(t))o={reviewCards:[],flashcards:[]};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(NOTES=>{showTab('workbench');S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.depth=1;S.ai.warmup=false;persistAI();renderAIQuick();setDiscipline('philosophy');$('topic').value='Propositional logic';
 S.cards=[{id:'n1',mine:true,checked:true,badge:'YOUR NOTES',title:'My logic notes',text:NOTES}];renderCards()},NOTES);

// 1. The search's related-titles call judges scope for free, and a series topic gets a syllabus card.
await p.evaluate(()=>fetchSources());await p.waitForSelector('#seriesPanel:not([hidden])',{timeout:8000});
const rp=prompts.find(t=>/file its material/.test(t));
ok('scope is judged inside the related-titles call, with no extra call',/"scope": "atomic" if one lecture/.test(rp)&&prompts.filter(t=>/series/.test(t)).length===1,String(prompts.length));
const O=await p.evaluate(()=>({n:S.seriesOffer.lectures.length,titles:[...document.querySelectorAll('[data-series-title]')].map(e=>e.value),pre:!$('preMapPanel').hidden}));
ok('the syllabus lists the lectures in order, drops the topic itself, and the prerequisite map shows what comes first',O.n===5&&O.titles[0]===L[0]&&!O.titles.includes('Propositional logic')&&O.pre,JSON.stringify(O));

// 2. Building one lecture now waits for your choice, with no lecture call.
const before=prompts.length;await p.click('#lecBtn');await p.waitForTimeout(300);
ok('a series topic is never crammed into one lecture without asking',!prompts.slice(before).some(t=>/lecturer preparing/.test(t))&&!await p.evaluate(()=>!!S.lecture));

// 3. Edit: move, remove, add, rename.
await p.click('[data-act=series-move][data-i="3"][data-d="-1"]');await p.click('[data-act=series-drop][data-i="4"]');
await p.fill('#seriesAdd','Truth trees');await p.click('#seriesAddForm button');
await p.fill('[data-series-title="0"]','Propositions and translation');await p.dispatchEvent('[data-series-title="0"]','change');
const E=await p.evaluate(()=>S.seriesOffer.lectures.map(x=>x.title));
ok('you can reorder, remove, add and rename lectures before starting',JSON.stringify(E)===JSON.stringify(['Propositions and translation',L[1],L[3],L[2],'Truth trees']),JSON.stringify(E));

// 4. Placement: a right answer skips a lecture; the first miss stops it, since everything after builds on it.
await p.click('[data-act=series-place-go]');
const ans=async i=>p.click(`[data-act=series-place][data-i="${i}"][data-j="${await p.evaluate(i=>S.seriesOffer.lectures[i].check.answer,i)}"]`);
await ans(0);await p.click(`[data-act=series-place][data-i="1"][data-j="${await p.evaluate(()=>(S.seriesOffer.lectures[1].check.answer+1)%3)}"]`);
const P=await p.evaluate(()=>({st:S.seriesOffer.lectures.map(x=>x.status),placing:S.seriesOffer.placing,btn:document.querySelector('[data-act=series-start]').textContent}));
ok('placement skips what you know and starts where you missed',JSON.stringify(P.st)==='["placed","missed","","",""]'&&!P.placing&&/Start lecture 2: Connectives/.test(P.btn),JSON.stringify(P));

// 5. Start: lecture 2, built with its place in the series, the series' own sources, and no scope question this time.
const b2=prompts.length;await p.click('[data-act=series-start]');await p.waitForFunction(()=>S.lecture?.series,null,{timeout:15000});
const lp2=prompts.slice(b2).find(t=>/lecturer preparing/.test(t))||'',rp2=prompts.slice(b2).find(t=>/file its material/.test(t))||'';
ok('lecture 2 knows its place: what came before, what comes later, its own part',/This is lecture 2 of 5 in a series on "Propositional logic"/.test(lp2)&&/1\. Propositions and translation/.test(lp2)&&/Later lectures, so leave their material for then/.test(lp2)&&/"ledger":\{"notation"/.test(lp2),lp2.slice(lp2.indexOf('This is lecture'),lp2.indexOf('This is lecture')+300));
ok('a lecture inside a series uses the series\' sources and isn\'t asked about scope again',/A truth table lists every assignment/.test(lp2)&&rp2&&!/"scope"/.test(rp2));
const S2=await p.evaluate(()=>{const s=seriesAll()[0];return {led:s.ledger,st:s.lectures.map(x=>x.status),bar:$('lectureView').textContent.match(/Lecture 2 of 5 in your series on Propositional logic/)?.[0],next:document.querySelector('.series-next [data-act=series-open]')?.textContent}});
ok('the ledger records the notation, terms and running example lecture 2 added',JSON.stringify(S2.led.notation)==='["→: if-then","¬: not"]'&&S2.led.terms[0]==='truth table'&&/rains/.test(S2.led.examples[0]),JSON.stringify(S2.led));
ok('the lecture shows where you are in the series and what comes next',JSON.stringify(S2.st)==='["placed","built","","",""]'&&!!S2.bar&&/Lecture 3: Entailment and countermodels/.test(S2.next),JSON.stringify(S2));

// 6. Lecture 3 builds on lecture 2: same notation, terms not defined again, the running example reused.
const b3=prompts.length;await p.click('.series-next [data-act=series-open]');await p.waitForFunction(()=>S.lecture?.series?.k===2,null,{timeout:15000});
const lp3=prompts.slice(b3).find(t=>/lecturer preparing/.test(t))||'';
ok('lecture 3 gets the ledger: notation kept, terms not re-defined, example reused',/Keep this notation exactly/.test(lp3)&&/Notation: →: if-then; ¬: not/.test(lp3)&&/Terms already defined: truth table/.test(lp3)&&/If it rains, the street is wet/.test(lp3));
const ST=await p.evaluate(()=>load('prism_studied',[]).find(x=>x.topic==='Entailment and countermodels')?.prereqs);
ok('earlier lectures in the series are prerequisites, so passing this one credits them',ST?.includes('Propositions and translation')&&ST?.includes('Connectives and truth tables'),JSON.stringify(ST));

// 7. Passing marks it done; Today offers the next lecture; the last one offers a problem that needs them all.
await p.evaluate(()=>{unlockTransfer('Entailment and countermodels','workout')});
const T=await p.evaluate(()=>({st:seriesAll()[0].lectures.map(x=>x.status),today:todayPlan().map(x=>x.t)}));
ok('passing marks the lecture done, and Today offers the next one',T.st[2]==='done'&&T.today.some(t=>/Next in Propositional logic: lecture 4/.test(t)),JSON.stringify(T));
const X=await p.evaluate(()=>{const all=seriesAll();all[0].lectures.forEach(x=>{if(!x.status)x.status='built'});save('prism_series',all);S.lecKey=null;renderLecture();return {btn:document.querySelector('.series-next [data-act=deep-go]')?.dataset.from,today:todayPlan().find(x=>x.a==='deep-go')}});
ok('finishing every lecture offers one problem that needs several of them',/^S\|/.test(X.btn)&&X.today?.from===X.btn&&/Put Propositional logic together/.test(X.today.t),JSON.stringify(X));
ok('your series sync with the rest of your study',await p.evaluate(()=>SYNC_KEYS.includes('prism_series')));

// 8. A whole field gets pointed to a route of topics; one overview lecture is always an option.
await p.evaluate(()=>{S.seriesCtx=null;S.lecture=null;$('topic').value='Modal logic';S.cards=[];});await p.evaluate(()=>fetchSources());await p.waitForSelector('[data-act=series-field]',{timeout:8000});
await p.click('[data-act=series-one]');
ok('a whole field is offered as a route, and "one overview lecture" lets you build it anyway',await p.evaluate(()=>S.seriesOffer.dismissed&&!seriesHold('Modal logic')&&$('seriesPanel').hidden));
await p.screenshot({path:'v20-series.png'});
console.log('errs',errs);await b.close()})();
