// Bugs found by the 1.10 hands-on QA testers (Haiku agents driving the app with every network call blocked), kept fixed.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
// Review
const R=await p.evaluate(()=>{const T=Date.now();save('prism_spaced_queue',[{id:'f1',kind:'fact',topic:'X',front:'Q?',back:'A',expertKey:'A',dueAt:T-1},{id:'t1',kind:'transfer',topic:'X',scenario:'S',expertKey:'K',dueAt:T-1}]);showTab('queue');S.revMode='flash';S.deck=null;renderQueue();actions['flash-show']();
 return {again:document.querySelector('[data-act=flash-grade][data-g="1"]')?.textContent,tr:gradeButtons({id:'t1',kind:'transfer'},Date.now())}});
ok('Again says when the card really comes back',/Again · 10m/.test(R.again)&&/Again · 1d/.test(R.tr),R.again);
await p.evaluate(()=>{S.deck=null;renderQueue()});await p.dblclick('[data-act=flash-show]');
ok('a double tap on Show answer never grades the card unseen',await p.evaluate(()=>!load('prism_spaced_queue',[]).find(c=>c.id==='f1').st));
// Workout grading and Today
const W=await p.evaluate(()=>{S.cartridge=[{type:'text',question:'q1'},{type:'text',question:'q2'}];S.answers=['',''];const calls=[];const real=window.ai;window.ai=async(...a)=>{calls.push(a);return {}};$('evalBtn')||document.body.insertAdjacentHTML('beforeend','<button id="evalBtn"></button>');actions.evaluate();window.ai=real;return calls.length});
ok('grading an empty workout makes no AI call',W===0&&/Answer at least one step first/.test(await p.textContent('#toasts')));
await p.evaluate(()=>{['prism_studied','prism_calibration','prism_metacog'].forEach(k=>drop(k));save('prism_spaced_queue',[]);S.lecture=null;S.cartridge=null;S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();showTab('today')});
const TV=await p.textContent('#todayView');ok('a brand-new user is welcomed, not told they are up to date',/Welcome\. Start your first topic/.test(TV),TV.slice(0,160));
ok('the Progress reset no longer claims to delete exam scores',!/workout and exam scores/.test(await p.evaluate(()=>document.body.innerHTML)));
console.log('errs',errs);await b.close()})();
