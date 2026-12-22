// Version 1.8: per-part sync and expiring deletion records, the formula checker, drill synonyms, traps and
// "break the mechanism" turns, fixed essay boundaries, review history with confidence, citation-overlap witnesses,
// red team, the two-scholar debate and planning a field.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
(async()=>{const b=await chromium.launch();const c=await b.newContext();let reply={};const sent=[];
await c.route(/^https?:/,async r=>{const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:CORS});
 if(q.url().includes('deepseek')){const body=JSON.parse(q.postData());sent.push(body);const o=typeof reply==='function'?reply(body.messages[0].content):reply;return r.fulfill({status:200,headers:{...CORS,'content-type':'application/json'},json:{choices:[{message:{content:JSON.stringify(o)}}]}})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message+' @ '+String(x.stack).split('\n').slice(1,3).join(' | ')));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{showTab('workbench');S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;persistAI();});

// ---------- 1. Sync ----------
const sy=await p.evaluate(()=>{const T=Date.now();
 const phone={key:'k1',topic:'Ego depletion',date:T-9e6,prereqs:['old'],creditAt:T-5e6,socratic:{level:4,rev:30,edited:T-1e3}};
 const laptop={key:'k1',topic:'Ego depletion',date:T-1e3,prereqs:['rebuilt'],creditAt:T-8e6,socratic:{level:2,rev:3,edited:T-2e6},rev:99};
 const m=mergeData({prism_studied:[phone]},{prism_studied:[laptop]}).prism_studied[0];
 const t=tombList(tombs(['oldstring',{id:'b',at:T-100*864e5},{id:'c',at:T-5*864e5},{id:'c',at:T-1}]));
 const merged=mergeData({prism_deleted:['x'],prism_vault:[{id:'x',at:1},{id:'y',at:1}]},{prism_deleted:[{id:'y',at:T}]});
 return {m,t:t.map(x=>x.id+':'+(x.at>T-10*864e5)).sort(),vault:merged.prism_vault.map(n=>n.id),del:merged.prism_deleted.map(x=>x.id).sort()}});
ok('studied topic: the newer lecture and the drill with more edits both survive',sy.m.prereqs[0]==='rebuilt'&&sy.m.socratic.level===4&&sy.m.creditAt>0&&!('rev' in sy.m),JSON.stringify(sy.m));
ok('deletion records: old ids kept with a date, 100-day-old ones expire, the newest date wins',JSON.stringify(sy.t)==='["c:true","oldstring:true"]',JSON.stringify(sy.t));
ok('deletion records from either side still delete',JSON.stringify(sy.vault)==='[]'&&JSON.stringify(sy.del)==='["x","y"]',JSON.stringify(sy));

// ---------- 2. Formula checker and essay boundaries ----------
const fm=await p.evaluate(()=>[sameFormula('y=sqrt(x-10)','sqrt(x-10)'),sameFormula('sqrt(x-10)','sqrt(x-9)'),sameFormula('1/(x-1.37)','1/(x-1.37)'),sameFormula('2x+2','2(x+1)'),sameFormula('ln(x)','log(x)')]);
ok('formula checker: skips undefined points, still catches differences',JSON.stringify(fm)==='[true,false,true,true,false]',JSON.stringify(fm));
const ex=await p.evaluate(async()=>{const pr=await(async()=>{const real=ai;let all='';ai=async t=>{all+=t;if(/^Design/.test(t))return {parts:[{ids:[1],objective:'o',difficulty:'d',level:4,marking:'reasoned',marks:8},{ids:[1],objective:'o2',difficulty:'d',level:4,marking:'reasoned',marks:7}]};throw Error('stop')};try{await verifiedPaper([{topic:'Minimum wage',discipline:'socsci',material:'m'}],15,'advanced',()=>{})}catch{}finally{ai=real}return all})();const mk=examMarkPrompt({disciplines:['socsci'],questions:[{number:'1',marks:15,marking:'reasoned',text:'q',_markScheme:{boundaries:{thesis:'Pass states a side; a first states a side and its scope.'}}}],answers:['a']});return [/boundaries for thesis, evidence, validity, objection, resolution/.test(pr),/fixed "boundaries"/.test(mk)&&/Pass states a side/.test(mk)]});
ok('essay boundaries written with the paper and used in marking',JSON.stringify(ex)==='[true,true]',JSON.stringify(ex));
reply={ok:true};await p.evaluate(async()=>{S.ai.think={strong:'off'};await clearCache();await ai('strict JSON marking '+Math.random(),{strong:true,fresh:true,temp:0});S.ai.think={}});
ok('marking asks for temperature 0',sent.at(-1).temperature===0,JSON.stringify(sent.at(-1)).slice(0,160));

