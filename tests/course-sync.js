// Two devices study one course and sync through the same (stand-in) Gist. Work from both must survive, without disturbing the page.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const errs=[];let gist='',onGet=null;
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
const file=()=>({id:'g1',files:{'prism-sync.json':{content:gist}}});
const device=async()=>{const p=await (await b.newContext()).newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:/,async r=>{const q=r.request();if(!q.url().startsWith('https://api.github.com'))return r.abort();
  if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  if(q.method()==='GET'){if(onGet){const f=onGet;onGet=null;await f();}return r.fulfill({headers:cors,json:q.url().includes('?')?(gist?[file()]:[]):file()});}
  gist=JSON.parse(q.postData()).files['prism-sync.json'].content;return r.fulfill({headers:cors,json:file()});});
 await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);await p.evaluate(()=>{S.ai.p.github={key:'t'};persistAI();clearTimeout(syncTimer)});return p;};
const phone=await device(),laptop=await device();
const sync=p=>p.evaluate(async()=>{clearTimeout(syncTimer);S.syncPending=false;await syncNow()});
const seed=()=>{const body=n=>({edition:35,generation:'g'+n,title:'T'+n,overview:'Overview text here.',sections:[{title:'A',text:'Some text about cells.',evidence:[]}],why:'w'+n,keyTerms:[],debates:[],gaps:[],unlocks:[],issues:[],reviewed:true,tasks:[{question:'Explain it?',answer:'a',reason:'r',covers:[1],level:3}]});
 rememberCourse({id:'c1',title:'Biology',discipline:'lifesci',level:'intermediate',at:0,pace:tempoDefaults(),lessons:[1,2,3].map(n=>({name:'Lesson '+n,goal:'g'+n,mode:'mechanism',concepts:['x'],requires:[],skills:[{id:'s'+n,name:'Skill '+n,criterion:'c'}],body:body(n),phase:1}))});courseScreen='resume';showTab('guided')};
await phone.evaluate(seed);
ok('saving a course queues a sync',await phone.evaluate(()=>S.syncPending===true));
await sync(phone);await sync(laptop);
ok('the course reaches the second device',await laptop.evaluate(()=>savedCourses()[0]?.lessons.length===3));

// The phone finishes lesson 1. The laptop only types, a lot, and then answers in lesson 2.
await phone.evaluate(async()=>{assessStep=async()=>({pass:true,feedback:'Good.'});$('courseAnswer').value='An answer';document.querySelector('[data-step=check]').click();await new Promise(r=>setTimeout(r,200));document.querySelector('[data-step=next]').click();await new Promise(r=>setTimeout(r,200))});
await laptop.evaluate(()=>{courseScreen='resume';showTab('guided')});
const rev=await laptop.evaluate(()=>savedCourses()[0].rev);await laptop.type('#courseAnswer','A long half-finished answer that is only being typed.');
ok('typing keeps the draft but does not count as progress',await laptop.evaluate(r=>{const c=savedCourses()[0];return c.rev===r&&/half-finished/.test(c.lessons[0].draft)&&!S.syncPending},rev));
await laptop.evaluate(()=>{const c=courses()[0];for(let i=0;i<30;i++){evidence([c.lessons[1].skills[0]],'practice',true,'',1000+i);rememberCourse(c)}});
await sync(phone);await sync(laptop);await sync(phone);
const state=p=>p.evaluate(()=>{const c=savedCourses()[0];return [c.lessons.map(u=>!!u.done),c.lessons[0].skills[0].history?.length,c.lessons[1].skills[0].history?.length,c.lessons[c.at].name]});
const A=await state(phone),B=await state(laptop);
ok('the finished lesson and the other device\'s results are on both',JSON.stringify(A)===JSON.stringify(B)&&JSON.stringify(A)==='[[true,false,false],1,24,"Lesson 2"]',JSON.stringify([A,B]));

// A lesson finished while a sync is downloading isn't overwritten by that sync.
onGet=()=>laptop.evaluate(()=>{const c=courses()[0];c.lessons[1].done=true;rememberCourse(c)});await sync(laptop);
ok('work saved during a sync survives it',await laptop.evaluate(()=>savedCourses()[0].lessons[1].done===true)&&JSON.parse(gist).prism_guided_v3[0].lessons[1].done===true);

// A sync that brings news of another lesson leaves a half-typed answer and its place alone.
await sync(phone);await phone.evaluate(()=>{const c=courses()[0];evidence([c.lessons[0].skills[0]],'recall',true);rememberCourse(c)});await sync(phone);
await laptop.evaluate(()=>{const c=courses()[0];c.at=2;rememberCourse(c);showTab('guided')});await laptop.focus('#courseAnswer');await laptop.keyboard.type('Still typing');
await sync(laptop);await laptop.keyboard.type(' here');
ok('a sync does not interrupt typing',await laptop.evaluate(()=>$('courseAnswer').value==='Still typing here'&&savedCourses()[0].lessons[2].draft==='Still typing here'&&savedCourses()[0].lessons[0].skills[0].history.length===2));

// A card reviewed while an answer is being marked keeps its result.
const H=await laptop.evaluate(async()=>{let go;assessStep=()=>new Promise(r=>go=()=>r({pass:true,feedback:'Good.'}));
 save('prism_spaced_queue',[{id:'k1',courseId:'c1',skillIds:['s1'],kind:'card',scenario:'q',expertKey:'a',st:5,d:5,last:Date.now()-3*DAY,dueAt:0}]);const n=savedCourses()[0].lessons[0].skills[0].history.length;
 document.querySelector('[data-step=check]').click();await new Promise(r=>setTimeout(r,50));const q=queue();reviewCard(q[0],3,0);go();await new Promise(r=>setTimeout(r,300));
 const c=savedCourses()[0];return [c.lessons[0].skills[0].history.length-n,c.lessons[2].skills[0].history?.length,c.lessons[2].passed]});
ok('a review during marking and the mark itself are both kept',JSON.stringify(H)==='[1,1,true]',JSON.stringify(H));

// Removing a lesson carries over, and deleting the course does too.
await laptop.evaluate(()=>{const c=courses()[0];c.lessons.splice(1,1);c.at=1;rememberCourse(c)});await sync(laptop);await sync(phone);
ok('a removed lesson does not come back',await phone.evaluate(()=>savedCourses()[0].lessons.map(u=>u.name).join())==='Lesson 1,Lesson 3');
await sync(laptop);
ok('a backup of the same data shows nothing to merge',await laptop.evaluate(async()=>{const d=asSync(await backupBundle());return compareData(d,structuredClone(d)).length===0}));
await phone.evaluate(()=>{forget(savedCourses());save(courseKey,[])});await sync(phone);await sync(laptop);
ok('a deleted course stays deleted',await laptop.evaluate(()=>savedCourses().length===0));
console.log('errs',errs);await b.close()})();
