// Version 1.10: the prerequisite map. Prerequisites arrive with the search's related-titles call (no extra call), get a
// free 15-second check, can be woven into the lecture as bridges in the same call, added later as a sub-lecture, or studied
// as a full lecture first, with the topic waiting on Today and the prerequisite's questions aimed back at it.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
const RELATED={inside:['Membrane potential'],around:['Neurophysiology'],prereqs:[
 {title:'Electrochemical gradients',discipline:'lifesci',breaks:'Why Na+ rushes in while K+ leaks out makes no sense',depth:'foundation',after:[],gate:{q:'A cell has more K+ inside than out. Channels open. Which way does K+ move?',options:['Out of the cell','Into the cell','Neither way'],answer:0}},
 {title:'Membrane potential',discipline:'lifesci',breaks:'The threshold and resting values have nothing to sit on',depth:'bridge',after:['Electrochemical gradients','Something unlisted'],gate:{q:'Resting potential is about −70 mV. Which side is more negative?',options:['Inside','Outside','Neither'],answer:0}},
 {title:'Chemistry',discipline:'physsci',breaks:'x',depth:'foundation',after:[],gate:null},
 {title:'Action potentials',discipline:'lifesci',breaks:'x',depth:'bridge',after:[],gate:null},
 {title:'Ion channels',discipline:'lifesci',breaks:'Gates opening and closing is the whole mechanism',depth:'bridge',after:['Membrane potential'],gate:{q:'bad gate',options:['Same','Same'],answer:0}}]};
const sec=(h,t,o={})=>({heading:h,teaching:t,sources:[],confidence:'high',check:{question:'q',answer:'a'},move:'m',...o});
const AP={topic_mode:'mechanistic',title:'Action potentials',overview:'o',breadth:[],sections:[sec('Foundation: Membrane potential','A resting cell sits at about −70 mV, inside negative.'),sec('Opening the gates','Na+ rushes in down its electrochemical gradient when voltage-gated channels open.'),sec('Repolarising','K+ channels open and K+ leaves the cell.'),sec('Refractory period','The channels reset.')],
 coreIdeas:[{id:'K1',idea:'Voltage-gated Na+ channels open at threshold.',terms:['threshold']}],keyTerms:[],conflicts:[],debates:[],gaps:[],
 prerequisites:[{concept:'Electrochemical gradients',why:'Ions move down them',breaks:'Section 2 makes no sense',sections:[2],depth:'foundation',essential:true,check:'q',answer:'a'},{concept:'Membrane potential',why:'w',sections:[1,3],depth:'bridge',essential:false,check:'q',answer:'a'}],unlocks:['Synaptic transmission']};
const EG={topic_mode:'mechanistic',title:'Electrochemical gradients',overview:'o',breadth:[],sections:[sec('Concentration','Ions move from high to low concentration.'),sec('Charge','Charge pulls ions too.'),sec('Balance','The Nernst potential balances them.')],
 coreIdeas:[{id:'K1',idea:'Two forces move ions.',terms:['gradient']}],keyTerms:[],conflicts:[],debates:[],gaps:[],prerequisites:[],unlocks:['Neuroscience']};
(async()=>{const b=await chromium.launch();const c=await b.newContext();const calls=[];
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;calls.push(t);
  const o=/file its material under other titles/.test(t)?RELATED:/one short lecture on "Action potentials"/.test(t)?AP:/one short lecture on "Electrochemical gradients"/.test(t)?EG:/(?:^|=== TASK ===\n)Write study cards/.test(t)?{reviewCards:[],flashcards:[]}:{};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message+' @ '+String(x.stack).split('\n').slice(1,3).join(' | ')));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.verify=false;persistAI();setDiscipline('lifesci');$("topic").value='Action potentials';showTab('workbench');setPane('sources')});

