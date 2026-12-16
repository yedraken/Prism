const APP=require('./_app');
const {chromium,devices}=require('playwright');
const SRC=`Mercury is the smallest planet in the Solar System and the closest to the Sun. Its orbital period around the Sun is 87.97 Earth days. Perihelion precession of Mercury exceeds Newtonian predictions by 43 arcseconds per century, explained by general relativity. The planet has a tenuous exosphere and a large iron core.`;
const good={challenges:[
{_secretFlawOrMechanism:'SECRETFLAW1',stepTitle:'First principle',sourceEvidence:'Perihelion precession of Mercury exceeds Newtonian predictions by 43 arcseconds per century',scenarioOrFlawedText:'',question:'Why can Newtonian gravity not fully account for the perihelion precession of Mercury measured at 43 arcseconds per century?',hint1:'h',hint2:'h'},
{_secretFlawOrMechanism:'SECRETFLAW2',stepTitle:'Limit',sourceEvidence:'orbital period around the Sun is 87.97 Earth days',scenarioOrFlawedText:'',question:'If the orbital period of 87.97 Earth days doubled, how would the precession per century and the perihelion distance from the Sun change?',hint1:'h',hint2:'h'},
{_secretFlawOrMechanism:'SECRETFLAW3',stepTitle:'System',sourceEvidence:'a tenuous exosphere and a large iron core',scenarioOrFlawedText:'',question:'How does the large iron core of Mercury and its tenuous exosphere constrain models of the formation of the smallest planet?',hint1:'h',hint2:'h'}]};
const bad={challenges:[{stepTitle:'a',sourceEvidence:'',scenarioOrFlawedText:'',question:'What is gravity?',hint1:'h',hint2:'h'},{stepTitle:'b',sourceEvidence:'invented quote that is nowhere present inside',scenarioOrFlawedText:'',question:'Explain why this topic is important.',hint1:'h',hint2:'h'},{stepTitle:'c',sourceEvidence:'x',scenarioOrFlawedText:'',question:'Discuss the main idea.',hint1:'h',hint2:'h'}]};
const init=(cfg)=>{ const calls=window.calls=[];const voice=window.voice=[];let n=0;
 window.PrismNative={http(id,url,method,h,body){calls.push({url,h:JSON.parse(h),body});let o={};
  if(url.includes('chat/completions')&&body.includes('lecturer preparing')){o={choices:[{message:{content:JSON.stringify({title:'T',overview:'O',breadth:[{angle:'a',why:'b'},{angle:'c',why:'d'}],sections:[{heading:'h',teaching:'t',sources:['S1']},{heading:'i',teaching:'t',sources:['S1']},{heading:'j',teaching:'t',sources:['S1']}]})}}]}}
  else if(url.includes('chat/completions')&&/strict fact-checker|answer key of each workout|Write study cards|file its material under other titles/.test(body)){o={choices:[{message:{content:'{}'}}]}}
  else if(url.includes('chat/completions')){n++;o={choices:[{message:{content:JSON.stringify(n==1?cfg.bad:cfg.good)}}]}}
  else if(url.includes('list=search'))o={query:{search:url.includes('physics')?[{title:'Mercury (planet)',snippet:'planet physics orbit'}]:[{title:'Mercury (mythology)',snippet:'Roman god'},{title:'Mercury (disambiguation)',snippet:''},{title:'Mercury (planet)',snippet:'smallest planet'}]}};
  else if(url.includes('action=parse')){const t=decodeURIComponent(url.match(/page=([^&]+)/)[1]);window.parsed=t;o={parse:{title:t,externallinks:[],text:{'*':'<div><p>'+cfg.SRC+'</p></div>'}}}}
  else if(url.includes('crossref'))o={message:{items:[{title:['Banana trade tariffs'],abstract:'B'.repeat(200)}]}};
  setTimeout(()=>window.__prismHttp(id,200,btoa(JSON.stringify(o))),5)},
  speak(t){voice.push(t);setTimeout(()=>window.__prismSpoke&&window.__prismSpoke(),1)},stopSpeaking(){},listen(on){voice.push('listen:'+on)},saveFile(n){voice.push('save:'+n)},setBars(d){voice.push('bars:'+d)}}};
(async()=>{const b=await chromium.launch();const cfg={good,bad,SRC};
 const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});await c.addInitScript(init,cfg);
 const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await c.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
 await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
 await p.screenshot({path:'a1-phone-sources.png'});
 await p.click('[data-act=settings]');await p.click('.prov[data-id=deepseek]');console.log('deepseek model',await p.inputValue('#aiModel'));await p.fill('#aiKey','DK');await p.click('text=Use this provider');
 await p.click('#disciplines .dp[data-k=physsci]');await p.fill('#topic','Mercury');await p.click('#fetchBtn');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));
 console.log('wiki chose',await p.evaluate(()=>window.parsed),'cards',await p.$$eval('.card strong',x=>x.map(e=>e.textContent)));
 await p.click('#toWorkout');await p.click('[data-v=workout]');await p.click('#genBtn');await p.waitForSelector('.step');
 console.log('ai calls',await p.evaluate(()=>calls.filter(c=>c.url.includes('chat/completions')).map(c=>c.url+' '+c.h.Authorization)),'warn',await p.$$eval('.sample-tag',x=>x.length),'evidence',await p.$$eval('.evid',x=>x.length));
 const retry=await p.evaluate(()=>JSON.parse(calls.filter(c=>c.url.includes('chat/completions')&&c.body.includes('failed these checks'))[0].body).messages[0].content.split('failed these checks')[1].slice(0,300));console.log('retry feedback:',retry);
 await p.screenshot({path:'a2-phone-workout.png'});
 console.log('back',await p.evaluate(()=>[__prismBack(),S.pane,__prismBack()]));
 await p.evaluate(()=>__prismShare('The Sun holds 99.8% of Solar System mass.','Article'));console.log('share',await p.textContent('.card strong'));
 await p.click('[data-act=walk]');await p.waitForTimeout(150);console.log('voice',await p.evaluate(()=>voice.slice(-3).map(v=>v.slice(0,40))));await p.click('[data-act=walk]');
 await p.click('[data-act=settings]');await p.waitForTimeout(100);await p.screenshot({path:'a3-phone-settings.png'});await p.evaluate(()=>document.querySelector('dialog[open]').close());
 console.log('phone overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
 await c.close();
 for(const [n,w,h] of [['a4-tablet-land',1280,800],['a5-tablet-port',800,1280],['a6-small',360,640]]){
  const c2=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,colorScheme:'light'});await c2.addInitScript(init,cfg);await c2.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
  const q=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c2);await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);await q.evaluate(()=>actions.sample());await q.waitForTimeout(100);await q.screenshot({path:n+'.png'});
  console.log(n,'overflow',await q.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await c2.close()}
 // validator unit
 console.log('errs',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