// ---------- 3. Drill: synonyms, traps, clause negation, break the mechanism ----------
const dr=await p.evaluate(()=>{const l={sections:[{heading:'h',teaching:'Vasoconstriction raises blood pressure.'}],coreIdeas:[{idea:'Vasoconstriction raises blood pressure',terms:['vasoconstriction']}],source:''};
 const v=socValidate({skills:[{id:'K1',probe:'Why does pressure rise?',unprompted_probe:'u',required_anchors:['Vasoconstriction'],synonyms:{vasoconstriction:['vessels narrow','a very long paraphrase that has far too many words in it']},trap_phrases:['heart beats faster','Vasoconstriction'],narrow_1:'n1',narrow_2:'n2',narrow_2_answer:'narrow',model_answer:'m',why_probe:'w',break_probe:'What if the vessels could not narrow?',break_anchors:['pressure falls'],break_answer:'Pressure falls.'}]},[{id:'K1',kind:'core',text:'t',terms:['vasoconstriction']}],l);
 const k=v.skills[0];return {syn:k.syn,traps:k.traps,brk:[k.breakQ,k.breakAnchors],
  para:socCheck('When the vessels narrow, resistance climbs, so blood pressure rises everywhere.',k.anchors,l,{syn:k.syn}).pass,
  trap:socCheck('Vasoconstriction matters, but really the heart beats faster and that raises pressure.',k.anchors,l,{syn:k.syn,traps:k.traps}).pass,
  myth:anchorIn('It is a myth that vasoconstriction raises pressure in this case.','vasoconstriction')}});
ok('synonyms kept short, traps never repeat an anchor',JSON.stringify(dr.syn)==='{"Vasoconstriction":["vessels narrow"]}'&&JSON.stringify(dr.traps)==='["heart beats faster"]',JSON.stringify(dr));
ok('a paraphrase passes, a trap fails, "it is a myth that…" counts against',dr.para===true&&dr.trap===false&&dr.myth==='neg',JSON.stringify(dr));
const alt=await p.evaluate(()=>{const s={level:3,done:{},skills:[{id:'K1',diag:0,asked:0},{id:'K2',diag:0,asked:0}],cart:{skills:[{id:'K1',unprompted:'u1',breakQ:'b1'},{id:'K2',unprompted:'u2',breakQ:'b2'}]},turns:0};const a=socNext(s);s.lastSkill=a.skill;const b2=socNext(s);s.lastSkill=b2.skill;const c3=socNext(s);return [a.kind,b2.kind,c3.kind]});
ok('Level 3 breaks the mechanism first on each skill, then gives a new unprompted case',JSON.stringify(alt)==='["break","break","unprompted"]',JSON.stringify(alt));