// 1. The map comes with the related-titles call.
const c0=calls.length;await p.evaluate(()=>searchRelated('Action potentials',DISCIPLINES.lifesci,'lifesci',()=>{}));
const rel=calls.slice(c0).filter(t=>/file its material under other titles/.test(t));
const M=await p.evaluate(()=>({items:S.preMap.items.map(x=>[x.title,x.depth,x.after.join('+'),!!x.gate])}));
ok('prerequisites arrive in the same related-titles call, asking what breaks without each',rel.length===1&&calls.slice(c0).filter(t=>/prereqs/.test(t)).length===1&&/stops making sense without it/.test(rel[0])&&/never a definition/.test(rel[0]),String(calls.slice(c0).length));
ok('course-sized names and the topic itself are dropped; "after" only points back; broken checks are dropped',JSON.stringify(M.items)==='[["Electrochemical gradients","foundation","",true],["Membrane potential","bridge","Electrochemical gradients",true],["Ion channels","bridge","Membrane potential",false]]',JSON.stringify(M.items));
await p.waitForSelector('#preMapPanel:not([hidden]) .pm-node');
ok('the map shows in Sources before any lecture, with a check on each untested node',(await p.$$('#preMap .pm-node')).length===3&&(await p.$$('#preMap [data-act=pm-test]')).length===2&&/0 of 3 look solid/.test(await p.textContent('#preMap')));
// 2. The free 15-second check.
const ANS=await p.evaluate(()=>Object.fromEntries(S.preMap.items.filter(x=>x.gate).map(x=>[x.title,x.gate.answer])));
const c1=calls.length;await p.click('#preMap [data-act=pm-test][data-t="Electrochemical gradients"]');await p.click('#preMap [data-act=pm-gate][data-t="Electrochemical gradients"][data-j="'+((ANS['Electrochemical gradients']+1)%3)+'"]');
ok('a missed check is marked on the device, with no AI call, and recommends a full lecture for a foundation',calls.length===c1&&await p.evaluate(()=>knownMap()['electrochemical gradients']==='failed')&&/Check missed/.test(await p.textContent('#preMap'))&&/full lecture on it first is recommended/.test(await p.textContent('#toasts'))&&await p.$eval('#preMap [data-act=pm-full][data-t="Electrochemical gradients"]',x=>x.classList.contains('primary')));
await p.click('#preMap [data-act=pm-test][data-t="Membrane potential"]');await p.click('#preMap [data-act=pm-gate][data-t="Membrane potential"][data-j="'+ANS['Membrane potential']+'"]');
ok('a passed check turns the node solid and hides its buttons',/Passed the check/.test(await p.textContent('#preMap'))&&!(await p.$('#preMap [data-act=pm-bridge][data-t="Membrane potential"]')));
// 3. A bridge chosen before the build is woven into the same lecture call.
await p.evaluate(()=>{delete knownMap; const k=load('prism_known',{});delete k['membrane potential'];save('prism_known',k);refreshMaps()});
await p.click('#preMap [data-act=pm-bridge][data-t="Membrane potential"]');
ok('picking a bridge costs nothing yet',await p.evaluate(()=>JSON.stringify(S.bridges))==='["Membrane potential"]');
const c2=calls.length;await p.evaluate(()=>buildLecture('Action potentials',document.createElement('button')));await p.waitForFunction(()=>S.lecture?.topic==='Action potentials'&&!S.cardsJob,null,{timeout:15000});
const lp=calls.slice(c2).find(t=>/one short lecture on "Action potentials"/.test(t));
ok('one lecture call carries the found prerequisites and the bridge',calls.slice(c2).filter(t=>/one short lecture on/.test(t)).length===1&&/Prerequisites already found for this topic: Electrochemical gradients; Membrane potential; Ion channels/.test(lp)&&/Foundation bridges the student asked for/.test(lp)&&/- Membrane potential: without it, The threshold/.test(lp)&&/"breaks":"which part of this lecture/.test(lp));
const L=await p.evaluate(()=>({b:S.lecture.sections.map(x=>!!x.bridge),ai:S.lecture.sections[0].fromAI,conf:S.lecture.sections[0].confidence,pre:(S.lecture.preItems||[]).length,bridges:S.bridges.length,panel:$('preMapPanel').hidden}));
ok('the woven bridge is marked as a bridge from AI knowledge, and the checks travel with the lecture',JSON.stringify(L.b)==='[true,false,false,false]'&&L.ai&&L.conf==='medium'&&L.pre===3&&L.bridges===0&&L.panel,JSON.stringify(L));
await p.evaluate(()=>{setPane('workout');setView('lecture');S.lecKey=null;renderLecture()});const lv=await p.textContent('#lectureView');
ok('the lecture shows the map: prerequisites, the topic with its bridge, and what it leads to',/What Action potentials builds on/.test(lv)&&/With bridges: Membrane potential/.test(lv)&&/Leads to:\s*Synaptic transmission/.test(lv));
ok('"Missing background?" appears under the section that needs an unproven prerequisite, and nowhere else',await p.evaluate(()=>{const d=[...document.querySelectorAll('.missing-bg')];return d.length===1&&d[0].closest('.lec-block').querySelector('h3').textContent.includes('Opening the gates')&&/Electrochemical gradients/.test(d[0].textContent)}));
// 4. A full lecture first: the topic waits, the prerequisite starts fresh, and knows what it's for.
await p.click('.topic-map [data-act=pm-full][data-t="Electrochemical gradients"]');await p.waitForFunction(()=>$('topic').value==='Electrochemical gradients');
const W=await p.evaluate(()=>({w:load('prism_waiting',[]).map(x=>[x.topic,x.waitingOn]),ft:S.forTarget,lec:S.lecture,ret:S.returnKey,d:S.discipline}));
ok('branching saves the topic as waiting and starts the prerequisite like a new search',JSON.stringify(W.w)==='[["Action potentials","Electrochemical gradients"]]'&&W.ft?.parent==='Action potentials'&&W.lec===null&&!!W.ret&&W.d==='lifesci',JSON.stringify(W));
await p.evaluate(()=>showTab('today'));ok('Today says the topic is waiting',/Action potentials is waiting on Electrochemical gradients/.test(await p.textContent('#todayView')));
const c3=calls.length;await p.evaluate(()=>{showTab('workbench');return buildLecture('Electrochemical gradients',document.createElement('button'))});await p.waitForFunction(()=>S.lecture?.topic==='Electrochemical gradients'&&!S.cardsJob,null,{timeout:15000});
const ep=calls.slice(c3).find(t=>/one short lecture on "Electrochemical gradients"/.test(t));
const E=await p.evaluate(()=>({ft:S.lecture.forTarget,down:downstreamOf(S.lecture),line:downstreamLine(S.lecture),after:S.forTarget}));
ok('the prerequisite lecture is told what it is for, and its drills and workouts aim back at it',/prerequisite for "Action potentials"/.test(ep)&&E.ft?.parent==='Action potentials'&&E.down[0]==='Action potentials'&&/Above all, they need it for "Action potentials"/.test(E.line)&&E.after===null,JSON.stringify(E));
await p.evaluate(()=>showTab('today'));ok('once studied, Today offers to go back',/Back to Action potentials/.test(await p.textContent('#todayView')));
await p.click('summary:has-text("More study tools")');await p.click('[data-act=wait-resume]');await p.waitForFunction(()=>S.lecture?.topic==='Action potentials',null,{timeout:8000});
ok('going back reopens the waiting topic, bridge and all, and clears it from Today',await p.evaluate(()=>S.lecture.sections[0].bridge&&load('prism_waiting',[])[0].done&&!waitingPlan().length));
// 5. Credit both ways, and the drill's pointer.
const I=await p.evaluate(()=>{const before=prereqStatus(findItem(S.lecture,'Ion channels')).s;const n=implyPrereqs('Action potentials');return {before,n,after:prereqStatus(findItem(S.lecture,'Ion channels')).label,eg:prereqStatus(findItem(S.lecture,'Electrochemical gradients')).label}});
ok('passing the topic implies untested prerequisites, never overriding a missed check',I.before==='untested'&&I.n>=1&&I.after==='Implied by your progress'&&I.eg==='Check missed',JSON.stringify(I));
const P=await p.evaluate(()=>{const k=load('prism_known',{});delete k['electrochemical gradients'];save('prism_known',k);const it=prereqBehind(S.lecture,2);return {t:it?.title,k:load('prism_known',{})['electrochemical gradients'],none:prereqBehind(S.lecture,4)}});
ok('a drill answer that fails all the way down points at the prerequisite behind its section',P.t==='Electrochemical gradients'&&P.k==='suspect'&&P.none===null,JSON.stringify(P));
// 6. A sub-lecture added after the build never hides the rest of the lecture.
const S1=await p.evaluate(()=>{const l=S.lecture;l.sections.push({heading:'Foundation: Ion channels',teaching:'t',sources:[],bridge:true,noGate:true,added:'x1',check:{question:'q',answer:'a'}});l.sections.forEach((x,i)=>{if(i<4)x.checkResult='got'});S.ai.gate=true;return {order:secOrder(l)[0],gate:gateAt(l)}});
ok('a later sub-lecture shows first, keeps its index, and never gates',S1.order===4&&S1.gate===Infinity,JSON.stringify(S1));
// 7. Sync keeps waiting topics from both devices.
const SY=await p.evaluate(()=>mergeData({prism_waiting:[{id:'a',topic:'A',waitingOn:'B',at:1}]},{prism_waiting:[{id:'b',topic:'C',waitingOn:'D',at:2}]}).prism_waiting.map(x=>x.id).sort().join(''));
const BF=await p.evaluate(async()=>{const old=S.lecture;S.lecture={...old,topic:'Old unrelated topic',id:'old'};$('topic').value='Nernst equation';S.preMap={topic:norm('Nernst equation'),items:[{title:'Logarithms',depth:'bridge',after:[],sections:[]}]};const w0=load('prism_waiting',[]).length;
 const real=window.startTopic;window.startTopic=async()=>{};branchFull(findItem(null,'Logarithms'));window.startTopic=real;const w=load('prism_waiting',[])[0];S.lecture=old;return [w.topic,w.waitingOn,load('prism_waiting',[]).length-w0]});
ok('branching from the Sources map waits on the typed topic, not an older lecture still open',JSON.stringify(BF)==='["Nernst equation","Logarithms",1]',JSON.stringify(BF));
const QA=await p.evaluate(()=>{const l={topic:'T',prerequisites:[{concept:'Alpha',breaks:'Section 2',sections:[2]},{concept:'Beta',breaks:'The whole second half about channels opening makes no sense',sections:[3]}],preItems:[{title:'Alpha',breaks:'Why ions move at all is a mystery',depth:'bridge',after:[],gate:null},{title:'Beta',breaks:'short',depth:'bridge',after:[],gate:null}]};
 const m=mapItems(l);save('prism_waiting',[{id:'w1',topic:'Back topic',waitingOn:'Alpha',at:1}]);const n=clearWaiting('Back topic');return {a:m[0].breaks,b:m[1].breaks,n,left:waitingPlan().length}});
ok('a terse "Section 2" never hides the fuller explanation; any route back clears Today',QA.a==='Why ions move at all is a mystery'&&/whole second half/.test(QA.b)&&QA.n===1&&QA.left===0,JSON.stringify(QA));
ok('waiting topics sync',SY==='ab'&&await p.evaluate(()=>SYNC_KEYS.includes('prism_waiting')));
await p.setViewportSize({width:380,height:800});await p.evaluate(()=>{S.lecKey=null;renderLecture()});ok('the map fits a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
await p.addStyleTag({content:'*{letter-spacing:.06em!important}'});ok('and still fits with wider text',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
console.log('errs',errs);await b.close()})();
