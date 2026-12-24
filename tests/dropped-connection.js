// Android cuts a connection when the phone sleeps, saves power or changes network. The request is sent again by itself, once you're back.
// The stand-in for the app's bridge fails with the message from a real log: SocketException: Software caused connection abort.
const APP=require('./_app');const {chromium,devices}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await c.route(/^https?:/,r=>r.abort());
await p.addInitScript(()=>{
 const send=(id,k,v='')=>window.__prismAI(id,k,v),chunk=(d,x={})=>`data: ${JSON.stringify({choices:[{delta:d,...x}]})}\n\n`;
 window.sent=[];window.awake=[];window.plan=[];window.replyTo=()=>'{"ok":1}';window.gone=new Set();
 window.PrismNative={http(){},httpStream(){},secureGet:()=>'',secureSet(){},setBars(){},stopSpeaking(){},saveFile(){},setDaily(){},keepAwake(on){awake.push(on)},aiAbort(id){gone.add(id)},
  aiRequest(id,url,h,body){const b=JSON.parse(body),t=b.messages[0].content,how=window.plan.shift()||'';sent.push({t,how,stream:!!b.stream,hidden:document.hidden});
   const say=(k,v)=>{if(!gone.has(id))send(id,k,v)},text=replyTo(t);
   setTimeout(()=>{
    if(how==='refused')return say('error','SocketException: Software caused connection abort');
    say('status','200|text/event-stream');
    if(!b.stream){if(how==='cut')return say('error','SocketException: Software caused connection abort');say('data',JSON.stringify({choices:[{message:{content:text}}]}));return say('done')}
    say('data',chunk({reasoning_content:'Thinking. '}));
    if(how==='cut'){say('data',chunk({content:text.slice(0,Math.floor(text.length/2))}));return setTimeout(()=>say('error','SocketException: Software caused connection abort'),30)}
    if(how==='slow')return say('error','SocketTimeoutException: Read timed out');
    if(how==='quiet')return;
    say('data',chunk({content:text}));say('data','data: [DONE]\n\n');say('done');
   },20)}};
});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.visuals=false;S.ai.logAI=true;persistAI();LINE.pause=40;
 window.setHidden=on=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>on});document.dispatchEvent(new Event('visibilitychange'))};
 window.call=async(plan,opt={},limits={})=>{Object.assign(STALL,{start:180000,mid:60000},limits);window.plan=plan;sent.length=0;$('toasts').innerHTML='';const texts=[];let out;
  try{out=(await ai('line '+Math.random(),{fresh:true,onText:t=>texts.push(t),...opt})).ok}catch(e){out=e.name==='AbortError'?'cancelled':e.message}return {out,n:sent.length,stream:sent.every(x=>x.stream),toast:$('toasts').textContent,texts}}});
const call=(plan,opt,limits)=>p.evaluate(([a,o,l])=>window.call(a,o,l),[plan,opt||{},limits||{}]);

let r=await call(['cut']);ok('a reply cut off part way is asked for again, and arrives',r.out===1&&r.n===2&&r.stream,JSON.stringify(r));
ok('and PRISM says so in plain words',/connection dropped, so PRISM is asking again/.test(r.toast)&&!/Socket/.test(r.toast),r.toast);
r=await call(['refused']);ok('so is one that never got through, still showing words as they arrive',r.out===1&&r.n===2&&r.stream,JSON.stringify(r));
r=await call(['cut','refused']);ok('twice, if need be',r.out===1&&r.n===3);
r=await call(['cut','cut','cut','cut']);ok('after that it stops, and gives a reason you can act on',r.n===3&&/^The connection to DeepSeek dropped\. Check your signal, then try again\.$/.test(r.out),JSON.stringify(r));
r=await call(['slow']);ok('a provider that is only slow is not asked again',r.n===1&&/took too long/.test(r.out),JSON.stringify(r));
r=await call(['cut'],{onText:undefined,job:'check'});ok('checks and other plain requests recover too',r.out===1&&r.n===2,JSON.stringify(r));
r=await p.evaluate(async()=>{window.plan=['cut'];sent.length=0;const v=await ai('plain '+Math.random(),{fresh:true,background:true});return {ok:v.ok,n:sent.length,plain:sent.every(x=>!x.stream)}});ok('a background request, with no words shown, recovers as well',r.ok===1&&r.n===2&&r.plain,JSON.stringify(r));
const logs=await p.evaluate(async()=>(await kv.all('log:')).map(([,v])=>v).filter(v=>v.dropped).map(v=>v.error));ok('the log keeps the phone’s own words',logs.length>0&&logs.every(e=>/Software caused connection abort/.test(e)),logs[0]);

