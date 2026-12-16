// Version 2.0: diagrams drawn from a checked spec in the lecture call, a perturbation tool with predictions, source figures placed
// beside sections, diagram links as review cards, a calm reading surface with one mark per section, unit, count and direction
// checks for free, worked examples in every topic mode, a red-team score pooled over 10 passages, and no workout lockout.
const APP=require('./_app');const {chromium,devices}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const SRC='[S1 · STATPEARLS / NCBI BOOKSHELF: Loop diuretics]\nLoop diuretics inhibit NKCC2 in the thick ascending limb of the loop of Henle. NKCC2 drives sodium reabsorption in the thick ascending limb, so blocking it raises urine sodium. Sodium reabsorption in the thick ascending limb builds the medullary gradient. The medullary gradient drives water reabsorption in the collecting duct. Plasma volume falls when sodium is lost in the urine. Low plasma volume activates the renin-angiotensin-aldosterone system. Aldosterone increases ENaC expression in the collecting duct over several hours. The usual oral dose acts within 60 minutes, and the reflex response appears in 0.45 s.\n\n====\n\n[S2 · WIKIPEDIA · OVERVIEW: Furosemide]\nFurosemide is a loop diuretic that blocks NKCC2. Glycolysis yields a net gain of two ATP per glucose.';
const diagram={kind:'causal',title:'What a loop diuretic sets off',nodes:[{id:'d',label:'Loop diuretic'},{id:'n',label:'NKCC2'},{id:'r',label:'Sodium reabsorption'},{id:'u',label:'Urine sodium'},{id:'g',label:'Medullary gradient'},{id:'v',label:'Plasma volume'},{id:'a',label:'Aldosterone'},{id:'z',label:'Unconnected box'}],
 edges:[{from:'d',to:'n',sign:'-',label:'inhibits'},{from:'n',to:'r',sign:'+'},{from:'r',to:'u',sign:'-'},{from:'r',to:'g',sign:'+'},{from:'u',to:'v',sign:'-'},{from:'v',to:'a',sign:'-'},{from:'a',to:'r',sign:'+',label:'feedback'}]};
