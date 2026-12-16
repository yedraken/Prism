const APP=require('./_app');
const {chromium}=require('playwright');let urls=[],prompts=[];
(async()=>{const b=await chromium.launch();const c=await b.newContext();
await c.route('**/*',async r=>{const u=decodeURIComponent(r.request().url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});urls.push(u);
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;prompts.push(t);return r.fulfill({json:{choices:[{message:{content:JSON.stringify({terms:['Alpha term','Beta term']})}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{showTab('workbench');S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.reader=true;persistAI()});
const hosts=u=>[...new Set(u.filter(x=>/Alpha|Beta|Alpha%20term/i.test(x)).map(x=>{try{const m=x.match(/https?:\/\/[^/]+/g);return new URL(m[m.length-1]).hostname.replace('www.','')}catch{return x}}))].sort();
for(const k of ['philosophy','history','lifesci','physsci','maths','psychology','wellbeing','socsci','geography','literature','artmedia','religion']){urls=[];prompts=[];
 await p.evaluate(k=>{setDiscipline(k);$('topic').value='Sample '+k;clearCache()},k);await p.evaluate(()=>fetchSources().catch(x=>console.log(x)));
 const ask=prompts[0]||'';console.log(k.padEnd(11),'|',(/titles that .*?: (.*?)\. For example/.exec(ask)||[])[1]?.slice(0,44),'|',hosts(urls).join(' ').slice(0,120),'| log noise',(await p.innerText('#log')).split('\n').filter(l=>/DOAJ|Wikisource/.test(l)).length)}
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,300));process.exit(1)});
