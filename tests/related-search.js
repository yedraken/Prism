const APP=require('./_app');
const {chromium}=require('playwright');let calls=[],urls=[];
const page=(t,b)=>`<html><body><h1>${t}</h1><div id=preamble>${b}</div><div id=main-text>${b.repeat(8)}</div></body></html>`;
(async()=>{const b=await chromium.launch();const c=await b.newContext();
await c.route('**/*',async r=>{const u=decodeURIComponent(r.request().url()),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});urls.push(u);
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;calls.push({n:t.length,th:q.thinking?.type});return r.fulfill({json:{choices:[{message:{content:JSON.stringify({terms:['Consequentialism','History of utilitarianism','Utilitarianism'],entries:['consequentialism','utilitarianism-history','made-up-entry','bad entry!']})}}]},headers:H})}
 if(u.includes('plato.stanford.edu/entries/consequentialism'))return r.fulfill({body:page('Consequentialism','Consequentialism judges acts by outcomes, and classic utilitarianism is its best known form. '),contentType:'text/html',headers:H});
 if(u.includes('plato.stanford.edu/entries/utilitarianism-history'))return r.fulfill({body:page('The History of Utilitarianism','Utilitarianism was shaped by Bentham and Mill over two centuries of moral debate. '),contentType:'text/html',headers:H});
 if(u.includes('plato.stanford.edu'))return r.fulfill({status:404,body:'nope',headers:H});
 if(u.includes('wikipedia')&&u.includes('generator=search')){const t=/gsrsearch=([^&]*)/.exec(u)[1];return r.fulfill({json:{query:{pages:{1:{title:t,extract:('Article about '+t+' and utilitarianism. ').repeat(20)}}}},headers:H})}
 if(u.includes('wikipedia'))return r.fulfill({json:{query:{search:[]}},headers:H});
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{showTab('workbench');S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.reader=true;persistAI();setDiscipline('philosophy');$('topic').value='Utilitarianism'});
await p.evaluate(()=>fetchSources());await p.waitForTimeout(200);
console.log('1 calls',calls);console.log('2 cards',await p.evaluate(()=>S.cards.map(c=>[c.badge,c.title,c.related,!!c.checked,c.url])));
console.log('3 log',(await p.innerText('#log')).split('\n').filter(l=>/Also|Related/.test(l)));
console.log('4 slug tried',urls.filter(u=>u.includes('entries/')).map(u=>u.split('quest=').pop()));
await p.screenshot({path:'rl.png',fullPage:true});
const before=calls.length;await p.evaluate(()=>fetchSources());console.log('5 cached repeat calls',calls.length-before);
await p.evaluate(()=>{S.ai.relatedSearch=false});const b2=calls.length;await p.evaluate(()=>{clearCache()});await p.evaluate(()=>fetchSources());console.log('6 off',calls.length-b2);
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,300));process.exit(1)});
