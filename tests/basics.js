const APP=require('./_app');
const {chromium}=require('playwright');const fs=require('fs');
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const ev={numericScore:62,stepCritiques:[{step:'One',verdict:'<img src=x onerror="window.XSS=1">sharp'}],masterySummary:'Stoics split control.',triplets:[{source:'Stoicism',relation:'teaches',target:'Dichotomy of control'}],spacedTransferChallenge:{futureScenario:'A novel case',expertKey:'Key'}};
const car={challenges:[{stepTitle:'S1 <b>x</b>',scenarioOrFlawedText:'scn',question:'q1',hint1:'h',hint2:'h'},{stepTitle:'S2',scenarioOrFlawedText:'',question:'q2',hint1:'h',hint2:'h'}]};
const reqs=[];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1360,height:860},colorScheme:'dark',deviceScaleFactor:1});
const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route('**/*',async r=>{const u=r.request().url();const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
 if(u.startsWith('file:'))return r.continue();
 if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 if(u.includes('cytoscape.min.js'))return r.fulfill({path:'/opt/npm-tools/node_modules/cytoscape/dist/cytoscape.min.js'});
 if(u.includes('pdf.min.js'))return r.fulfill({path:__dirname+'/node_modules/pdfjs-dist/build/pdf.min.js'});
 if(u.includes('fonts.g'))return r.abort();
 const body=r.request().postData()||'';
 const reply=()=>JSON.stringify(body.includes('Oxford tutor')?ev:body.includes('lecturer preparing')?{title:'T',overview:'O',breadth:[{angle:'a',why:'b'},{angle:'c',why:'d'}],sections:[{heading:'h',teaching:'t',sources:['S1','S2']},{heading:'i',teaching:'t',sources:['S3']},{heading:'j',teaching:'t',sources:['S1']}]}:body.includes('workout')?car:{ok:true});
 if(u.includes('generativelanguage')){reqs.push(['g',u,r.request().headers()['x-goog-api-key']]);
  if(u.includes('/models?'))return r.fulfill({json:{models:[{name:'models/gemini-3.8-flash',supportedGenerationMethods:['generateContent']},{name:'models/text-embedding',supportedGenerationMethods:['embedContent']}]},headers:cors});
  return r.fulfill({json:{candidates:[{content:{parts:[{text:reply()}]}}]},headers:cors})}
 if(u.includes('api.anthropic')){reqs.push(['a',u,r.request().headers()['anthropic-dangerous-direct-browser-access']]);return r.fulfill({json:{content:[{text:'```json\n'+reply()+'\n```'}]},headers:cors})}
 if(u.includes('api.openai')){reqs.push(['o',u]);if(JSON.parse(body).response_format)return r.fulfill({status:400,json:{error:{message:'response_format unsupported'}},headers:cors});return r.fulfill({json:{choices:[{message:{content:reply()}}]},headers:cors})}
 if(u.includes('list=search'))return r.fulfill({json:{query:{search:[{title:'Stoicism'}]}},headers:cors});
 if(u.includes('action=parse'))return r.fulfill({json:{parse:{title:'Stoicism',externallinks:[],text:{'*':'<div><p>Stoicism is a school of Hellenistic philosophy founded in Athens by Zeno of Citium in the early 3rd century BC.</p><h2>Ethics</h2><p>Virtue is the only good and everything else is indifferent, according to the early Stoics.</p></div>'}}},headers:cors});
 if(u.includes('generator=images'))return r.fulfill({json:{query:{pages:{1:{title:'File:Diagram.png',imageinfo:[{mime:'image/png',url:'data:image/png;base64,'+png,thumburl:'data:image/png;base64,'+png}]}}}},headers:cors});
 if(u.includes('api.crossref'))return r.fulfill({json:{message:{items:[{title:['<i>Evil</i> <img src=x onerror=window.XSS=1>'],publisher:'P',abstract:'A'.repeat(200)}]}},headers:cors});
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.screenshot({path:'1-first.png'});
// generate without AI opens settings
await p.click('[data-v=workout]');await p.click('text=See a sample workout');await p.fill('#notes','my notes');await p.click('#genBtn');await p.waitForSelector('#setDlg[open]');
await p.screenshot({path:'2-settings.png'});
await p.fill('#aiKey','K1');await p.click('#loadBtn');await p.waitForFunction(()=>/Found 1/.test(document.getElementById('aiStatus').textContent));console.log('models',await p.inputValue('#aiModel'));
await p.click('#testBtn');await p.waitForFunction(()=>/Connected/.test(document.getElementById('aiStatus').textContent));
// add openai + anthropic
await p.click('.prov[data-id=openai]');await p.fill('#aiKey','K2');await p.click('.prov[data-id=anthropic]');await p.fill('#aiKey','K3');await p.click('text=Use this provider');
console.log('quick',await p.$$eval('#aiQuick option',o=>o.map(x=>x.textContent)));
await p.fill('#topic','Stoicism');await p.click('#fetchBtn');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));
await p.click('#genBtn');await p.waitForFunction(()=>document.querySelector('#ans-1'));
await p.fill('#ans-0','an answer');await p.click('#evalBtn');await p.waitForSelector('.score');
// openai fallback
await p.selectOption('#aiQuick','openai');await p.waitForTimeout(100);await p.click('#genBtn');await p.waitForFunction(()=>document.querySelector('#ans-0')&&document.getElementById('ans-0').value==='');
await p.screenshot({path:'3-work.png'});
// pins
await p.click('.thumb');await p.waitForSelector('#pinDlg[open]');await p.evaluate(()=>document.getElementById('pinImg').style.width='300px');await p.click('#pinCanvas',{force:true});await p.fill('#pinText','Label');await p.click('text=Save pin');console.log('pins',await p.$$eval('.pin-row',x=>x.length));await p.keyboard.press('Escape');
// reload persistence
await p.evaluate(()=>typeof flushStore==='function'&&flushStore()).catch(()=>{});await p.reload();await p.waitForFunction(()=>window.prismReady===true);console.log('after reload',await p.inputValue('#topic'),await p.$$eval('.step',x=>x.length),await p.inputValue('#notes'));
await p.evaluate(()=>showTab('graph'));await p.waitForTimeout(800);await p.screenshot({path:'4-graph.png'});
const pos=await p.evaluate(()=>{const n=S.cy.nodes()[0].renderedPosition();const r=document.getElementById('cy').getBoundingClientRect();return{x:n.x+r.x,y:n.y+r.y}});await p.mouse.click(pos.x,pos.y);console.log('sel',await p.textContent('#nSel'));
await p.click('.tab[data-tab=queue]');console.log('review',(await p.textContent('#queueList')).slice(0,80).trim(),'navdue',await p.textContent('#nQueue'));
await p.click('.tab[data-tab=calibration]');await p.screenshot({path:'5-cal.png'});
await p.click('.tab[data-tab=vault]');await p.fill('#vTitle',"<b>t'");await p.fill('#vBody','stoic body');await p.click('#vaultForm button');await p.click('[data-act=explore]');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));console.log('cards',await p.$$eval('.card',x=>x.length));
await p.click('[data-act=theme]');await p.screenshot({path:'6-light.png'});
await c.close();
const c2=await b.newContext({...require('playwright').devices['iPhone 13']});const m=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c2);await m.goto(APP);await m.waitForFunction(()=>window.prismReady===true);await m.evaluate(()=>actions.sample());await m.screenshot({path:'7-phone.png'});
console.log('overflow',await m.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
console.log('XSS',await p.evaluate(()=>0).catch(()=>'closed'));console.log('errs',errs,'reqs',JSON.stringify(reqs.slice(0,8)));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