const lec={topic_mode:'mechanistic',title:'Loop diuretics',overview:'Loop diuretics block one transporter, and the body pushes back.',breadth:[{angle:'Transport',why:'w'}],
 sections:[{heading:'The NKCC2 transporter',teaching:'Loop diuretics inhibit NKCC2 in the thick ascending limb. Blocking it raises urine sodium, and the reflex response appears in 450 ms.',sources:['S1','S2'],confidence:'high',check:{question:'q',answer:'a'},move:'predict urine sodium when NKCC2 is blocked',worked:{input:'Block NKCC2 with furosemide',steps:'NKCC2 ↓ → sodium reabsorption ↓ → urine sodium ↑',output:'More sodium in the urine'},diagram},
  {heading:'The medullary gradient',teaching:'Sodium reabsorption in the thick ascending limb builds the medullary gradient. Glycolysis yields a net gain of 12 ATP per glucose.',sources:['S1'],confidence:'high',check:{question:'q',answer:'a'}},
  {heading:'Compensation',teaching:'Low plasma volume inhibits the renin-angiotensin-aldosterone system. Aldosterone increases ENaC expression in the collecting duct over several hours.',sources:['S1'],confidence:'high',check:{question:'q',answer:'a'}}],
 coreIdeas:[{id:'K1',idea:'Blocking NKCC2 raises urine sodium.',terms:['NKCC2']}],keyTerms:[{term:'NKCC2',meaning:'sodium-potassium-chloride cotransporter'},{term:'ENaC',meaning:'epithelial sodium channel'}],conflicts:[],debates:[],gaps:[],mustRemember:[],prerequisites:[],unlocks:[],claimUpdates:[]};
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const prompts=[];
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const t=JSON.parse(r.request().postData()).messages[0].content;prompts.push(t);const o=/lecturer preparing/.test(t)?lec:/(?:^|=== TASK ===\n)Draw one diagram/.test(t)?{diagram:{kind:'process',title:'Building the gradient',nodes:[{id:'a',label:'Thick ascending limb'},{id:'b',label:'Sodium reabsorption'},{id:'c',label:'Medullary gradient'},{id:'d',label:'Water reabsorption'}],edges:[{from:'a',to:'b'},{from:'b',to:'c'},{from:'c',to:'d'},{from:'a',to:'c'}]}}:/strict fact-checker/.test(t)?{total:4,problems:[]}:/(?:^|=== TASK ===\n)Write study cards/.test(t)?{reviewCards:[],flashcards:[]}:{};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 if(u.includes('upload.wikimedia.org'))return r.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#9cf"/><text x="20" y="100">Nephron</text></svg>'});
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(SRC=>{showTab('workbench');S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.depth=1;S.ai.splitCards=false;persistAI();renderAIQuick();setDiscipline('lifesci');$('topic').value='Loop diuretics';
 S.cards=[{id:'a',checked:true,badge:'STATPEARLS / NCBI BOOKSHELF',title:'Loop diuretics',text:SRC.split('\n\n====\n\n')[0].replace(/^\[[^\]]+\]\n/,'')},{id:'b',checked:true,badge:'WIKIPEDIA · OVERVIEW',title:'Furosemide',text:SRC.split('\n\n====\n\n')[1].replace(/^\[[^\]]+\]\n/,'')}];
 S.visuals=[{type:'image',url:'https://upload.wikimedia.org/nephron.svg',title:'Loop of Henle thick ascending limb diagram',from:'Wikipedia',pins:[]},{type:'image',url:'https://upload.wikimedia.org/flag.svg',title:'Flag of Germany',from:'Wikipedia',pins:[]},{type:'image',url:'https://upload.wikimedia.org/portrait.jpg',title:'Portrait of a physiologist',from:'Wikipedia',pins:[]}];renderCards()},SRC);

// 1. The free diagram checks, on their own.
const V=await p.evaluate(({diagram,SRC})=>{const hay='Loop diuretic NKCC2 sodium reabsorption urine sodium medullary gradient plasma volume aldosterone '+SRC,g=checkDiagram(diagram,hay,SRC);
 const big={kind:'causal',nodes:Array.from({length:16},(_,i)=>({id:'n'+i,label:'NKCC2 '+i})),edges:Array.from({length:15},(_,i)=>({from:'n'+i,to:'n'+(i+1),sign:'+'}))};
 const chain={kind:'causal',nodes:[{id:'a',label:'NKCC2'},{id:'b',label:'Sodium reabsorption'},{id:'c',label:'Urine sodium'}],edges:[{from:'a',to:'b',sign:'+'},{from:'b',to:'c',sign:'-'}]};
 const loopArg={kind:'argument',nodes:[{id:'a',label:'NKCC2',role:'premise'},{id:'b',label:'Urine sodium',role:'premise'},{id:'c',label:'Plasma volume',role:'conclusion'}],edges:[{from:'a',to:'b',sign:'+'},{from:'b',to:'c',sign:'+'},{from:'c',to:'a',sign:'+'}]};
 const made={kind:'causal',nodes:[{id:'a',label:'Quantum flux'},{id:'b',label:'Zorblax pump'},{id:'c',label:'Glimmer field'},{id:'d',label:'NKCC2'}],edges:[{from:'a',to:'b',sign:'+'},{from:'b',to:'c',sign:'+'},{from:'c',to:'d',sign:'+'}]};
 const flipped={kind:'causal',nodes:[{id:'d',label:'Loop diuretic'},{id:'n',label:'NKCC2'},{id:'a',label:'Aldosterone'},{id:'e',label:'ENaC expression'},{id:'r',label:'Sodium reabsorption'}],edges:[{from:'d',to:'n',sign:'+'},{from:'a',to:'e',sign:'-'},{from:'n',to:'r',sign:'+'}]};
 const one={kind:'causal',nodes:flipped.nodes,edges:[{from:'d',to:'n',sign:'+'},{from:'a',to:'e',sign:'+'},{from:'n',to:'r',sign:'+'}]};
 const o1=checkDiagram(one,hay,SRC);
 return {ok:g.ok,nodes:g.d?.nodes.length,orphan:!g.d?.nodes.some(n=>n.id==='z'),checks:g.d?.edges.map(e=>e.check||'').join(','),big:checkDiagram(big,hay).why,chain:checkDiagram(chain,hay).why,loop:checkDiagram(loopArg,hay).why,made:checkDiagram(made,hay).why,flipped:checkDiagram(flipped,hay,SRC).why,one:[o1.ok,o1.d?.edges.map(e=>e.check||'-').join(',')]}},{diagram,SRC});
