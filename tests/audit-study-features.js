const APP=require('./_app');
const {chromium,devices}=require('playwright');let bodies=[];
const lec={title:'Rome',overview:'o',breadth:[],sections:[{heading:'A',teaching:'Rome fell in 476.',sources:['S1'],confidence:'high',check:{question:'When did Rome fall?',answer:'476'}},{heading:'B',teaching:'Taxes strained Rome.',sources:['S1'],confidence:'high',check:{question:'Why?',answer:'Taxes'}},{heading:'C',teaching:'Odoacer ruled.',sources:['S1'],confidence:'high'}],coreIdeas:[{idea:'Rome fell in the West in 476'}]};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7']});
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;bodies.push(t);let j=lec;
  if(t.includes('Before reading a lecture'))j={right:'You knew it ended in the fifth century.',rethink:'It was the West only.',level:'beginner'};
  else if(t.includes('Rewrite each one with a new case'))j={cards:[{n:1,front:'New case front',back:'New case back'}]};
  else if(t.includes('strict fact-checker'))j={total:2,problems:[]};else if(t.includes('Write study cards'))j={reviewCards:[],flashcards:[]};
  await new Promise(z=>setTimeout(z,t.includes('coreIdeas')?1500:300));return r.fulfill({json:{choices:[{message:{content:JSON.stringify(j)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
console.log('1 budget',await p.evaluate(()=>{const big='Rome evidence however. '.repeat(1500),short='Rome note. '.repeat(130);const it=fitItems([{id:'S1',badge:'STANFORD ENCYCLOPEDIA OF PHILOSOPHY',text:big},{id:'S2',badge:'YOUR NOTES',text:short},{id:'S3',badge:'YOUR NOTES',text:short},{id:'S4',badge:'WIKIPEDIA',text:big}],6000);return it.map(i=>[i.id,i.text.length])}));
console.log('2 discourse',await p.evaluate(()=>{const t=['Rome was a city.','Rome grew and Rome traded.','However, critics argue Rome declined because taxes rose, and the evidence suggests (Smith, 2001) this mechanism mattered.','Rome had roads.'].map(x=>x+' '+'filler words here. '.repeat(8)).join('\n\n');return bestPassages(t,460,'Rome topic').includes('critics')||bestPassages(t+'\n\nRome was founded. '+'filler words here. '.repeat(8),650,'Rome').includes('critics')}));
console.log('3 copy',await p.evaluate(()=>{const base=Array.from({length:200},(_,i)=>'word'+i).join(' ');const it=markCopies([{id:'S1',badge:'YOUR NOTES',text:base},{id:'S2',badge:'STANFORD ENCYCLOPEDIA OF PHILOSOPHY',text:base+' extra '.repeat(50)}]);return it.map(i=>[i.id,i.copyOf||''])}));
console.log('4 retention',await p.evaluate(()=>[retentionFactor({kind:'fact'}).toFixed(2),retentionFactor({kind:'card'}).toFixed(2)]));
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.verify=true;persistAI();save('prism_spaced_queue',[{id:'t1',kind:'transfer',topic:'Rome',scenario:'Old front',expertKey:'Old back',st:20,d:5,last:Date.now()-20*DAY,dueAt:Date.now()-1},{id:'c2',kind:'card',topic:'Rome',scenario:'Long q',expertKey:'Long a',dueAt:Date.now()-1}]);S.revMode='long';showTab('queue')});
await p.waitForTimeout(900);console.log('5 transfer',await p.evaluate(()=>{const c=queue()[0];return [c.scenario,c.original?.scenario,c.variantFor===c.dueAt]}));
await p.evaluate(()=>{renderQueue()});await p.waitForTimeout(500);console.log('  no repeat',bodies.filter(t=>t.includes('Rewrite each one')).length);
await p.click('[data-act=reveal]');await p.click('[data-act=grade-q][data-g="1"]');await p.waitForTimeout(100);console.log('6 relearn mins',await p.evaluate(()=>Math.round((queue().find(c=>c.id==='t1'||c.id==='c2').dueAt-Date.now())/60000)));
// lecture with warmup, gating
await p.evaluate(()=>{S.cards=[{id:'a',checked:true,badge:'WIKIPEDIA',title:'Rome',text:'Rome fell in 476 and taxes strained it. Odoacer ruled Italy. '.repeat(4)}];$('topic').value='Rome';showTab('workbench');setPane('sources');renderCards()});
await p.click('#lecBtn');await p.waitForSelector('#priorIn');await p.fill('#priorIn','It ended in the 400s');await p.click('[data-act=prior-save]');
await p.waitForFunction(()=>S.lecture?.prior,{timeout:9000});await p.waitForTimeout(300);
console.log('7 prior',(await p.innerText('#lectureView')).match(/Your guess[^\n]*\n?[^\n]*/)?.[0].slice(0,120),await p.isVisible('[data-act=prior-level]'));
console.log('8 gated',await p.$$eval('.lec-block.gated',x=>x.length),await p.isVisible('.gate-cover'));
await p.click('[data-act=chk-show][data-i="0"]');await p.click('[data-act=chk-grade][data-i="0"][data-ok="1"]');await p.waitForTimeout(150);console.log('  after answer',await p.$$eval('.lec-block.gated',x=>x.length));
await p.click('[data-act=ungate]');await p.waitForTimeout(100);console.log('  ungated',await p.$$eval('.lec-block.gated',x=>x.length));
console.log('9 build detail',await p.evaluate(()=>S.build?.detail||$('buildBox').innerText));
console.log('10 calls',await p.evaluate(()=>load('prism_calls',[]).map(x=>[x.job,x.ms>0,x.effort]).slice(0,4)));
await p.evaluate(()=>openSettings('sources'));await p.waitForTimeout(100);console.log('  table rows',await p.$$eval('#callTimes tr',x=>x.length),await p.evaluate(()=>document.querySelectorAll('[data-flag]').length));
await p.evaluate(()=>$('setDlg').close());
// confidence + metacog
await p.evaluate(()=>{S.cartridge=[{type:'choice',stepTitle:'s',question:'q',hint1:'Think about dates',widget:{options:[{text:'a',why:'no'},{text:'b',correct:true,why:'yes'},{text:'c',why:'no'}]}},{type:'text',stepTitle:'t',question:'q2'}];S.isSample=false;renderCartridge();setView('workout')});
await p.click('#wg-0 ~ * [data-act=conf-pick][data-v="95"], [data-act=conf-pick][data-k=wc][data-i="0"][data-v="95"]');
await p.click('#wg-0 button:has-text("a")');console.log('11 hint',await p.textContent('#wg-0 .wg-msg'));await p.click('#wg-0 button:has-text("b")');await p.waitForTimeout(100);console.log('  locked',await p.evaluate(()=>!S.cartridge[0].st.done));
console.log('12 meta',await p.evaluate(()=>{for(let i=0;i<10;i++)logMeta([{conf:[50,75,95][i%3],score:[30,60,90][i%3]}],'Rome','History');const m=metaStats(load('prism_metacog'));return [Math.round(m.bias),m.auc,m.brier.toFixed(3)]}));
await p.evaluate(()=>showTab('calibration'));await p.waitForTimeout(100);console.log('  panel',(await p.innerText('#metaBox')).slice(0,140).replace(/\n/g,' | '));
await b.close();console.log('errs',e)})().catch(x=>{console.log('FAIL',x.message.slice(0,400));process.exit(1)});
