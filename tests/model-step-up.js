const APP=require('./_app');
const {chromium,devices}=require('playwright');
const A='Mercury orbits the Sun every 87.97 days and its core fills about 85 percent of the planet radius according to MESSENGER gravity measurements taken in orbit. Perihelion precession exceeds Newtonian predictions.';
const B='Older textbooks state that its core fills about 75 percent of the planet radius based on Mariner flyby estimates from the seventies by the survey team.';
const lec=t=>({title:t,overview:'O.',breadth:[{angle:'Orbit',why:'w'}],sections:[{heading:'One',teaching:t+' teaching.',sources:['S1','S2']},{heading:'Two',teaching:'t',sources:['S1']},{heading:'Three',teaching:'t',sources:['S2']}],conflicts:[{issue:'Core size',section:1,positions:[{sources:['S1'],claim:'85%',quote:'its core fills about 85 percent of the planet radius'},{sources:['S2'],claim:'75%',quote:'its core fills about 75 percent of the planet radius'}]}]});
const good={challenges:[{_secretFlawOrMechanism:'SECRETFLAW1',stepTitle:'A',sourceEvidence:'its core fills about 85 percent of the planet radius',scenarioOrFlawedText:'',question:'How do MESSENGER gravity measurements of Mercury support a core of 85 percent of the planet radius?',hint1:'h',hint2:'h'},{_secretFlawOrMechanism:'SECRETFLAW2',stepTitle:'B',sourceEvidence:'Perihelion precession exceeds Newtonian predictions',scenarioOrFlawedText:'',question:'Why does the perihelion precession of Mercury exceed Newtonian predictions in orbit?',hint1:'h',hint2:'h'},{_secretFlawOrMechanism:'SECRETFLAW3',stepTitle:'C',sourceEvidence:'orbits the Sun every 87.97 days',scenarioOrFlawedText:'',question:'How would an orbital period of 87.97 days of Mercury change the measured precession?',hint1:'h',hint2:'h'}]};
const bad={challenges:[{stepTitle:'a',sourceEvidence:'',scenarioOrFlawedText:'',question:'What is gravity?',hint1:'h',hint2:'h'},{stepTitle:'b',sourceEvidence:'x',scenarioOrFlawedText:'',question:'Explain this.',hint1:'h',hint2:'h'},{stepTitle:'c',sourceEvidence:'x',scenarioOrFlawedText:'',question:'Discuss it.',hint1:'h',hint2:'h'}]};
const ev={numericScore:70,stepCritiques:[],masterySummary:'S',triplets:[]};
(async()=>{const b=await chromium.launch();const log=[];let broken=false;const pre=[];
const c=await b.newContext({viewport:{width:1280,height:900},colorScheme:'dark'});const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 if(u.includes('deepseek')){const j=JSON.parse(r.request().postData());const body=j.messages[0].content,m=j.model;let o,k;pre.push(body.slice(0,30));
 if(/lecturer preparing/.test(body)){k='lecture';o=lec(m)}else if(/examining why/.test(body)){k='why';o={disputes:[{id:'D1',cause:'interpretation',why:'w',stakes:2,whatWouldSettle:'x',searchQuery:'q'}]}}else if(/Oxford tutor/.test(body)){k='grade';o=ev}else{k='workout';o=m==='deepseek-flash'?bad:good}
 log.push(k+':'+m);let t=JSON.stringify(o);if(broken&&m==='deepseek-flash'&&k==='lecture'&&j.reasoning_effort!=='high')t='{broken';
 if(j.stream)return r.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:'data: '+JSON.stringify({choices:[{delta:{content:t}}]})+'\n\ndata: [DONE]\n\n'});return r.fulfill({json:{choices:[{message:{content:t}}]},headers:cors})}return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(({A,B})=>{document.getElementById('topic').value='Mercury';setDiscipline('physsci');S.cards=[{id:'a',checked:true,badge:'OPENALEX',title:'A',text:A},{id:'b',checked:true,badge:'WIKIPEDIA',title:'B',text:B}];renderCards()},{A,B});
await p.click('[data-act=settings]');await p.click('[data-act=rec-setup]');console.log('1 needs key',await p.textContent('#aiStatus'));
await p.fill('#aiKey','DK');await p.click('[data-act=save-ai]');
console.log('2 setup',await p.evaluate(()=>[S.ai.active,provCfg('deepseek').model,S.ai.strong]));
await p.click('#lecBtn');await p.waitForSelector('.lec .btn');await p.waitForFunction(()=>S.lecture);
console.log('3 routed',log,'style first',pre.filter(x=>x.startsWith('House style')).length,'of',pre.length);
log.length=0;await p.click('[data-v=workout]');await p.click('#genBtn');await p.waitForSelector('.step');console.log('4 escalated',log,'warning',await p.$$eval('.sample-tag',x=>x.length));
log.length=0;await p.fill('#ans-0','x');await p.click('#evalBtn');await p.waitForSelector('.score');console.log('5 grade',log);
// parse failure steps up
log.length=0;broken=true;await p.evaluate(()=>{S.lecture=null;S.lecKey=null});await p.evaluate(()=>clearCache());await p.click('[data-v=lecture]');await p.click('#lecBtn').catch(()=>{});await p.click('#askYes',{timeout:1200}).catch(()=>{});await p.waitForFunction(()=>S.lecture);await p.waitForTimeout(300);console.log('6 broken JSON',log);broken=false;
// compare
log.length=0;await p.evaluate(()=>S.lecture.madeBy={id:'deepseek',model:'deepseek-v4-pro'});await p.evaluate(()=>{S.ai.strong.model='deepseek-v4-pro';S.ai.p.deepseek.model='deepseek-flash';S.lecture.madeBy={id:'deepseek',model:'deepseek-flash'}});await p.click('[data-act=compare]');await p.waitForSelector('#cmpDlg[open]');console.log('7 options',await p.$$eval('#cmpModel option',x=>x.map(e=>e.textContent)));
await p.click('#cmpRun');await p.waitForSelector('[data-act=cmp-pick]');console.log('  compare call',log,await p.$$eval('.cmp .chip',x=>x.map(e=>e.textContent)));await p.screenshot({path:'s1.png'});
await p.locator('[data-act=cmp-pick]').nth(1).click();console.log('  main now',await p.evaluate(()=>provCfg(S.ai.active).model));
await p.click('[data-act=settings]');await p.click('[data-s=models]');await p.waitForTimeout(80);await p.screenshot({path:'s2.png'});
console.log('8 score',await p.$$eval('#scoreRows tr',x=>x.map(e=>e.textContent)));
console.log('errs',errs,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
