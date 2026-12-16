const APP=require('./_app');
const {chromium,devices}=require('playwright');
const AT='Mercury orbits the Sun every 87.97 days and its core fills about 85 percent of the planet radius according to MESSENGER gravity measurements taken in orbit. ALPHAMARK perihelion precession exceeds Newtonian predictions.';
const BT='Stoicism teaches that virtue is the only true good and that judgment is the training ground of the mind according to Epictetus and his Enchiridion. BETAMARK later Roman writers developed these ideas.';
const lec=(t)=>({title:'Lecture on '+t,overview:'Overview of '+t,breadth:[{angle:'a',why:'b'}],sections:[{heading:'One',teaching:t+' gravity orbit explained in the base lecture with precession and the iron core.',sources:['S1'],check:{question:'Q?',answer:'A'}},{heading:'Two',teaching:'more',sources:['S1']},{heading:'Three',teaching:'more',sources:['S1']}],coreIdeas:[{id:'K1',idea:'Mercury precession exposes the limits of Newton',terms:['precession','Newton']},{id:'K2',idea:'The iron core dominates the planet',terms:['iron','core']}],mustRemember:['x']});
const wk=(q1,ev)=>({challenges:[
{sourceEvidence:ev,_secretFlawOrMechanism:'SECRETONE',stepTitle:'Chain',type:'order',scenarioOrFlawedText:'',question:'Put '+q1+' precession steps of the orbit around the Sun in order',widget:{items:['First orbit','Second precession','Third measurement','Fourth relativity']},hint1:'h',hint2:'h'},
{sourceEvidence:ev,_secretFlawOrMechanism:'SECRETTWO',stepTitle:'Switch',type:'switchboard',scenarioOrFlawedText:'',question:'Predict how '+q1+' changes in orbit',widget:{event:'The Sun loses mass',labels:['↑ Rises','↓ Falls','— No change'],rows:[{name:'Orbital period',answer:0,why:'Weaker pull'},{name:'Precession',answer:1,why:'Less curvature'},{name:'Planet mass',answer:2,why:'Unchanged'}]},hint1:'h',hint2:'h'},
{sourceEvidence:ev,_secretFlawOrMechanism:'SECRETTHREE',stepTitle:'Fix',type:'text',scenarioOrFlawedText:'',question:'In two sentences how would you measure '+q1+' orbit precession around the Sun',widget:{},hint1:'h',hint2:'h'}]});
(async()=>{const b=await chromium.launch();const log=[],bodies=[];let missCore=true;
const c=await b.newContext({viewport:{width:1280,height:900},colorScheme:'dark'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 const web=j=>r.fulfill({json:j,headers:cors});
 if(u.includes('list=search'))return web({query:{search:[{title:u.includes('Stoic')?'Stoicism':'Mercury (planet)',snippet:''}]}});
 if(u.includes('action=parse')){const st=u.includes('Stoic');return web({parse:{title:st?'Stoicism':'Mercury',externallinks:[],text:{'*':'<div><p>'+(st?BT:AT)+'</p></div>'}}})}
 if(u.includes('en.wikisource'))return web({query:{pages:{1:{title:'Enchiridion of Stoicism',extract:'Stoicism primary text. '+'Some things are in our power. '.repeat(10)}}}});
 if(u.includes('doaj.org'))return web({results:[{bibjson:{title:'A study of Stoicism',abstract:'Stoicism in practice. '.repeat(12),year:'2021',identifier:[{type:'doi',id:'10.1/x'}]}}]});
 if(u.includes('r.jina.ai')&&u.includes('searcher.py'))return r.fulfill({status:200,headers:cors,body:'Results https://plato.stanford.edu/entries/stoicism/ and /entries/epictetus/ '});
 if(u.includes('r.jina.ai')&&u.includes('iep.utm.edu/?s'))return r.fulfill({status:200,headers:cors,body:'See https://iep.utm.edu/stoicism/ end'});
 if(u.includes('r.jina.ai'))return r.fulfill({status:200,headers:cors,body:'Stoicism encyclopedia entry. '.repeat(30)});
 if(u.includes('api.artic.edu'))return web({config:{iiif_url:'https://art.test/iiif'},data:[{title:'Impressionism piece',artist_display:'Monet',date_display:'1890',medium_display:'Oil',description:'<p>'+'A painting of light on water. '.repeat(6)+'</p>',image_id:'abc'}]});
 if(u.includes('deepseek')){const j=JSON.parse(r.request().postData());const body=j.messages[0].content;bodies.push(body);let o,k;
  if(/Rewrite this .* lecture/.test(body)){k='level';const retry=/left these out/.test(body);o={overview:'Simple view',sections:[{heading:'One',teaching:retry||!missCore?'precession and Newton, iron core':'just precession and Newton',sources:['S1']},{heading:'Two',teaching:'x',sources:['S1']},{heading:'Three',teaching:'y',sources:['S1']}]}}
  else if(/lecturer preparing/.test(body)){k='lecture';o=lec(/on "Stoicism"/.test(body)?'Stoicism':'Mercury')}
  else if(/Oxford tutor/.test(body)){k='grade';o={numericScore:80,stepCritiques:[],masterySummary:'Sum',triplets:[]}}
  else if(/examiner/.test(body)){k='workout';o=wk('Mercury','its core fills about 85 percent of the planet radius')}
  else{k='other';o={}}log.push(k+':'+j.model);
  if(j.stream)return r.fulfill({status:200,headers:{...cors,'content-type':'text/event-stream'},body:'data: '+JSON.stringify({choices:[{delta:{content:JSON.stringify(o)}}]})+'\n\ndata: [DONE]\n\n'});return web({choices:[{message:{content:JSON.stringify(o)}}]})}
 return r.abort()});
await p.addInitScript(()=>setInterval(()=>{try{S.cartridge?.forEach(c=>{if(c.st)c.st.lockUntil=0})}catch{}},30));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);await p.evaluate(()=>{showTab('workbench')});
await p.evaluate(()=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.depth=1;persistAI();renderAIQuick();setDiscipline('physsci');document.getElementById('topic').value='Mercury'});
await p.click('#fetchBtn');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));
await p.evaluate(()=>S.cards.unshift({id:'pdf',mine:true,checked:true,badge:'YOUR PDF',title:'mercury.pdf',text:'ALPHAPDF mercury text'}));await p.fill('#notes','ALPHANOTES about Mercury');await p.evaluate(()=>renderCards());
await p.click('#lecBtn');await p.waitForSelector('.lec .btn');await p.waitForTimeout(100);
await p.click('[data-v=workout]');await p.click('#genBtn');await p.waitForSelector('.step');console.log('A calls',log);
// ---- bug repro: move the sidebar to a new topic
await p.fill('#ans-2','my written answer');
await p.selectOption('#aiQuick','deepseek').catch(()=>{});await p.click('#disciplines .dp[data-k=philosophy]');await p.fill('#topic','Stoicism');await p.click('#fetchBtn');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));await p.waitForTimeout(200);
const st=await p.evaluate(()=>({state:lectureState(),eyebrow:document.getElementById('workEyebrow').textContent,lectureTopic:S.lecture.topic,cart:!!S.cartridge,mineTicked:S.cards.filter(c=>c.mine&&c.checked).length,oldUnticked:S.cards.filter(c=>c.fromTopic).map(c=>c.title),notes:document.getElementById('notes').value,btn:document.getElementById('lecBtn').textContent}));console.log('B after new search',JSON.stringify(st));
console.log('  sources',await p.$$eval('#cards .card label',x=>x.map(e=>e.textContent.trim().slice(0,44))));
console.log('  log',await p.evaluate(()=>document.getElementById('log').innerText.replace(/\n/g,' | ').slice(0,260)));
await p.click('[data-v=lecture]');await p.waitForTimeout(80);console.log('  banner',(await p.textContent('#lectureView .scn-box')).slice(0,110));
await p.click('.lec [data-act=lecture-vault]');await p.click('.lec [data-act=pack-save]');await p.waitForTimeout(300);
console.log('C vault title',await p.evaluate(()=>vault()[0].title),'pack',await p.evaluate(async()=>{const a=await packs();return a.map(x=>[x.topic,x.discipline,x.cards.some(c=>/BETAMARK/.test(c.text)),x.cards.some(c=>/ALPHAMARK/.test(c.text)),x.notes])}));
log.length=0;bodies.length=0;await p.click('[data-v=workout]');await p.click('[data-act=config]').catch(()=>{});await p.click('#genBtn');await p.waitForTimeout(400);const wb=bodies.join(' ');console.log('D workout from old lecture',log,'has alpha',/ALPHAMARK/.test(wb),'has beta',/BETAMARK/.test(wb));

