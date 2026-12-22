const APP=require('./_app');
const {chromium,devices}=require('playwright');
const reply={verdict:'wrong',explanation:'The date was off.',correction:'Corrected answer.'};
let gist=null,patches=0,posts=0,auth='';
(async()=>{const b=await chromium.launch();const mk=async(o={})=>{const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark',...o});
await c.route('**/*',async r=>{const u=r.request().url(),m=r.request().method(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 if(u.startsWith('file:'))return r.continue();if(m==='OPTIONS')return r.fulfill({status:204,headers:cors});
 if(u.includes('api.github.com')){auth=r.request().headers().authorization;
  if(u.includes('/gists?'))return r.fulfill({json:gist?[{id:'g1',files:{'prism-sync.json':{}}}]:[],headers:cors});
  if(m==='POST'){posts++;gist=JSON.parse(r.request().postData());return r.fulfill({json:{id:'g1'},headers:cors})}
  if(m==='PATCH'){patches++;gist=JSON.parse(r.request().postData());return r.fulfill({json:{id:'g1'},headers:cors})}
  return r.fulfill({json:{files:gist.files},headers:cors})}
 if(u.includes('api.deepseek'))return r.fulfill({json:{choices:[{message:{content:JSON.stringify(reply)}}]},headers:cors});
 return r.abort()});return c};
const c=await mk();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);await p.waitForTimeout(200);
console.log('1 first run on Today',await p.isVisible('#qsTopic'),await p.isVisible('#qsKey'));await p.screenshot({path:'n1.png'});
console.log('2 tabs',await p.$$eval('.tab span',x=>x.map(e=>e.textContent)));
await p.evaluate(()=>{const now=Date.now(),D=864e5;
 S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();
 save('prism_studied',[{key:'philosophy|stoicism',topic:'Stoicism',discipline:'philosophy',material:'m',date:now-30*D},{key:'biology|krebs cycle',topic:'Krebs cycle',discipline:'biology',material:'m',date:now},{key:'history|rome',topic:'Rome',discipline:'history',material:'m',date:now}]);
 save('prism_calibration',[{at:now,topics:['Krebs cycle'],topic:'Krebs cycle',discipline:'Biology',confidence:70,score:40,delta:30,date:'x'},{at:now,topics:['Rome'],topic:'Rome',discipline:'History',confidence:70,score:90,delta:-20,date:'x'}]);
 save('prism_spaced_queue',[{id:'c1',kind:'fact',topic:'Rome',scenario:'When did Rome fall?',expertKey:'476',dueAt:now-1,st:20,d:5,last:now-D,sourceLabel:'Gibbon',quote:'in 476'},{id:'c2',kind:'fact',topic:'Rome',scenario:'Q2\twith tab',expertKey:'A2\nline',dueAt:now+9*D},{id:'c3',kind:'transfer',topic:'Stoicism',scenario:'Long one',expertKey:'Key',dueAt:now-1}]);
 counts();showTab('today')});
await p.waitForTimeout(100);
console.log('3 plan',await p.$$eval('.plan strong',x=>x.map(e=>e.textContent)));console.log('  statuses',await p.evaluate(()=>topicStats().map(t=>t.topic+':'+t.status)));await p.screenshot({path:'n2.png',fullPage:true});
await p.click('summary:has-text("More study tools")');await p.click('.plan button');await p.waitForTimeout(100);console.log('4 goes to flashcards',await p.evaluate(()=>S.tab+S.revMode),await p.isVisible('.flash'));
await p.evaluate(()=>showTab('calibration'));await p.waitForTimeout(100);console.log('5 progress rows',await p.$$eval('#topicProgress .item',x=>x.length));await p.screenshot({path:'n3.png'});
await p.evaluate(()=>showTab('queue'));await p.waitForTimeout(100);
console.log('6 anki',JSON.stringify(await p.evaluate(()=>ankiText(queue().filter(isFact)))));
await p.evaluate(()=>{S.flip=true;renderQueue()});await p.waitForTimeout(50);
await p.evaluate(()=>{S.deck=null;openFlag('card','c1','When did Rome fall? Answer: 476','Rome')});await p.click('#flagCheck');await p.waitForFunction(()=>$('flagOut').textContent);console.log('7 fix',await p.textContent('#flagOut'),await p.evaluate(()=>queue()[0].expertKey));await p.evaluate(()=>$('flagDlg').close());
await p.evaluate(()=>{openFlag('card','c2','Q2','Rome')});await p.click('[data-act=flag-only]');await p.waitForTimeout(80);
console.log('8 flagged out',await p.evaluate(()=>[queue()[1].flagged,$('revTabs').textContent,todayPlan().length]));
await p.click('[data-m=flagged]');await p.waitForTimeout(80);console.log('  list',(await p.textContent('#queueList')).slice(0,70));await p.screenshot({path:'n4.png'});await p.click('[data-act=unflag]');
console.log('  restored',await p.evaluate(()=>queue()[1].flagged));
// lecture flag
await p.evaluate(()=>{S.lecture={id:'l',topic:'Rome',discipline:'history',level:'intro',source:'',sections:[{heading:'H',teaching:'T text',sources:[]}],coreIdeas:[]};renderLecture();showTab('workbench');setPane('workout');setView('lecture')});await p.waitForTimeout(100);
await p.click('[data-act=flag][data-k=section]');await p.click('#flagCheck');await p.waitForFunction(()=>$('flagOut').textContent);await p.evaluate(()=>$('flagDlg').close());console.log('9 section note',(await p.textContent('#teach-0')).slice(0,60));
// workout flag
await p.evaluate(()=>{S.cartridge=[{type:'choice',stepTitle:'s',question:'q',widget:{options:[{text:'a',correct:true,why:'w'},{text:'b',why:'x'}]},st:null},{type:'text',question:'q2'}];renderCartridge();setView('workout')});await p.waitForTimeout(80);
await p.click('.wg-list button');await p.waitForTimeout(80);console.log('10 flag on finished step',await p.$$eval('#wg-0 .flag',x=>x.length));
// video paste
await p.evaluate(()=>{setPane('sources');playVideo({type:'youtube',url:'https://www.youtube.com/watch?v=abcdefghijk',embedUrl:'about:blank',title:'Vid'})});await p.waitForTimeout(50);await p.evaluate(()=>{document.querySelector('#video details').open=true;$('trIn').value='hello transcript'.repeat(5)});await p.click('[data-act=tr-add]');console.log('11 transcript',await p.evaluate(()=>S.cards[0].badge+sourceTier(S.cards[0]).join()));
// sync
await p.evaluate(()=>{S.ai.p.github={key:'tok'};persistAI();saveVault([{id:'v1',title:'N',content:'c',date:1}])});await p.evaluate(()=>syncNow());console.log('12 pushed',posts,patches,auth,gist.public,await p.evaluate(()=>S.ai.gistId));
const raw=gist.files['prism-sync.json'].content;console.log('  no keys in bundle',!raw.includes('tok'));
const c2=await mk({});const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);
await q.evaluate(()=>{S.ai.p.github={key:'tok'};persistAI();save('prism_spaced_queue',[{id:'c9',kind:'fact',topic:'Bio',scenario:'Other',expertKey:'x',dueAt:1}]);addCards});await q.evaluate(()=>syncNow());
console.log('13 merged device2',await q.evaluate(()=>[queue().map(c=>c.id).sort().join(),vault().length,load('prism_studied',[]).length]));
await q.evaluate(()=>{remember('v1');saveVault([])});await q.evaluate(()=>syncNow());await p.evaluate(()=>syncNow());
console.log('14 delete spreads',await p.evaluate(()=>[vault().length,queue().map(c=>c.id).sort().join()]));
await p.evaluate(()=>{S.ai.syncOff=true});console.log('15 paused',await p.evaluate(()=>syncNow()));
// quick start
const c3=await mk({viewport:{width:320,height:640},isMobile:true,hasTouch:true});const z=await c3.newPage();await z.goto(APP);await z.waitForFunction(()=>window.prismReady===true);
console.log('16 320 overflow',await z.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'labels',await z.evaluate(()=>[...document.querySelectorAll('.tab span')].every(x=>x.scrollWidth<=x.parentElement.clientWidth+1)));
await z.click('summary:has-text("More study tools")');await z.fill('#qsTopic','Stoicism');await z.fill('#qsKey','abc');await z.evaluate(()=>{window.fetchSources2=1});await z.click('#qsGo');await z.waitForTimeout(600);
console.log('17 start',await z.evaluate(()=>[S.ai.active,S.ai.p.deepseek.key,S.ai.strong?.model,S.tab,$('topic').value]));
await b.close();console.log('errs',errs)})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
