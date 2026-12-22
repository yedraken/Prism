const APP=require('./_app');
const {chromium,devices}=require('playwright');
const A='Mercury orbits the Sun every 87.97 days and its core fills about 85 percent of the planet radius according to MESSENGER gravity measurements taken in orbit around the planet over several years of careful work by the mission team and colleagues.';
const COPY=A+' Extra line.';
const B='Mercury orbits the Sun quickly and older textbooks state that its core fills about 75 percent of the planet radius based on Mariner flyby estimates from the nineteen seventies.';
const C='An earlier dispute about the magnetic field of Mercury is settled here because direct magnetometer readings show a weak global dipole offset to the north of the planet.';
const mkLec=(c)=>({title:'Mercury',overview:'Small and dense.',breadth:[{angle:'Core',why:'density'},{angle:'Orbit',why:'relativity'}],sections:[{heading:'Core',teaching:'The core is large.',sources:['S1','S3'],check:{question:'Why is the core large?',answer:'Because of early collisions.'}},{heading:'Orbit',teaching:'Fast orbit.',sources:['S2'],check:{question:'What is the period?',answer:'88 days.'}},{heading:'Field',teaching:'Weak dipole.',sources:['S4']}],
 conflicts:[{issue:'Core size',section:1,positions:[{sources:['S1'],claim:'85%',quote:'its core fills about 85 percent of the planet radius'},{sources:['S3'],claim:'75%',quote:'its core fills about 75 percent of the planet radius'}]}],
 reviewCards:[{front:'Core fraction?',back:'About 85%'},{front:'Orbital period?',back:'88 days'}],claimUpdates:c?[{id:c,source:'S4',quote:'direct magnetometer readings show a weak global dipole',finding:'Settles the field question'},{id:c,source:'S4',quote:'made up words that appear nowhere at all here',finding:'fake'}]:[]});
const good={challenges:[{_secretFlawOrMechanism:'SECRETFLAW1',stepTitle:'A',sourceEvidence:'its core fills about 85 percent of the planet radius',scenarioOrFlawedText:'',question:'How do MESSENGER gravity measurements of Mercury support a core filling 85 percent of the planet radius?',hint1:'h',hint2:'h'},{_secretFlawOrMechanism:'SECRETFLAW2',stepTitle:'B',sourceEvidence:'older textbooks state that its core fills about 75 percent',scenarioOrFlawedText:'',question:'Why would Mariner flyby estimates of Mercury have given a core of 75 percent of the planet radius?',hint1:'h',hint2:'h'},{_secretFlawOrMechanism:'SECRETFLAW3',stepTitle:'C',sourceEvidence:'direct magnetometer readings show a weak global dipole',scenarioOrFlawedText:'',question:'How do magnetometer readings of the dipole of Mercury constrain models of its orbit and planet interior?',hint1:'h',hint2:'h'}]};
const ev={numericScore:60,stepCritiques:[{step:'A',verdict:'ok'}],masterySummary:'Core dominates Mercury.',triplets:[{source:'Mercury',relation:'has',target:'Large core'}],misconceptions:[{concept:'Core fraction',mistake:'Confused radius with mass'}],fixedMistakes:[],spacedTransferChallenge:{futureScenario:'A novel scenario',expertKey:'Key'}};
(async()=>{const b=await chromium.launch();const log=[];let sawStream=0,claimId=null,live=null;
const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 if(u.includes('is_retracted:true'))return r.fulfill({json:{results:[{doi:'https://doi.org/10.1/bad'}]},headers:cors});
 if(u.includes('deepseek')){const j=JSON.parse(r.request().postData());const body=j.messages[0].content;let o,k;
  if(/lecturer preparing/.test(body)){k='lecture';o=mkLec(claimId)}else if(/examining why/.test(body)){k='why';o={disputes:[{id:'D1',cause:'interpretation',why:'Different instruments.',stakes:3,whatWouldSettle:'More data',searchQuery:'q'}]}}
  else if(/Oxford tutor/.test(body)){k='grade';o=ev}else if(/debate opponent/.test(body)){k='debate';o={reply:'Counter',feedback:'Decent'}}else{k='workout';o=good}
  log.push(k);if(j.stream){sawStream++;const t=JSON.stringify(o);const parts=[t.slice(0,60),t.slice(60)];return r.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:parts.map(x=>'data: '+JSON.stringify({choices:[{delta:{content:x}}]})+'\n\n').join('')+'data: [DONE]\n\n'})}
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:cors})}return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const setup=async()=>p.evaluate(({A,COPY,B,C})=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();renderAIQuick();document.getElementById('topic').value='Mercury';setDiscipline('physsci');
 S.cards=[{id:'a',checked:true,badge:'OPENALEX',title:'A',text:A,year:2023,cited:120},{id:'c',checked:true,badge:'REFERENCE · COPY',title:'Copy',text:COPY},{id:'b',checked:true,badge:'WIKIPEDIA · OVERVIEW',title:'B',text:B},{id:'d',checked:true,badge:'CROSSREF · P',title:'C',text:C}];renderCards()},{A,COPY,B,C});
