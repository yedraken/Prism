const APP=require('./_app');
const {chromium,devices}=require('playwright');let calls=[],bodies=[];
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});
await c.route('**/*',async r=>{const u=decodeURIComponent(r.request().url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('wikipedia')){calls.push('wiki');return r.fulfill({json:{query:{pages:{1:{title:'Rome taxation',extract:'Rome taxation under the late empire rose sharply and Rome taxed farmers heavily across provinces. '.repeat(3)}}}},headers:H})}
 if(u.includes('openalex')||u.includes('crossref')){calls.push('scholar');return r.fulfill({json:{results:[],message:{items:[]}},headers:H})}
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;bodies.push(t);let j;
  if(t.includes('sources miss important')){calls.push('fill');j={sections:[{gap:'Taxation',heading:'Taxes',teaching:'Rome taxed farmers heavily in the late empire, in 305.',sources:['S2','S99'],confidence:'high',flashcards:[{front:'What did late Rome tax heavily?',back:'Farmers'}]},{gap:'Plague',heading:'Plague',teaching:'A plague in 541 hit the East.',sources:[],confidence:'high',flashcards:[{front:'Which disease hit the Roman East in 541?',back:'Plague'}]}],stillOpen:['Climate: too uncertain']}}
  else if(t.includes('strict fact-checker')){calls.push('claims');j={total:1,problems:[]}}
  else if(t.includes('Rewrite this')){calls.push('level');j={overview:'o2',sections:[{heading:'A',teaching:'a',sources:['S1']},{heading:'B',teaching:'b',sources:['S2']},{heading:'C',teaching:'c',sources:[]}]}}
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();S.lecture={id:'L',topic:'Rome',title:'Rome',overview:'o',discipline:'history',level:'intermediate',sections:[{heading:'Fall',teaching:'Rome fell in 476.',sources:['S1']}],gaps:['Taxation','Plague','Climate'],coreIdeas:[],flashcards:[],source:'[S1 · x]\nRome fell in 476.',sourceList:[{id:'S1',label:'x'}]};S.lecKey=null;renderLecture();showTab('workbench');setPane('workout');setView('lecture')});await p.waitForTimeout(100);
console.log('1 gaps',await p.$$eval('#gapBlock label.check',x=>x.map(e=>e.textContent)));
await p.fill('#gapExtra','');await p.click('[data-act=gap-fill]');await p.waitForFunction(()=>S.lecture.sections.length>1,{timeout:8000});await p.waitForTimeout(400);
console.log('2 calls',calls,'secs',await p.evaluate(()=>S.lecture.sections.map(x=>[x.heading,x.sources,!!x.fromAI,x.confidence,x.unfound])));
console.log('  gaps now',await p.evaluate(()=>S.lecture.gaps),'source',await p.evaluate(()=>[S.lecture.sourceList.map(x=>x.id),S.lecture.source.includes('S2 ·')]));
console.log('  chips',await p.$$eval('#lectureView .lec-block .chip',x=>x.map(e=>e.textContent).slice(0,4)));await p.screenshot({path:'gapv.png',fullPage:true});
console.log('  check excludes AI',!bodies.find(t=>t.includes('strict fact-checker'))?.includes('A plague in 541'));
console.log('3 cards',await p.evaluate(async()=>{const a=await traceCards(S.lecture,lectureCards(S.lecture).fact);return a.cards.map(c=>[c.scenario.slice(0,20),!!c.fromAI,!!c.unverified,!!c.flagged])}),'text in exam',await p.evaluate(()=>lectureText(S.lecture).includes('plague')));
await p.evaluate(()=>switchLevel('beginner'));await p.waitForTimeout(200);console.log('4 level',await p.evaluate(()=>S.lecture.sections.map(x=>[x.heading,!!x.added,!!x.fromAI])));
await p.evaluate(()=>switchLevel('intermediate'));await p.waitForTimeout(150);
await p.click('[data-act=gap-undo]:nth-of-type(n)');await p.waitForTimeout(150);console.log('5 undo',await p.evaluate(()=>[S.lecture.sections.map(x=>x.heading),S.lecture.flashcards.length]));
await p.evaluate(()=>typeof flushStore==='function'&&flushStore()).catch(()=>{});await p.reload();await p.waitForFunction(()=>window.prismReady===true);await p.waitForTimeout(200);console.log('6 kept',await p.evaluate(()=>S.lecture.sections.map(x=>[x.heading,!!x.fromAI])));
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,400));process.exit(1)});