// Away from the app: nothing is sent until you're back.
r=await p.evaluate(async()=>{setHidden(true);const job=call(['cut']);await new Promise(y=>setTimeout(y,400));const away=sent.length;setHidden(false);const v=await job;return {away,out:v.out,n:v.n}});
ok('while you’re in another app it waits, then carries on when you return',r.away===1&&r.out===1&&r.n===2,JSON.stringify(r));
r=await p.evaluate(async()=>{const job=call(['quiet'],{},{start:300});await new Promise(y=>setTimeout(y,80));setHidden(true);await new Promise(y=>setTimeout(y,80));setHidden(false);return job});
ok('a line that went quiet while you were away is asked again',r.out===1&&r.n===2,JSON.stringify(r));
r=await call(['quiet'],{},{start:200});ok('but not if you were there all along',r.n===1&&/stopped sending/.test(r.out),JSON.stringify(r));
r=await p.evaluate(async()=>{setHidden(true);const ctl=new AbortController(),job=call(['cut'],{signal:ctl.signal});await new Promise(y=>setTimeout(y,200));ctl.abort();const v=await job;setHidden(false);await new Promise(y=>setTimeout(y,200));return {out:v.out,n:sent.length}});
ok('Stop works while it waits, and nothing more is sent',r.out==='cancelled'&&r.n===1,JSON.stringify(r));

// The screen.
r=await p.evaluate(async()=>{keepAwake(false,'ai');clearTimeout(letGo);awake.length=0;await ai('bg '+Math.random(),{fresh:true,background:true});const quiet=awake.length;const job=ai('fg '+Math.random(),{fresh:true});await new Promise(y=>setTimeout(y,5));const during=awake.at(-1);await job;await new Promise(y=>setTimeout(y,5200));return {quiet,during,after:awake.at(-1)}});
ok('the screen stays on while you wait for a reply, then is let go',r.quiet===0&&r.during===true&&r.after===false,JSON.stringify(r));

// The whole journey from the log: the plan arrives, then the line drops while lesson one is being written.
await p.evaluate(()=>{const say=n=>Array.from({length:n},(_,i)=>['a','promise','is','broken','only','when','rain','falls'][i%8]).join(' ')+'.',names=['When a claim is true','Symbols and scope','What premises force'];
 window.replyTo=t=>JSON.stringify(t.startsWith('Plan a')?{outline:names,capability:'c',lessons:names.map((name,i)=>({name,searchTerms:'logical connective',skills:[1,2].map(k=>({name:`Skill ${k} of ${name}`,criterion:say(12)})),requires:i?[i]:[],goal:`Handle ${name.toLowerCase()} in a new case`,use:'You can tell what a contract commits you to.',concepts:['Connective','Scope'],mode:'formal'}))}
  :/"look" is/.test(t)&&/"overview"/.test(t)?{title:'Lecture',overview:say(50),sections:[1,2,3,4].map(k=>({heading:'Section '+k,teaching:say(120+k),evidence:[]})),keyTerms:[{term:'T',meaning:say(9)}],debates:[],gaps:[],bigPicture:say(30),unlocks:[],look:[]}
  :t.startsWith('Check this finished')?{issues:[],skillStages:['explained','explained'],termFixes:[],edits:[],blocking:false,concepts:[],diagram:null}:{items:[],look:[]});
 window.plan=['','cut'];sent.length=0;courseScreen='new';showTab('guided')});
await p.fill('#courseTopic','Propositional logic');await p.selectOption('#courseSubject','philosophy');await p.click('[data-step=plan]');
await p.waitForFunction(()=>courses()[0]?.lessons[0]?.body&&!making&&!courseWorking,null,{timeout:20000});
const J=await p.evaluate(()=>{const c=courses()[0],ids=c.lessons[0].skills.map(s=>s.id);return {how:sent.slice(0,3).map(x=>x.how),n:c.lessons.length,sections:c.lessons[0].body.sections.length,linked:ids.every(id=>c.lessons[1].requires.includes(id)),err:document.querySelector('.toast.err')?.textContent||''}});
ok('a drop while lesson one is written no longer loses it',J.n===3&&J.sections===4&&J.how[1]==='cut'&&!J.err,JSON.stringify(J));
ok('and lesson two builds on lesson one',J.linked,JSON.stringify(J));

// The map.
await p.evaluate(()=>{[...document.querySelectorAll('summary')].find(x=>x.textContent==='How the lessons connect').click()});
const M=()=>p.evaluate(()=>{const m=document.querySelector('.map');return {cards:[...m.querySelectorAll('.map-card')].map(x=>x.querySelector('.map-name').textContent),lit:m.querySelectorAll('path.lit').length,on:m.querySelector('[aria-pressed=true]').dataset.i,info:m.nextElementSibling.textContent,focus:document.activeElement?.dataset?.i,wide:m.scrollWidth<=m.clientWidth+1}});
let m=await M();ok('the map shows every title in full and starts where you are',m.cards.join('|')==='When a claim is true|Symbols and scope|What premises force'&&m.on==='0'&&/You’re here/.test(m.info)&&m.wide,JSON.stringify(m));
await p.click('.map-card[data-i="1"]');m=await M();ok('tapping a lesson lights its arrows and shows what it builds on and leads to',m.on==='1'&&m.lit===2&&/Builds on\s*1 · When a claim is true/.test(m.info)&&/Leads to\s*3 · What premises force/.test(m.info)&&m.focus==='1',JSON.stringify(m));
await p.click('.map-links [data-i="2"]');m=await M();ok('and its links lead to the others',m.on==='2'&&/What premises force/.test(m.info));
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,600));process.exit(1)});