await setup();
await p.click('#lecBtn');await p.waitForSelector('.checkpt');
console.log('1 lecture calls',log,'stream',sawStream);
const srcs=await p.evaluate(()=>S.lecture.sourceList.map(x=>[x.id,x.score,x.reasons.join('|').includes('copied')]));console.log('7 copy detect',JSON.stringify(srcs));
// checkpoints local
const n0=log.length;await p.click('[data-act=chk-show][data-i="0"]');await p.click('[data-act=chk-grade][data-i="0"][data-ok="0"]');
await p.locator('[data-act=cards-open]').evaluate(e=>e.click());await p.waitForSelector('#cardDlg[open]');await p.click('[data-act=cards-add]');await p.waitForTimeout(200);console.log('2 cards no calls',log.length===n0,await p.evaluate(()=>queue().map(q=>q.kind)));
await p.screenshot({path:'all-lecture.png'});
// reopen = no call
await p.click('#panes [data-p=sources]');await p.click('#lecBtn');await p.waitForTimeout(100);console.log('3 reopen no call',log.length===n0);
// rebuild identical via cache
await p.evaluate(()=>{S.lecture=null;S.lecKey=null;renderBudget()});await p.click('#panes [data-p=sources]');await p.click('#lecBtn');await p.waitForSelector('.checkpt');console.log('4 cache hit no call',log.length===n0,'usage',await p.evaluate(()=>usage()));
// workout + grade
await p.click('[data-v=workout]');await p.click('#genBtn');await p.waitForSelector('.step');console.log('5 workout calls',log.length-n0);
const w=log.length;await p.fill('#ans-0','answer');await p.click('#evalBtn');await p.waitForSelector('.score');console.log('6 grade calls',log.length-w,'mistakes',await p.evaluate(()=>mistakes().map(m=>m.concept)),'calib cal');
console.log('session total',log);
// mistakes flow into next lecture + claim update verified
claimId=await p.evaluate(()=>{const a=claims();a.unshift({id:'COLD',issue:'magnetic field of Mercury',topic:'Mercury',discipline:'Physical Sci',verdict:'Close call',why:'',sides:[],status:'open',updates:[],date:'x'});save('prism_claims',a);return 'COLD'});
await p.click('[data-v=lecture]');await p.click('#lecRebuild');await p.click('#askYes',{timeout:1200}).catch(()=>{});await p.waitForFunction(()=>claims().find(c=>c.id==='COLD').status==='updated');
console.log('8 claim updates kept',await p.evaluate(()=>claims().find(c=>c.id==='COLD').updates.length),'dispute saved',await p.evaluate(()=>claims().length));
// debate
await p.waitForSelector('[data-act=debate]');const d=log.length;await p.click('[data-act=debate]');
for(let i=0;i<3;i++){await p.fill('#debIn','My point '+i);await p.click('#debSend');await p.waitForFunction(n=>S.debate.round===n,i+1)}
console.log('9 debate calls',log.length-d,'form hidden',await p.isHidden('#debForm'),'result',await p.evaluate(()=>S.debate.result));await p.evaluate(()=>document.getElementById('debDlg').close());
// cap
const before=log.length;await p.evaluate(()=>{S.ai.dailyCap=1;persistAI()});await p.evaluate(()=>{ai('cap test prompt {}').catch(e=>window.capErr=e.message)});await p.waitForSelector('#askDlg[open]');await p.click('#askNo');await p.waitForFunction(()=>window.capErr);console.log('10 cap blocks',await p.evaluate(()=>window.capErr),log.length===before);await p.evaluate(()=>{S.ai.dailyCap=30;persistAI()});
// fsrs
console.log('11 fsrs',await p.evaluate(()=>{const g=fsrsNext({},3);const later=fsrsNext({st:g.st,d:g.d,last:Date.now()-g.days*DAY},3);const again=fsrsNext({st:later.st,d:later.d,last:Date.now()-later.days*DAY},1);return {first:[1,2,3,4].map(x=>fsrsNext({},x).days),good2:later.days,afterFail:again.days,st:+later.st.toFixed(2)}}));
// old queue item still renders
await p.evaluate(()=>{const q=queue();q.push({id:1,topic:'Old',disciplineName:'History',scenario:'Old item',expertKey:'k',createdAt:'x'});save('prism_spaced_queue',q)});await p.evaluate(()=>showTab('queue'));await p.click('[data-m=long]');await p.locator('[data-act=reveal]').last().click();console.log('12 review btns',await p.$$eval('[data-act=grade-q]',x=>x.slice(0,4).map(e=>e.textContent)));await p.screenshot({path:'all-review.png'});
await p.evaluate(()=>showTab('calibration'));await p.waitForTimeout(50);console.log('13 mistakes shown',await p.$$eval('#mistakeList .item',x=>x.length));
await p.evaluate(()=>showTab('graph'));await p.waitForTimeout(300);console.log('14 claims shown',await p.$$eval('#claimsBox .chip',x=>x.map(e=>e.textContent)));
console.log('overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'errs',errs);await c.close();
// retraction + secure keys on fake native
const c2=await b.newContext({...devices['Pixel 7']});const secure={v:'{"openai":"LEGACY"}'};await c2.exposeFunction('noop',()=>{});
await c2.addInitScript(()=>{window.__sec='{"deepseek":"STORED"}';window.PrismNative={http(){},secureGet(){return window.__sec},secureSet(v){window.__sec=v},setBars(){},speak(){},stopSpeaking(){},listen(){},saveFile(){}};localStorage.setItem('prism_apikey','OLD');localStorage.setItem('prism_provider','gemini')});
await c2.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());const q=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c2);await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);
console.log('15 keystore',await q.evaluate(()=>({sec:window.__sec,local:localStorage.getItem('prism_ai').includes('STORED')||localStorage.getItem('prism_ai').includes('OLD')})));
await c2.close();
const c3=await b.newContext();await c3.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();return r.fulfill({json:{results:[{doi:'https://doi.org/10.1/bad'}]},headers:{'access-control-allow-origin':'*'}})});const z=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c3);await z.goto(APP);await z.waitForFunction(()=>window.prismReady===true);
console.log('16 retraction',await z.evaluate(async()=>{S.cards=[{id:'x',checked:true,badge:'CROSSREF',title:'T',text:'t',doi:'10.1/BAD'},{id:'y',checked:true,badge:'CROSSREF',title:'U',text:'u',doi:'10.1/ok'}];await flagRetractions();return S.cards.map(c=>[c.title,c.retracted||false,c.checked])}));
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