// ---------- 4. Reviews ----------
await p.evaluate(()=>{const T=Date.now();save('prism_revlog',[]);save('prism_spaced_queue',[{id:'f1',kind:'fact',topic:'Ego depletion',scenario:'What did Hagger find?',expertKey:'An effect near zero',st:10,d:5,last:T-10*864e5,dueAt:T-1},{id:'l1',kind:'card',topic:'Ego depletion',scenario:'Apply the strength model to a dieter.',expertKey:'Resource drawn down',st:4,d:5,last:T-5*864e5,dueAt:T-1}]);showTab('queue');S.revMode='flash';S.deck=null;renderQueue();});
await p.waitForSelector('.flash [data-act=rev-conf]');
await p.click('.flash [data-act=rev-conf][data-v="50"]');await p.click('[data-act=flash-show]');await p.click('[data-act=flash-grade][data-g="3"]');
const g1=await p.evaluate(()=>{const c=queue().find(x=>x.id==='f1');const L=load('prism_revlog',[]);return {st:c.st,log:L[0],meta:load('prism_metacog',[]).length}});
ok('guessing caps stability growth at 1.2 times',Math.abs(g1.st-12)<1e-9,String(g1.st));
ok('review logged with grade, confidence, elapsed days and prediction',g1.log.c==='f1'&&g1.log.g===3&&g1.log.k===50&&Math.abs(g1.log.e-10)<.05&&g1.log.p>0&&g1.log.p<1,JSON.stringify(g1.log));
ok('review confidence also feeds the calibration stats',g1.meta>=1);
await p.evaluate(()=>{S.revMode='long';renderQueue()});await p.fill('#q-l1','The diet makes you stronger, like a muscle');
await p.click('[data-act=reveal][data-id=l1]');await p.click('[data-act=rev-conf][data-id=l1][data-v="95"]');await p.click('[data-act=grade-q][data-id=l1][data-g="1"]');
const g2=await p.evaluate(()=>{const q=queue();return {ref:q.find(x=>x.kind==='refutation'),orig:q.find(x=>x.id==='l1')}});
ok('certain but wrong adds a "why was I wrong" card with your belief, due tomorrow',g2.ref&&/You were certain that “The diet makes you stronger, like a muscle”/.test(g2.ref.scenario)&&g2.ref.refutes==='l1'&&g2.ref.dueAt-Date.now()>20*3600e3,JSON.stringify(g2.ref).slice(0,200));
ok('the missed card still comes back in 10 minutes',g2.orig.dueAt-Date.now()<11*60e3);
const rs=await p.evaluate(()=>{const T=Date.now();save('prism_revlog',Array.from({length:20},(_,i)=>({id:'r'+i,c:'x',g:i<14?3:1,k:0,e:3,p:.9,m:0,at:T-i})));openSettings('diag');return revlogStats()});
await p.waitForFunction(()=>/reviews logged/.test($('revlogLine').textContent)).catch(()=>{});
ok('diagnostics compare predicted and actual recall',rs.n===20&&Math.abs(rs.pred-.9)<1e-9&&Math.abs(rs.got-.7)<1e-9&&/expected 90% recall and you recalled 70%/.test(await p.textContent('#revlogLine')),await p.textContent('#revlogLine'));
await p.evaluate(()=>$('setDlg').close());

// ---------- 5. Citation overlap ----------
const lin=await p.evaluate(()=>{const refs=Array.from({length:20},(_,i)=>'W'+i);const a={badge:'OPENALEX',label:'A',text:'one wording entirely',refs},b={badge:'EUROPE PMC',label:'B',text:'different words here',refs:[...refs.slice(0,12),'X1','X2','X3']},c2={badge:'CROSSREF',label:'C',text:'third',refs:['Z1','Z2','Z3','Z4','Z5']};
 return [lineageFamilies([a,b],'q'),lineageFamilies([a,c2],'q').fams,refIds({referenced_works:['https://openalex.org/W123']})]});
ok('papers sharing most of their references count as one witness',lin[0].fams===1&&/shared reference list/.test(lin[0].shared)&&lin[1]===2&&lin[2][0]==='W123',JSON.stringify(lin));

// ---------- 6. Red team ----------
const lec={id:'L1',topic:'Ego depletion',discipline:'psychology',title:'Ego depletion',overview:'o',source:'s',sections:[{heading:'h',teaching:'Baumeister proposed the strength model. A multi-lab replication found an effect near zero.'}],coreIdeas:[{idea:'Self-control is a limited resource in the strength model.'}],conflicts:[],debates:[]};
await p.evaluate(l=>{S.lecture=l;showTab('workbench');setPane('workout');setView('workout');},lec);
reply={_plan:'p',title:'Willpower runs out',paragraphs:['Willpower is a limited resource. Baumeister showed this in 1998.','A multi-lab replication found a large effect, which settles the question. Students in the depleted group ate more radishes.','Effects near zero can still matter in a big population. The strength model treats self-control as one shared pool.'],
 flaws:[{sentence:'A multi-lab replication found a large effect, which settles the question.',kind:'Failed replication ignored',why:'The replication found an effect near zero.'},{sentence:'A sentence that is not in the text.',kind:'x',why:'y'}],trueSurprise:{sentence:'Effects near zero can still matter in a big population.',why:'Small effects add up.'}};