ok('a good causal diagram passes, loose boxes dropped, links checked against the sources',V.ok&&V.nodes===7&&V.orphan&&/^ok,/.test(V.checks),JSON.stringify(V));
ok('too big, a three-box chain, a looping argument and invented labels are all refused',/too big/.test(V.big)&&/three boxes/.test(V.chain)&&/loop/.test(V.loop)&&/aren't named/.test(V.made),JSON.stringify([V.big,V.chain,V.loop,V.made]));
ok('two links pointing the wrong way refuse the diagram; one is drawn and marked',/opposite way/.test(V.flipped)&&V.one[0]===true&&/clash/.test(V.one[1]),JSON.stringify([V.flipped,V.one]));

// 2. The lecture call asks for diagrams and worked examples in every mode, and the build checks and places them.
await p.click('#lecBtn');await p.waitForSelector('.lec .dg-svg',{timeout:10000});
const lp=prompts.find(t=>/lecturer preparing/.test(t))||'';
ok('lecture prompt asks for diagrams with signed links, and worked examples in every mode',/"diagram":\{"kind":"causal, process or argument"/.test(lp)&&/never draw a plain chain of three boxes/.test(lp)&&/mechanistic: change one part/.test(lp)&&/discursive: one short argument/.test(lp)&&!/For the other modes, leave "worked"/.test(lp));
const D=await p.evaluate(()=>({n:document.querySelectorAll('#dg-0 .dg-node').length,e:document.querySelectorAll('#dg-0 .dg-e').length,bars:document.querySelectorAll('#dg-0 .dg-bar').length,heads:document.querySelectorAll('#dg-0 .dg-head').length,loop:!!S.lecture.sections[0].diagram,label:$('dg-0').querySelector('svg').getAttribute('aria-label'),chip:$('dg-0').querySelector('.chip').textContent,fig:S.lecture.sections.map(x=>x.figure?.title||''),figShown:document.querySelectorAll('.lec-fig img').length,worked:$('lectureView').textContent.includes('Change')&&$('lectureView').textContent.includes('Outcome')}));
ok('the diagram is drawn: 7 boxes, 7 links, bars for lowers and arrows for raises, described for screen readers',D.n===7&&D.e===7&&D.bars===4&&D.heads===3&&/Loop diuretic lowers NKCC2/.test(D.label)&&/Checked against your sources/.test(D.chip),JSON.stringify(D));
ok('a source figure is placed beside the section it shows, and flags and portraits are not',D.fig.filter(Boolean).length===1&&/Loop of Henle/.test(D.fig.join())&&D.figShown===1,JSON.stringify(D.fig));
ok('a mechanism lecture labels its worked example as change, chain and outcome',D.worked);

// 3. Perturb: block NKCC2, predict, check. The answer follows the signs, and a feedback loop that pulls both ways is "depends".
await p.click('#dg-0 .dg-node[data-n="n"]');await p.waitForSelector('#ko-0 [data-act=dg-guess]');
const rows=await p.$$eval('#ko-0 .wg-row > span',x=>x.map(e=>e.textContent));
ok('blocking NKCC2 asks for a prediction on everything downstream',JSON.stringify(rows)===JSON.stringify(['Sodium reabsorption','Urine sodium','Medullary gradient','Plasma volume','Aldosterone']),JSON.stringify(rows));
const truth=await p.evaluate(()=>{const d=S.lecture.sections[0].diagram,fx=knockEffects(d,'n',-1);return [fx.order.map(id=>[id,fx.effect(id)]),[...fx.offset]]});
ok('the first effects follow the signed links, and the aldosterone loop is compensation, not a reversal',JSON.stringify(truth)==='[[["r",-1],["u",1],["g",-1],["v",-1],["a",1]],["r"]]',JSON.stringify(truth));
for(const [n,v] of [['r','-1'],['u','1'],['g','1'],['v','-1'],['a','1']]) await p.click(`#ko-0 [data-act=dg-guess][data-n="${n}"][data-v="${v}"]`);
await p.click('#ko-0 [data-act=dg-check]');await p.waitForSelector('#dg-0 .dg-badge.up');
const K=await p.evaluate(()=>({txt:$('ko-0').textContent,up:document.querySelectorAll('#dg-0 .dg-badge.up').length,down:document.querySelectorAll('#dg-0 .dg-badge.down').length,no:document.querySelectorAll('#ko-0 .wg-row.no').length}));
ok('your predictions are marked, and the diagram shows the answer with the compensation',/You predicted 4 of 5 right/.test(K.txt)&&/feedback pushes it back part of the way/.test(K.txt)&&K.up===2&&K.down===3&&K.no===1,JSON.stringify(K));
const mixed=await p.evaluate(()=>{const d={kind:'causal',nodes:['a','b','c','d'].map(id=>({id,label:id})),edges:[{from:'a',to:'b',sign:'+'},{from:'a',to:'c',sign:'+'},{from:'b',to:'d',sign:'+'},{from:'c',to:'d',sign:'-'}]};const fx=knockEffects(d,'a',1);return fx.effect('d')});
ok('two routes pulling opposite ways give "depends", not a guess',mixed===0,String(mixed));
await p.screenshot({path:'v20-diagram-mobile.png',fullPage:false,clip:await p.$eval('#dg-0',e=>{const r=e.getBoundingClientRect();return {x:0,y:Math.max(0,r.top+scrollY),width:innerWidth,height:Math.min(900,r.height)}})}).catch(()=>{});
await p.locator('#dg-0').screenshot({path:'v20-diagram.png'});

// 4. Calm reading surface: one mark per section, details closed until asked, no highlights in the prose until then.
const C1=await p.evaluate(()=>({pills:[...document.querySelectorAll('.vpill')].map(e=>e.textContent),drawerHidden:$('vd-1')?.hidden,marks:document.querySelectorAll('#lectureView mark').length,units:S.lecture.sections[0].unfound,counts:S.lecture.sections[1].unfound,flips:S.lecture.sections[2].flips.map(f=>f.kind)}));
ok('450 ms matches the source\'s 0.45 s; 12 ATP is caught against two ATP; "inhibits" against "activates" is caught',!C1.units.some(u=>/450/.test(u))&&C1.counts.includes('12 ATP')&&JSON.stringify(C1.flips)==='["direction"]',JSON.stringify(C1));
ok('each section with something to check shows one mark, with the details closed and no highlights',C1.pills.length===2&&C1.pills.every(t=>/◐ 1 to check/.test(t))&&C1.drawerHidden===true&&C1.marks===0,JSON.stringify(C1));
await p.evaluate(()=>{S.lecture.ungated=true;S.lecKey=null;renderLecture()});await p.locator('.vpill[data-i="2"]').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollBy(0,-160));await p.click('.vpill[data-i="2"]');
const C2=await p.evaluate(()=>({open:!$('vd-2').hidden,mark:document.querySelector('#teach-2 mark')?.textContent||'',txt:$('vd-2').textContent,other:$('vd-1').hidden}));
ok('tapping the mark opens that section only, and highlights the sentence',C2.open&&/Low plasma volume inhibits/.test(C2.mark)&&/direction may be reversed/i.test(C2.txt)&&/activates the renin/.test(C2.txt)&&C2.other,JSON.stringify(C2));

// 5. Diagram links become review cards, quoting the source sentence that states them.
const cards=await p.evaluate(()=>lectureCards(S.lecture).link.map(c=>[c.scenario,c.expertKey,c.quote.slice(0,30),c.sourceLabel]));
ok('diagram links become cards only where a source sentence states them',cards.length>=1&&/if Loop diuretic rises, what happens to NKCC2\?/.test(cards[0][0])&&/NKCC2 falls/.test(cards[0][1])&&/Loop diuretics inhibit NKCC2/.test(cards[0][2])&&cards[0][3]==='Loop diuretics',JSON.stringify(cards));

// 6. A section without a diagram can get one on demand, checked the same way.
await p.evaluate(()=>{$('teach-1').scrollIntoView({block:'center'})});await p.click('#teach-1 [data-act=dg-draw]');await p.waitForSelector('#dg-1 .dg-svg',{timeout:8000});
ok('one call draws a diagram for a section, and it is checked before it shows',await p.evaluate(()=>S.lecture.sections[1].diagram?.kind==='process'&&document.querySelectorAll('#dg-1 .dg-node').length===4&&!document.querySelector('#dg-1 [data-act=dg-node]')));

// 7. Level changes keep diagrams and figures.
await p.evaluate(()=>{const l=S.lecture,old=l.sections;l.versions={intermediate:{overview:l.overview,sections:old}};});
// 8. Workout: no lockout after a wrong tap.
await p.evaluate(()=>{S.cartridge=[{type:'choice',stepTitle:'s',question:'q',widget:{options:[{text:'A',correct:false,why:'no'},{text:'B',correct:true,why:'yes'},{text:'C',correct:false,why:'no'}]}}];S.cartFor={id:S.lecture.id};renderCartridge();setView('workout')});
await p.click('[data-act=wg-pick][data-j="0"]');await p.click('[data-act=wg-pick][data-j="1"]');
ok('a wrong tap shows the reason, and the next tap works straight away',await p.evaluate(()=>S.cartridge[0].st.done===true&&S.cartridge[0].st.wrong===1&&!S.cartridge[0].st.lockUntil));

// 9. Red team: one passage moves too much, so the score that matters is pooled over 10.
const R=await p.evaluate(()=>{const mk=(hit)=>({title:'t',sents:Array.from({length:8},(_,i)=>({i,p:0,text:'s'+i})),paras:1,flaws:[{i:1,kind:'k',why:'w'},{i:4,kind:'k',why:'w'}],surprise:{i:6,why:'w'},picked:hit?[1,4]:[1,2],done:false,topic:'Loop diuretics',discipline:'lifesci'});
 S.mode='redteam';const out=[];for(let n=0;n<10;n++){S.red=mk(n%2===0);redCheck();out.push($('redTeamBox').textContent)}return {first:out[0],tenth:out[9],roll:redRolling()}});
ok('red team: no pooled score from one passage, then d′ over the last 10 passages',/pooled score appears after about 18 more/.test(R.first)&&/over the last 10 passages: d′ = /.test(R.tenth)&&R.roll.flaws===20&&R.roll.hits===15&&R.roll.ready,JSON.stringify(R.roll));
ok('red-team results sync with your other progress',await p.evaluate(()=>SYNC_KEYS.includes('prism_redteam')));

// 10. Budget: 12,000 characters is moved to 24,000 once, and Balanced now means 24,000.
const B=await p.evaluate(()=>{localStorage.setItem('prism_ai',JSON.stringify({active:'deepseek',remember:true,budget:12000,p:{}}));loadAI();const a=S.ai.budget;S.ai.budget=12000;persistAI();loadAI();return [a,S.ai.budget,PRESETS.balanced.budget]});
ok('the old 12,000 default becomes 24,000 once, and a later choice of 12,000 sticks',JSON.stringify(B)==='[24000,12000,24000]',JSON.stringify(B));
console.log('errs',errs);await b.close()})();