// ---- widgets
const n0=log.length;
await p.locator('#wg-0 .wg-pool button:has-text("Second")').click();await p.locator('#wg-0 .wg-pool button:has-text("First")').click();await p.locator('#wg-0 .wg-pool button:has-text("Third")').click();await p.locator('#wg-0 .wg-pool button:has-text("Fourth")').click();
await p.click('[data-act=wg-check-order]');console.log('E order wrong msg',await p.textContent('#wg-0 .wg-msg'));await p.evaluate(()=>S.cartridge.forEach(c=>{if(c.st)c.st.lockUntil=0}));
await p.locator('#wg-0 .wg-seq button:has-text("Second")').click();await p.locator('#wg-0 .wg-seq button:has-text("First")').click();await p.locator('#wg-0 .wg-seq button:has-text("Third")').click();await p.locator('#wg-0 .wg-seq button:has-text("Fourth")').click();
for(const t of ['First','Second','Third','Fourth'])await p.locator(`#wg-0 .wg-pool button:has-text("${t}")`).click();
await p.click('[data-act=wg-check-order]');console.log('  order done',await p.textContent('#wg-0 .wg-done'));
await p.locator('#wg-1 [data-r="0"][data-x="1"]').click();await p.locator('#wg-1 [data-r="1"][data-x="1"]').click();await p.locator('#wg-1 [data-r="2"][data-x="2"]').click();await p.click('[data-act=wg-check-sw]');console.log('  switch partial',await p.textContent('#wg-1 .wg-msg'),await p.$$eval('#wg-1 .wg-row',x=>x.map(e=>e.className)));
await p.locator('#wg-1 [data-r="0"][data-x="0"]').click();await p.click('[data-act=wg-check-sw]');console.log('  switch done',await p.textContent('#wg-1 .wg-done'),'calls',log.length-n0,'secret hidden',!/SECRET/.test(await p.evaluate(()=>document.body.innerText)));
await p.screenshot({path:'w1.png'});
await p.fill('#ans-2','a written answer');bodies.length=0;await p.click('#evalBtn');await p.waitForSelector('.score');
console.log('F final score',await p.textContent('.score'),'calib',await p.evaluate(()=>load('prism_calibration',[])[0]),'graded autoMarked',/solved after 1 wrong/.test(bodies.at(-1)),'topic',/Topic: Mercury/.test(bodies.at(-1)),'beta in grade',/BETAMARK/.test(bodies.at(-1)));
// ---- levels
log.length=0;await p.click('[data-v=lecture]');await p.locator('#lecLevels [data-l=beginner]').click();await p.waitForFunction(()=>S.lecture.level==='beginner');
console.log('G level calls',log,'core kept',await p.$$eval('.core li',x=>x.length),'overview',await p.textContent('.lead'),'missing',await p.evaluate(()=>S.lecture.versions.beginner.missing));
log.length=0;await p.locator('#lecLevels [data-l=intermediate]').click();await p.waitForFunction(()=>S.lecture.level==='intermediate');await p.locator('#lecLevels [data-l=beginner]').click();await p.waitForFunction(()=>S.lecture.level==='beginner');console.log('  back and forth calls',log.length,'workout kept',await p.evaluate(()=>!!S.cartridge));
// build on the new topic retires the old workout
log.length=0;await p.click('#lectureView [data-act=lecture-build]');await p.click('#askYes').catch(()=>{});await p.waitForFunction(()=>S.lecture.topic==='Stoicism');await p.waitForTimeout(150);
console.log('H new lecture',await p.evaluate(()=>({topic:S.lecture.topic,disc:S.lecture.discipline,cart:S.cartridge,eyebrow:document.getElementById('workEyebrow').textContent,hasAlpha:/ALPHA/.test(S.lecture.source),hasBeta:/BETAMARK/.test(S.lecture.source),sources:S.lecture.sourceList.length})));
// reload keeps everything
await p.evaluate(()=>typeof flushStore==='function'&&flushStore()).catch(()=>{});await p.reload();await p.waitForFunction(()=>window.prismReady===true);console.log('AFTER',await p.evaluate(()=>{const j=load('prism_session',{});return [JSON.stringify(j).length,!!j.lecture,typeof S,S.lecture?S.lecture.topic:null,document.readyState]}));console.log('I reload',await p.evaluate(()=>[S.lecture.topic,lectureState()]));
// other engines
const eng=await p.evaluate(()=>{S.cartridge=[{type:'choice',stepTitle:'c',question:'q',widget:{options:[{text:'a',correct:false,why:'no'},{text:'b',correct:true,why:'yes'}]},hint1:'',hint2:''},{type:'sniper',stepTitle:'s',question:'q',widget:{segments:[{text:'x',flaw:false,why:'fine'},{text:'y',flaw:true,why:'cheat'}]},hint1:'',hint2:''},{type:'match',stepTitle:'m',question:'q',widget:{pairs:[{left:'L1',right:'R1'},{left:'L2',right:'R2'}]},hint1:'',hint2:''},{type:'choice',stepTitle:'bad',question:'q',widget:{options:[{text:'a'}]},hint1:'',hint2:''}];S.cartFor=null;renderCartridge();setView('workout');setPane('workout');return [...S.cartridge].map(typeOf)});console.log('J types',eng);
await p.locator('#wg-0 button:has-text("a")').click();await p.locator('#wg-0 button:has-text("b")').click();console.log('  choice',await p.textContent('#wg-0 .wg-done'));
await p.locator('#wg-1 button:has-text("y")').click();console.log('  sniper',await p.textContent('#wg-1 .wg-msg'));
await p.locator('#wg-2 button:has-text("L1")').click();await p.locator('#wg-2 button:has-text("R2")').click();console.log('  match wrong',await p.textContent('#wg-2 .wg-msg'));
await p.locator('#wg-2 button:has-text("L1")').click();await p.locator('#wg-2 button:has-text("R1")').click();await p.locator('#wg-2 button:has-text("L2")').click();await p.locator('#wg-2 button:has-text("R2")').click();console.log('  match',await p.textContent('#wg-2 .wg-done'),'bad falls back',await p.$$eval('#ans-3',x=>x.length));
console.log('errs',errs,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await b.close()

}
)().catch(async e=>{console.error(String(e).slice(0,200));process.exit(1)});
