// The daily reminder and widget: what the Android app is handed, what opening one does, and that every new topic leads to the same kind of lesson.
const APP=require('./_app');const {chromium,devices}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch(),errs=[],mk=async native=>{const c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await c.route(/^https?:/,r=>r.abort());
 if(native)await p.addInitScript(()=>{window.told=[];window.PrismNative={http(){},httpStream(){},secureGet:()=>'',secureSet(){},keepAwake(){},setBars(){},stopSpeaking(){},saveFile(...a){window.savedFile=a},setDaily:j=>told.push(JSON.parse(j)),dailyState:()=>window.blocked?'blocked':'ok',addWidget:()=>!window.noWidget}});
 await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);return p};
let p=await mk(true);
const first=await p.evaluate(()=>told.at(-1));ok('it is off until you switch it on',first&&first.on===false&&first.ask===false);
ok('two weeks of lines are ready, one for each day, none repeated',first.lines.length===14&&new Set(first.lines.map(x=>x.d)).size===14&&new Set(first.lines.map(x=>x.t)).size===14&&first.lines[0].d===await p.evaluate(()=>localDay()),JSON.stringify(first.lines.slice(0,2)));
await p.evaluate(()=>actions['study-settings']());await p.locator('#dailyOn').check();const on=await p.evaluate(()=>told.at(-1));ok('switching it on asks Android for permission once, at your time',on.on&&on.ask&&on.hour===18&&on.minute===30);
await p.fill('#dailyAt','07:15');await p.evaluate(()=>document.querySelector('#dailyAt').dispatchEvent(new Event('change',{bubbles:true})));const at=await p.evaluate(()=>told.at(-1));ok('the time can be changed without asking again',at.hour===7&&at.minute===15&&!at.ask&&at.on);
await p.evaluate(()=>{blocked=true;document.querySelector('#dailySettings').innerHTML=reminderHtml()});ok('if Android is blocking it, PRISM says so',/blocking/.test(await p.textContent('#dailySettings')));
await p.evaluate(()=>{noWidget=true});await p.click('[data-act=daily-widget]');ok('if the widget cannot be added from here, it says how',/Press and hold/.test(await p.evaluate(()=>document.body.innerText)));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await p.evaluate(()=>{dailySave({day:localDay(),step:1,parts:[],finished:1});dailyTell()});ok('it stays quiet once you have done today',await p.evaluate(()=>told.at(-1).done===localDay()));await p.evaluate(()=>drop('prism_daily'));
const q=first.lines.find(x=>x.q).t;await p.evaluate(t=>__prismDaily(t),q);ok('tapping a question opens that question',await p.evaluate(t=>S.tab==='ask'&&questions()[0].title===t,q));await p.evaluate(t=>{showTab('today');__prismDaily(t)},q);ok('tapping it again goes back to it instead of starting twice',await p.evaluate(()=>S.tab==='ask'&&questions().length===1));
await p.evaluate(()=>__prismDaily('A real situation is waiting. It needs something'));ok('anything else opens Today',await p.evaluate(()=>S.tab==='today'));
await p.evaluate(async()=>{await kv.set('media:x',{url:'data:image/png;base64,iVBORw0KGgo='});mediaShown={saved:{own:'x',title:'Sketch: one/two',kind:'pic'}};await saveToDevice()});ok('saving a picture hands the app the picture itself, with a safe name',await p.evaluate(()=>savedFile[0]==='Sketch onetwo.png'&&savedFile[1]==='image/png'&&savedFile[2].startsWith('data:image/png;base64,')));
p=await mk(false);ok('on a computer there is no reminder to set',await p.evaluate(()=>!document.querySelector('#dailySettings')));
// One kind of lesson.
await p.evaluate(()=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.ahead=false;persistAI();showTab('today')});
ok('Today no longer offers the older way to start a topic',await p.evaluate(()=>!document.querySelector('#qsTopic')&&!document.querySelector('#todayView [data-tab=workbench]')));
await p.evaluate(()=>{save('prism_kg',{nodes:[{data:{id:'a',label:'Entropy',discipline:'Physics',plan:'Thermo',planKey:'physsci',planOrder:1,queued:true}}],edges:[]});showTab('today');document.querySelector('#moreToday').closest('details').open=true});
await p.click('[data-act=plan-start]');ok('the next topic in a field plan opens as a lesson',await p.evaluate(()=>S.tab==='guided'&&document.querySelector('#courseTopic').value==='Entropy'&&document.querySelector('#courseSubject').value==='physsci'));
await p.evaluate(()=>planBegun('Entropy'));ok('and counts towards the plan once it has a course',await p.evaluate(()=>nextInPlan()===null));
await p.evaluate(()=>showTab('vault'));await p.click('#olderStudy [data-tab=workbench]');ok('the older workspace is still in Library, for your own files',await p.evaluate(()=>S.tab==='workbench'));await p.fill('#topic','Tides');await p.click('[data-act=learn-instead]');ok('and points you to lessons for a new topic',await p.inputValue('#courseTopic')==='Tides');
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,900));process.exit(1)});