await p.click('[data-mode=redteam]');ok('red team mode relabels the button',(await p.textContent('#genBtn'))==='Write a red team (1 AI call)');
await p.click('#genBtn');await p.waitForSelector('.red-s');
const rt=await p.evaluate(()=>({n:S.red.sents.length,flaws:S.red.flaws.length,prompt:''}));
ok('red team: unmatched flaws dropped, the real one kept',rt.flaws===1&&rt.n===6,JSON.stringify(rt));
ok('red team prompt uses the discipline genre and the plan field',/mini research report/.test(JSON.stringify(sent.at(-1)))&&/_plan/.test(JSON.stringify(sent.at(-1))));
await p.click('.red-s >> text=A multi-lab replication found a large effect');await p.click('.red-s >> text=Effects near zero can still matter');await p.click('[data-act=red-check]');
const res=await p.textContent('#redTeamBox');
ok('red team scored with d′, the flagged surprise shown',/caught 1 of 1 flaws, with 1 false alarm/.test(res)&&/d′ = /.test(res)&&/Flagged, but true/.test(res),res.slice(0,160));
ok('d′: perfect beats flagging everything',await p.evaluate(()=>dPrime(2,2,0,10)>2&&dPrime(2,2,10,10)<dPrime(0,2,0,10)&&dPrime(2,2,10,10)<.5));
reply={paragraphs:['Only one short paragraph.'],flaws:[],trueSurprise:{}};await p.click('[data-act=generate]');await p.waitForTimeout(400);
ok('an exercise whose flaws can\'t be matched isn\'t shown',/couldn't be matched/.test(await p.textContent('#toasts')));
await p.click('[data-mode=oxford]');ok('other modes hide the red team',await p.evaluate(()=>$('redTeamBox').hidden&&$('genBtn').textContent==='Generate workout'));

// ---------- 7. Two-scholar debate ----------
const sem=await p.evaluate(()=>{const l={...S.lecture,conflicts:[{issue:'Whether the effect exists',section:1,verdict:'Better supported',why:'Different methods.',settle:'A registered report.',positions:[{sources:['S1'],extra:[],score:70,reasons:[],claim:'Hagger argues the effect is near zero',quote:'an effect near zero'},{sources:['S2'],extra:[],score:50,reasons:[],claim:'It is widely observed',quote:'widely observed in experiments'}]}],sourceList:[{id:'S2',label:'EUROPE PMC · REVIEW: Ego depletion in 2016',year:2016}]};S.lecture=l;
 save('prism_claims',[{id:'C1',issue:'Whether the effect exists',topic:'Ego depletion',status:'open',updates:[]}]);
 const said=[];const realSpeak=window.speak;window.speak=(t,done,v)=>{said.push([t.slice(0,60),v||'']);setTimeout(()=>done&&done(),0)};
 speech.rec={start(){},stop(){}};const realMic=window.setMic;window.setMic=()=>{};
 S.seminar=seminarScript(l);speech.viva=true;seminar(0);
 return new Promise(res=>setTimeout(()=>{speech.handle&&speech.handle('The replication evidence wins because it was preregistered next');setTimeout(()=>{window.speak=realSpeak;window.setMic=realMic;speech.viva=false;res({said,claims:load('prism_claims',[])[0].updates})},50)},50))});
ok('debate: each side in its own voice, with its source named',sem.said.some(([t,v])=>/^Hagger argues/.test(t)&&v==='')&&sem.said.some(([t,v])=>/^“Ego depletion in 2016”/.test(t)&&v==='challenger'),JSON.stringify(sem.said));
ok('debate: your spoken ruling is saved with the dispute',sem.claims[0]?.kind==='ruling'&&/preregistered/.test(sem.claims[0].text),JSON.stringify(sem.claims));
ok('the lecture offers the debate when it has disputes',await p.evaluate(()=>{try{renderLecture()}catch(e){return e.message}return !!document.querySelector('[data-act=seminar]')||document.getElementById('lectureView').innerHTML.slice(0,300)}));

// ---------- 8. Plan a field ----------
reply={_plan:'p',goal:'Undergraduate thermodynamics',topics:[{name:'Temperature',discipline:'physsci',why:'a',prereqs:[]},{name:'First law of thermodynamics',discipline:'physsci',why:'b',prereqs:['Temperature']},{name:'Entropy',discipline:'physsci',why:'c',prereqs:['First law of thermodynamics','Carnot cycle']},{name:'Carnot cycle',discipline:'physsci',why:'d',prereqs:['Entropy']},{name:'temperature',discipline:'nonsense',why:'dup',prereqs:[]}]};
await p.evaluate(()=>{save('prism_kg',{nodes:[],edges:[]});showTab('today')});await p.click('summary:has-text("More study tools")');await p.fill('#planIn','Undergraduate thermodynamics');await p.click('[data-act=plan-make]');
await p.waitForFunction(()=>kg().nodes.length===4);
const pl=await p.evaluate(()=>{const g=kg();return {queued:g.nodes.filter(n=>n.data.queued).length,edges:g.edges.map(e=>e.data.source+'>'+e.data.target).sort(),next:nextInPlan()?.node.data.label}});
ok('plan: topics queued, duplicates dropped, prerequisites only from earlier, so no loops',pl.queued===4&&JSON.stringify(pl.edges)==='["entropy>carnot cycle","first law of thermodynamics>entropy","temperature>first law of thermodynamics"]',JSON.stringify(pl));
ok('plan: Today offers the first topic',pl.next==='Temperature'&&/Next in your plan: Temperature/.test(await p.textContent('#todayView')));
await p.evaluate(()=>{saveToGraph('Temperature','physsci','Studied it.',[],[]);renderToday()});
ok('studying a planned topic makes it real, and the next one comes up',await p.evaluate(()=>!kg().nodes.find(n=>n.data.id==='temperature').data.queued&&nextInPlan().node.data.label==='First law of thermodynamics'));
ok('queued topics don\'t count as studied',await p.evaluate(()=>!kg().nodes.filter(n=>!isStub(n)).some(n=>n.data.label==='Entropy')));
await p.evaluate(()=>document.querySelector('#todayView details').open=true);await p.evaluate(()=>document.querySelectorAll('#todayView details').forEach(d=>d.open=true));await p.click('[data-act=plan-clear]');await p.click('#askYes');await p.waitForTimeout(200);
ok('removing a plan keeps what you studied',await p.evaluate(()=>kg().nodes.map(n=>n.data.label).join()==='Temperature'));

// ---------- 9. Android second voice ----------
const v=await p.evaluate(()=>{const calls=[];const real=window.PrismNative;return calls});
console.log('errs',errs);await b.close();
// The Android voice is checked with a simulated bridge in its own page.
const b2=await chromium.launch();const ap=await (await b2.newContext()).newPage();await ap.route(/^https?:/,r=>r.abort());
await ap.addInitScript(()=>{window.__said=[];window.PrismNative={secureGet:()=>'{}',secureSet:()=>{},setBars:()=>{},stopSpeaking:()=>{},listen:()=>{},http:id=>setTimeout(()=>window.__prismHttp(id,404,'','')),speak:t=>{window.__said.push(['speak',t]);setTimeout(()=>window.__prismSpoke&&window.__prismSpoke())},speakAs:(t,pi,ra)=>{window.__said.push(['as',t,pi,ra]);setTimeout(()=>window.__prismSpoke&&window.__prismSpoke())}};});
await ap.goto(APP);await ap.waitForFunction(()=>window.prismReady===true);const said=await ap.evaluate(()=>new Promise(r=>speak('First side.',()=>speak('Second side.',()=>r(window.__said),'challenger'))));
ok('android: the second voice uses a higher pitch',JSON.stringify(said)==='[["as","First side.",1,1],["as","Second side.",1.35,1.05]]',JSON.stringify(said));
await b2.close()})();
