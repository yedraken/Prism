// Version 2.0: study data moves from localStorage (about 5 MB) to IndexedDB, with a copy in memory so load() and save() stay instant.
// The first start copies everything across, keeps a snapshot, and only then clears the old copy. Settings stay in localStorage.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const c=await b.newContext();await c.route(/^https?:/,r=>r.abort());const errs=[];
// An install from before 2.0, with its data in localStorage.
// Planted on the first visit only. A headless browser can drop localStorage on a quick reload, so a flag kept there isn't enough.
await c.addInitScript(()=>{if(performance.getEntriesByType('navigation')[0]?.type==='reload'||localStorage.getItem('seeded'))return;localStorage.setItem('seeded','1');
 localStorage.setItem('prism_spaced_queue',JSON.stringify([{id:'c1',kind:'fact',topic:'Rome',scenario:'When did Rome fall?',expertKey:'476',dueAt:1}]));
 localStorage.setItem('prism_vault',JSON.stringify([{id:'v1',title:'Old note',content:'kept'}]));
 localStorage.setItem('prism_ai',JSON.stringify({active:'deepseek',remember:true,budget:24000,p:{}}));localStorage.setItem('prism_theme','"dark"')});
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const A=await p.evaluate(async()=>({queue:queue().length,vault:vault()[0]?.title,lsQueue:localStorage.getItem('prism_spaced_queue'),lsAi:!!localStorage.getItem('prism_ai'),theme:localStorage.getItem('prism_theme'),
 snap:Object.keys((await kv.get('backup_v1_snapshot'))?.data||{}).sort(),ok:storeOk,count:$('nQueue').textContent}));
ok('old data is copied into the database and shown',A.ok&&A.queue===1&&A.vault==='Old note'&&A.count==='1',JSON.stringify(A));
ok('the old copy is cleared only after a snapshot is kept, and settings stay where they were',A.lsQueue===null&&A.lsAi&&A.theme==='"dark"'&&JSON.stringify(A.snap)==='["prism_spaced_queue","prism_vault"]',JSON.stringify(A));
// Room beyond the old limit: 8 MB of cards saves and survives a reload.
const big=await p.evaluate(async()=>{const cards=Array.from({length:4000},(_,i)=>({id:'b'+i,kind:'fact',topic:'Big',scenario:'S'.repeat(1000)+i,expertKey:'k',dueAt:Date.now()+9e9}));const r=save('prism_spaced_queue',cards);await flushStore();return [r,JSON.stringify(cards).length]});
await p.reload();await p.waitForFunction(()=>window.prismReady===true);
const B=await p.evaluate(()=>({n:queue().length,used:storageUsed(),ls:Object.keys(localStorage).filter(k=>k.startsWith('prism_')).sort()}));
ok('far more than 5 MB saves, and is all there after a reload',big[0]===true&&big[1]>4e6&&B.n===4000&&B.used>8e6,JSON.stringify([big,B.n,B.used]));
ok('only small settings remain in localStorage',B.ls.every(k=>['prism_ai','prism_theme','prism_usage','prism_schema','prism_watch_at','prism_errors','prism_calls'].includes(k)),JSON.stringify(B.ls));
// Deleting works in the database too, and survives a reload.
await p.evaluate(async()=>{drop('prism_vault');await flushStore()});await p.reload();await p.waitForFunction(()=>window.prismReady===true);
ok('a deletion reaches the database',await p.evaluate(()=>load('prism_vault',null)===null&&vault().length===0));
// Every load is a fresh copy, as before, so changing what you loaded never changes what's stored unless you save it.
ok('load returns a fresh copy each time',await p.evaluate(()=>{const q=queue();q[0].scenario='changed';return queue()[0].scenario!=='changed'}));
// A browser that refuses IndexedDB still works, on localStorage as before.
const c2=await b.newContext();await c2.route(/^https?:/,r=>r.abort());await c2.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{get(){throw new Error('blocked')}})});
const q=await c2.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);
const F=await q.evaluate(()=>{save('prism_vault',[{id:'x',title:'t',content:'c'}]);return [storeOk,!!localStorage.getItem('prism_vault'),vault().length]});
ok('without IndexedDB, PRISM falls back to localStorage',JSON.stringify(F)==='[false,true,1]',JSON.stringify(F));
console.log('errs',errs);await b.close()})();
