// Version 1.9: application over recall. Topic modes, worked examples and operational moves in lectures; truth-table, value and
// commitment checks in the drill; misapplications at Level 4 and a botched attempt to fix at Level 5; one rewrite when the free
// checks catch recall in disguise; the "my phrasing works" check that saves synonyms; Step Debugger and Counterexample Toggle;
// worked-example passage boost; micro-application cards; transfer unlocked by the drill; new story after a missed transfer card;
// and the daily call limit (default 75, typing can't switch it off).
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
const T1='A conditional P → Q is false only when P is true and Q is false. In every other row of its truth table the conditional is true.';
const T2='"P unless Q" is read as P ∨ Q. It says at least one of the two holds, and says nothing about P once Q is true.';
const T3='An argument is valid when no row of the truth table makes every premise true and the conclusion false. Affirming the consequent, from P → Q and Q to P, is invalid.';
const LECTURE={topic_mode:'formal_procedural',title:'Propositional logic',overview:'How connectives behave and how to test arguments.',breadth:[],
 sections:[{heading:'The conditional',teaching:T1,confidence:'high',check:{question:'Is "If it snows in Lagos, schools close" true when it does not snow?',answer:'Yes, a false antecedent makes it true.'},pitfall:{mistake:'Thinking a conditional with a false antecedent is false',why:'It sounds irrelevant.',correct:'It is true.'},move:'decide when an if-then claim is broken',worked:{input:'R → W with R false, W true',steps:'Only a true antecedent with a false consequent breaks it.',output:'True'},downstream:'Used next in proofs by cases.'},
  {heading:'Unless',teaching:T2,confidence:'high',check:{question:'Write "The bus runs unless it snows" with B and S.',answer:'B ∨ S'},pitfall:{mistake:'Reading unless as if and only if not',why:'Everyday speech often implies it.',correct:'It is only a disjunction.'},move:'translate unless and only if clauses into formulas',worked:{input:'"Pay unless you cancel"',steps:'unless becomes or',output:'P ∨ C'},downstream:'Used next when formalising contracts.'},
  {heading:'Validity',teaching:T3,confidence:'high',check:{question:'Is "If the oven is on, the kitchen is warm; it is warm; so the oven is on" valid?',answer:'No, it affirms the consequent.'},move:'find a countermodel to an invalid argument',worked:{input:'P → Q, Q, so P',steps:'Try P false, Q true',output:'Premises true, conclusion false: invalid'},downstream:'Used next in natural deduction.'}],
 coreIdeas:[{id:'K1',idea:'A conditional is false only with a true antecedent and false consequent.',terms:['conditional','antecedent']},{id:'K2',idea:'Unless is read as a disjunction.',terms:['unless','disjunction']},{id:'K3',idea:'An argument is invalid when a countermodel exists.',terms:['countermodel','affirming the consequent']}],
 conflicts:[],debates:[],gaps:[],keyTerms:[],mustRemember:[],prerequisites:[],bigPicture:'b',unlocks:['Predicate logic','Proof by contradiction']};
const skill=(id,o)=>({id,_check:'c',_worked_solution:'worked out',narrow_1:'Which connective does the clause use?',narrow_2:'One word: unless becomes?',narrow_2_answer:'or',why_probe:'Why does that follow?',synonyms:{},trap_phrases:['if and only if'],break_answer:'Set it false and true.',...o});
const K1BAD=skill('K1',{probe:'Define the material conditional.',unprompted_probe:'Describe what a conditional is.',required_anchors:['antecedent'],model_answer:'m'});
const K1GOOD=skill('K1',{probe:'A contract says "Payment is due only if the goods arrive by Friday 14 March." Write it as a formula with P for payment due and G for goods arriving.',probe_check:{kind:'formula',target:'P → G'},unprompted_probe:'Ravi writes in his Python code: if not paid or late: block(). With N for paid and L for late, write the block condition as a formula.',unprompted_check:{kind:'formula',target:'¬N ∨ L'},required_anchors:['P → G','only if'],model_answer:'"Only if" points to the necessary condition, so P → G: payment due needs the goods arrived.',break_probe:'Suppose the Friday 14 March contract had said "if" instead of "only if". Which way does the arrow point now?',break_anchors:['G → P'],break_check:{kind:'formula',target:'G → P'}});
const K2=skill('K2',{probe:'A lease in Bristol says: "The tenant pays a £40 cleaning fee unless the landlord inspects within 7 days." The landlord inspected on day 3. Using the unless rule, what does the clause say about the fee?',probe_commit:{question:'Does the tenant owe the fee?',options:['Yes','No','The clause does not settle it'],answer:2},unprompted_probe:'A Leeds gym sign says "Members pay £30 unless they cancel by the 5th." Sam cancelled on the 3rd. What follows about the £30 charge?',unprompted_commit:{question:'Must Sam pay?',options:['Yes','No','Not settled'],answer:2},required_anchors:['does not settle it','reads as or'],model_answer:'The lease does not settle it: unless reads as or, and once the inspection is true the fee is neither required nor ruled out.',break_probe:'If the Bristol lease said "if and only if the landlord does not inspect", what happens on day 3?',break_anchors:['no fee'],break_answer:'Then no fee is owed.'});
const K3=skill('K3',{probe:'Write "The alarm at the Glasgow depot sounds unless the 4-digit code is entered" as a formula, with A for alarm and C for code.',probe_check:{kind:'formula',target:'A ∨ C'},unprompted_probe:'An engineer in Cardiff argues: if the bridge is open (B), trains run (T); trains run; so the bridge is open. Is the argument valid?',required_anchors:['countermodel','B false'],model_answer:'It is invalid: B false and T true make both premises true and the conclusion false, which is a countermodel.',break_probe:'Give true or false values for B and T that make "B → T" and "T" true but "B" false.',break_check:{kind:'countermodel',premises:['B → T','T'],conclusion:'B'},break_anchors:['B false']});
const CART={_plan:'p',skills:[K1BAD,K2,K3],devils_advocate:{objection:'Logic is just a game.',holder:''},
 misapplications:[{case:'Mia reads her phone contract: "You may upgrade if you have paid 12 months." She has paid 6 and concludes she can never upgrade.',question:'Which reading mistake did she make, and what does the clause really rule out?',anchors:['denying the antecedent'],answer:'She denied the antecedent: the clause gives one way to upgrade and rules nothing else out.'},
  {case:'A bank in Derby says "Cards are blocked only if fraud is suspected." A blocked card is reported.',question:'What can you infer, and what can you not?',anchors:['fraud is suspected'],answer:'Fraud is suspected; the converse does not follow.'}],
 flawed_attempt:{problem:'Is "If it rains, the match is off; the match is off; so it rained" valid?',steps:['Let R be rain and O match off.','The premises are R → O and O.','Since O is true and R → O, R must be true.','So the argument is valid.','So it rained.'],wrong_step:3,why:'O can be true with R false, so R does not follow.',fix:'O true does not force R: with R false and O true both premises hold, so the argument is invalid.'},
 synthesis:'Explain how translation, truth tables and countermodels work together when you check an everyday argument.'};
let judge={verdict:'pass',why:'Same meaning, other words.',phrases:[{idea:'does not settle it',words:'the lease is silent'},{idea:'reads as or',words:'means an either-or'},{idea:'reads as or',words:'words the student never wrote'}]};
const WORKOUT={challenges:[
 {sourceEvidence:'Affirming the consequent, from P → Q and Q to P, is invalid',_secretFlawOrMechanism:'Line 3 affirms the consequent. A half-informed student blames line 4.',_check:'1: argument with premises',stepTitle:'Debug the derivation',type:'debugger',scenarioOrFlawedText:'Invented: Priya argues about the Leeds tram timetable.',question:'Tap the first invalid line of her argument, then say why it fails.',_worked_solution:'From T → D and D she infers T, but D could have another cause such as oversleeping.',
  widget:{lines:['If the tram is late (T), Priya misses the 9:05 lecture (D): T → D.','Priya missed the 9:05 lecture: D.','So the tram was late: T.','So the tram company owes her an apology.'],badLine:3,reasons:[{text:'It affirms the consequent: D could be true for another reason.',correct:true},{text:'It denies the antecedent.',correct:false},{text:'The first premise is false.',correct:false}]},hint1:'Look at what each line takes as given.',hint2:'Can D be true with T false?'},
 {sourceEvidence:'no row of the truth table makes every premise true and the conclusion false',_secretFlawOrMechanism:'The argument is invalid; F false, P true is the countermodel.',_check:'1: argument; 2: countermodel',stepTitle:'Counterexample toggle',type:'toggle',scenarioOrFlawedText:'Invented: a Monzo-style bank app rule. If the card is frozen (F), payments fail (P). Payments fail. So the card is frozen.',question:'Set F and P so both premises of the argument are true and the conclusion is false.',_worked_solution:'F false and P true: F → P holds, P holds, F is false.',
  widget:{vars:[{sym:'F',means:'the card is frozen'},{sym:'P',means:'payments fail'}],premises:['F → P','P'],conclusion:'F'},hint1:'Start with the conclusion false.',hint2:'A conditional with a false antecedent is true.'},
 {sourceEvidence:'"P unless Q" is read as P ∨ Q',_secretFlawOrMechanism:'Unless is or, so cancelling leaves payment unsettled.',_check:'1: argument from a contract clause',stepTitle:'Translate and apply',scenarioOrFlawedText:'Invented: a Manchester gym contract says "Members pay £30 a month unless they cancel by the 5th."',question:'Translate the clause into a formula and say what the argument implies for a member who cancelled on the 3rd.',_worked_solution:'M ∨ C with C true leaves M open: the clause alone neither requires nor forbids the charge.',hint1:'Unless is a connective.',hint2:'One true disjunct is enough.'}]};
const renal=(t1,t2)=>({topic_mode:'mechanistic',title:'Renal sodium handling',overview:'o',breadth:[],sections:[{heading:'Collecting duct',teaching:t1,confidence:'high',check:{question:'q',answer:'a'},move:'predict urine sodium when one channel is blocked'},{heading:'Loop',teaching:t2,confidence:'high',check:{question:'q',answer:'a'},move:'m'},{heading:'Hormones',teaching:'In SIADH water is kept back, so sodium falls.',confidence:'high',check:{question:'q',answer:'a'},move:'m'}],
 coreIdeas:[{id:'K1',idea:'Channels set sodium reabsorption.',terms:['channel']}],keyTerms:[{term:'SIADH',meaning:'syndrome of inappropriate antidiuretic hormone secretion: too much ADH'}],conflicts:[],debates:[],gaps:[],prerequisites:[],unlocks:[]});
const RENAL=renal('ENaC opens when aldosterone rises, so sodium is reabsorbed.','ROMK recycles potassium in the thick ascending limb.');
const RENAL_FIXED=renal('The epithelial sodium channel (ENaC) opens when aldosterone rises, so sodium is reabsorbed.','The renal outer medullary potassium channel (ROMK) recycles potassium in the thick ascending limb.');
(async()=>{const b=await chromium.launch();const c=await b.newContext();const calls=[];
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;calls.push({t,think:q.thinking?.type,effort:q.reasoning_effort});
  const o=/Your previous tree failed/.test(t)?{skills:[K1GOOD]}:/(?:^|=== TASK ===\n)Write a Socratic cartridge/.test(t)?CART:/(?:^|=== TASK ===\n)Audit a Socratic drill/.test(t)?{items:[...t.matchAll(/^(A\d+) \(/gm)].map(m=>({id:m[1],verdict:'pass',why:'fine',fix:''})),synthesis:{verdict:'pass',why:'Joins all three.',missing:[]},fix:{verdict:'pass',why:'Corrects line 3 and says why.'}}
   :/^Judge one answer/.test(t)?judge:/deep-learning workout/.test(t)?WORKOUT:/(?:^|=== TASK ===\n)Write study cards/.test(t)?{reviewCards:[],flashcards:[{front:'Rewrite "You pass only if you submit the lab" as if-then. What goes after the arrow?',back:'You submitted the lab'}]}
   :/(?:^|=== TASK ===\n)You are a strict fact-checker/.test(t)?{total:6,problems:[{section:0,claim:'Unless is read as a disjunction.',sourceSays:'nothing',verdict:'unsupported',why:'No source says this.'},{section:0,claim:'A sentence that is not in the summary.',sourceSays:'nothing',verdict:'unsupported',why:'x'}]}
   :/^Each study card below applies a principle/.test(t)?{cards:[{n:1,front:'A new story: a Cardiff bakery sign says "Closed unless the owner is in." The owner is in. Is the shop open?',back:'Not settled: unless is or.'}]}
   :/Renal sodium handling/.test(t)?(/previous attempt failed these checks/.test(t)?RENAL_FIXED:RENAL)
   :/preparing one short lecture|no sources/.test(t)?LECTURE:{};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message+' @ '+String(x.stack).split('\n').slice(1,3).join(' | ')));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;persistAI();setDiscipline('philosophy');$("topic").value='Propositional logic';
 const g=kg();g.nodes.push({data:{id:'propositional logic',label:'Propositional logic'}},{data:{id:'circuit design',label:'Circuit design',queued:true}});g.edges.push({data:{id:'e1',source:'propositional logic',target:'circuit design'}});save('prism_kg',g);
 save('prism_studied',[{key:'philosophy|argument mapping',topic:'Argument mapping',discipline:'philosophy',prereqs:['Propositional logic'],date:Date.now()-5e6}]);});

// ---------- 1. Lecture: topic mode, worked examples, moves, application checks, micro-application cards ----------
await p.evaluate(()=>buildLecture('Propositional logic',document.createElement('button')));
await p.waitForFunction(()=>S.lecture?.topicMode&&!S.cardsJob,null,{timeout:15000});
const lp=calls.find(x=>/no sources/.test(x.t))?.t||'';
ok('lecture prompt asks for topic_mode, a move per section and one-step application checks',/"topic_mode"/.test(lp)&&/"move"/.test(lp)&&/one-step application/.test(lp)&&/formal_procedural/.test(lp),lp.slice(0,80));
const L=await p.evaluate(()=>({mode:S.lecture.topicMode,logic:isLogicTopic(S.lecture),formal:isFormal(S.lecture),worked:S.lecture.sections.filter(x=>x.worked).length,moves:S.lecture.sections.filter(x=>x.move).length,text:lectureText(S.lecture),mode2:load('prism_studied',[]).find(x=>x.topic==='Propositional logic')?.mode}));
ok('lecture keeps topic mode, worked examples and moves, and the studied record knows the mode',L.mode==='formal_procedural'&&L.logic&&L.formal&&L.worked===3&&L.moves===3&&/Worked example: R → W/.test(L.text)&&L.mode2==='formal_procedural',JSON.stringify({...L,text:''}));
const cardP=calls.find(x=>/(?:^|=== TASK ===\n)Write study cards/.test(x.t))?.t||'';
ok('day-1 cards are micro-applications in every subject',/micro-application/.test(cardP)&&/fundamental attribution error/.test(cardP));
await p.evaluate(()=>{showTab('workbench');setPane('lecture');setView('lecture');S.lecKey=null;renderLecture()});
const lv=await p.textContent('#lectureView');
ok('lecture shows each worked example, what you can do with it, and the topic mode',/Worked example/.test(lv)&&/What you can do with this: decide when an if-then claim is broken/.test(lv)&&/Used next: in proofs by cases/.test(lv)&&/Questions treat this topic as/.test(lv));
const SC=await p.evaluate(async()=>{await claimCheck(S.lecture);S.lecKey=null;renderLecture();return {n:S.lecture.summaryIssues.length,found:S.lecture.claimStat.found,shown:/In the summary/.test($('lectureView').textContent)}});
ok('the claim check also reads the summary, keeping only sentences really there',SC.n===1&&SC.found===1&&SC.shown,JSON.stringify(SC));
const down=await p.evaluate(()=>downstreamOf(S.lecture));
ok('what the topic leads to: your graph, topics that build on it, then its unlocks',JSON.stringify(down)==='["Circuit design","Argument mapping","Predicate logic"]',JSON.stringify(down));

// Free checks on length and abbreviations.
const AB=await p.evaluate(()=>{const sec=t=>({teaching:t});const w=n=>Array(n).fill('word').join(' ');const L=(t,kt=[])=>({sections:[sec(t),sec('Two. '+w(20)),sec('Three. '+w(20))],keyTerms:kt});
 const r1=L('In SIADH the kidney holds water.',[{term:'SIADH',meaning:'syndrome of inappropriate antidiuretic hormone secretion: too much ADH'}]);const f1=spellOut(r1,'x');
 const r2=L('The ECF shrinks.',[{term:'ECF',meaning:'water outside cells'}]);const f2=spellOut(r2,'x');
 const chk=(t,n)=>{const o=checkLecture(L(t+' '+w(n)),[],'Topic');return [o.length,o.soft.length]};
 return {defined:undefinedTerms(L('Antidiuretic hormone (ADH) rises. ADH (antidiuretic hormone) again. Vasopressin, also called antidiuretic hormone or AVP, acts. DNA and World War II are fine.').sections,'x'),
  undef:undefinedTerms(L('In SIADH water stays and FEurate helps. NKCC2 and ENaC too, but not McDonald, DeepSeek, H2O or NaCl.').sections,'x'),f1,t1:r1.sections[0].teaching,f2,
  long:chk('A.',760),mild:chk('A.',650),one:chk('In SIADH water stays.',450),two:chk('In SIADH water stays and AVP rises.',450)}});
ok('abbreviations: spelled out in any usual way passes; unexplained ones are found',JSON.stringify(AB.defined)==='[]'&&JSON.stringify(AB.undef)==='["SIADH","FEurate","NKCC2","ENaC"]',JSON.stringify([AB.defined,AB.undef]));
ok('the free fix spells one out from the key terms, and never guesses',JSON.stringify(AB.f1)==='["SIADH"]'&&/SIADH \(syndrome of inappropriate antidiuretic hormone secretion\)/.test(AB.t1)&&JSON.stringify(AB.f2)==='[]',AB.t1);
ok('length never sends a lecture back; 2+ unexplained abbreviations do, and 1 is only noted',JSON.stringify([AB.long,AB.mild,AB.one,AB.two])==='[[0,0],[0,0],[0,1],[1,0]]',JSON.stringify([AB.long,AB.mild,AB.one,AB.two]));
const rb=calls.length;await p.evaluate(()=>{setDiscipline('lifesci');return buildLecture('Renal sodium handling',document.createElement('button'))});
await p.waitForFunction(()=>S.lecture?.topic==='Renal sodium handling'&&!S.cardsJob,null,{timeout:15000});
const RB0=calls.slice(rb).filter(x=>/Renal sodium handling/.test(x.t)&&!/(?:^|=== TASK ===\n)Write study cards/.test(x.t));
const fixTxt=await p.evaluate(()=>{S.lecKey=null;renderLecture();return document.querySelector('.fixnote')?.textContent||''});
ok('2.2: a full lecture with problems is kept, not rewritten behind your back; a one-tap fix is offered',RB0.length===1&&/Rewrite to fix/.test(fixTxt)&&/Fine as it is/.test(fixTxt),JSON.stringify([RB0.length,fixTxt.slice(0,200)]));
await p.click('[data-act="lec-fix"]');
await p.waitForFunction(()=>/epithelial sodium channel/.test(JSON.stringify(S.lecture?.sections||[]))&&!S.cardsJob,null,{timeout:15000}).catch(()=>{});
await p.waitForTimeout(300);
const RB=calls.slice(rb).filter(x=>/Renal sodium handling/.test(x.t)&&!/(?:^|=== TASK ===\n)Write study cards/.test(x.t)&&!/Find where the sources disagree|investigat/i.test(x.t.slice(-400)));
ok('two unexplained abbreviations send the lecture back once, with the list; length is a guide, not a limit',RB.length===2&&/Spell out ENaC, ROMK in full/.test(RB[1].t)&&/That is a guide, not a limit/.test(RB[0].t),JSON.stringify(RB.map(x=>x.t.slice(-160))));
const RL=await p.evaluate(()=>({t:S.lecture.sections.map(x=>x.teaching).join(' '),left:undefinedTerms(S.lecture.sections,S.lecture.topic)}));
ok('the rewrite is used, and the free fix covers what the key terms explain',/epithelial sodium channel \(ENaC\)/.test(RL.t)&&/SIADH \(syndrome of inappropriate/.test(RL.t)&&RL.left.length===0,JSON.stringify(RL));
await p.evaluate(()=>{S.lecture.sections[1].teaching='NKCC2 moves sodium.';S.lecKey=null;showTab('workbench');setPane('lecture');setView('lecture');renderLecture()});
ok('an abbreviation still unexplained is flagged on the lecture',/Not spelled out in this lecture: NKCC2/.test(await p.textContent('#lectureView')));
await p.evaluate(()=>{setDiscipline('philosophy');S.lecture=null});
await p.evaluate(()=>buildLecture('Propositional logic',document.createElement('button')));await p.waitForFunction(()=>S.lecture?.topic==='Propositional logic'&&!S.cardsJob,null,{timeout:15000});

// ---------- 2. Free checks: truth tables, widgets, recall in disguise, passage boost, thinking ----------
const F=await p.evaluate(()=>({eq:boolEquiv('P unless Q'.replace('unless','or'),'¬Q → P'),cm:JSON.stringify(countermodels(['B → T','T'],'B')),
 tgValid:validWidget({type:'toggle',widget:{vars:[{sym:'P'},{sym:'Q'}],premises:['P → Q','Q'],conclusion:'P'}}),tgNoCm:validWidget({type:'toggle',widget:{vars:[{sym:'P'},{sym:'Q'}],premises:['P → Q','P'],conclusion:'Q'}}),
 dbg:validWidget({type:'debugger',widget:{lines:['a','b','c'],badLine:2,reasons:[{text:'x',correct:true},{text:'y',correct:false}]}}),dbgBad:validWidget({type:'debugger',widget:{lines:['a','b','c'],badLine:5,reasons:[{text:'x',correct:true}]}}),
 types:[workoutTypes(S.lecture,'philosophy'),workoutTypes({topic:'Ego depletion',discipline:'psychology',sections:[]},'psychology'),WORKOUT_TYPES.wellbeing,WORKOUT_TYPES.religion,WORKOUT_TYPES.artmedia].map(x=>x.join('/')),
 effort:[effortFor({job:'workout'}),effortFor({job:'workout',formal:true}),effortFor({job:'socratic'}),(()=>{S.ai.think={...S.ai.think,workout:'off'};const e=effortFor({job:'workout'});S.ai.think.workout='low';return e})()]}));
ok('truth tables: equivalence and countermodels',F.eq&&F.cm==='[{"B":false,"T":true}]',F.cm);
ok('a toggle needs a real countermodel; a debugger needs a real bad line',F.tgValid&&!F.tgNoCm&&F.dbg&&!F.dbgBad,JSON.stringify(F));
ok('workout types by mode and discipline, with no matching or chronology left',F.types.join(' | ')==='debugger/toggle/text | sniper/switchboard/text | switchboard/choice/text | sniper/choice/text | switchboard/choice/text',F.types.join(' | '));
ok('workouts and drill questions always think; formal topics think hard',JSON.stringify(F.effort)==='["low","high","low","low"]',JSON.stringify(F.effort));
const R=await p.evaluate((T3)=>{const lec=lectureText(S.lecture);const step=(q,ws)=>({sourceEvidence:'Affirming the consequent, from P → Q and Q to P, is invalid',_secretFlawOrMechanism:'x',scenarioOrFlawedText:'',question:q,_worked_solution:ws,type:'text'});
 const msgs=list=>checkWorkout(list,lec,'Propositional logic','philosophy',[],{lecture:lec,applied:true,inventOk:true}).filter(m=>/recall/.test(m));
 return {copy:msgs([step('Invented: Ana in Leeds argues that if her train is late she misses the 9:05 seminar. Which argument form is this?',T3),step('x',''),step('y','')].slice(0,3)),
  disguised:msgs([step('A colleague asks you to define the material conditional in your own words, what is it?','A conditional is true unless antecedent true and consequent false, in Ana terms 12.'),step('x',''),step('y','')]).filter(m=>/^Step 1: recall: it asks for a definition/.test(m)).length,
  fresh:freshCase('A lease in Bristol charges £40 unless the landlord inspects within 7 days.',lec),stale:freshCase(T3,lec)}},T3);
ok('workout recall filter: copied answer, disguised definition, stale case',R.copy.some(m=>/^Step 1: recall: its answer copies the lecture/.test(m))&&R.disguised>=1&&R.fresh&&!R.stale,JSON.stringify(R).slice(0,300));
const BP=await p.evaluate(()=>{const filler='Propositional logic is a branch of logic studied by philosophers and logicians since antiquity, and propositional logic is central to the history of logic. '.repeat(3);
 const worked='Example: suppose P is true and Q is false. Then P → Q gives false, therefore the conditional fails, and substituting Q true yields true.';
 const txt=[filler,filler.replace('antiquity','the Stoics'),filler.replace('central','basic'),worked].join('\n\n');return bestPassages(txt,700,'Propositional logic').includes('Example: suppose P')});
ok('passage picking keeps a worked example for a formal topic',BP);

// ---------- 3. Workout: mode routing, moves, worked solutions, new widgets ----------
await p.evaluate(()=>{setPane('workout');setView('workout')});const before=calls.length;
await p.click('#genBtn');await p.waitForSelector('[data-act=wg-dbg]',{timeout:10000});
const wp=calls.slice(before).find(x=>/deep-learning workout/.test(x.t));
ok('workout prompt: formal rules, moves, what it leads to, worked solution first, toggle and debugger',/formal procedure/.test(wp.t)&&/translate unless and only if/.test(wp.t)&&/foundation for: Circuit design/.test(wp.t)&&/"_worked_solution"/.test(wp.t)&&/type "toggle"/.test(wp.t)&&/type "debugger"/.test(wp.t),wp.t.slice(0,60));
ok('workout thinks hard for a formal topic and needs no rewrite',wp.effort==='high'&&calls.slice(before).filter(x=>/deep-learning workout/.test(x.t)).length===1,JSON.stringify([wp.effort,calls.slice(before).length]));
await p.click('[data-act=wg-dbg][data-j="3"]');let m=await p.textContent('#wg-0');
ok('debugger: a line after the mistake says look earlier',/Look earlier/.test(m));
await p.evaluate(()=>{S.cartridge[0].st.lockUntil=0});await p.click('[data-act=wg-dbg][data-j="2"]');await p.click('[data-act=wg-dbg-why][data-j="0"]');
ok('debugger: the right line, then the right reason, solves it',await p.evaluate(()=>S.cartridge[0].st.done&&S.cartridge[0].st.wrong===1));
await p.click('[data-act=wg-tg][data-k=F][data-b="1"]');await p.click('[data-act=wg-tg][data-k=P][data-b="1"]');await p.click('[data-act=wg-check-tg]');
m=await p.textContent('#wg-1');ok('toggle: a setting that keeps the conclusion true is caught',/so is the conclusion/.test(m),m.slice(0,120));
await p.evaluate(()=>{S.cartridge[1].st.lockUntil=0});await p.click('[data-act=wg-tg][data-k=F][data-b="0"]');await p.click('[data-act=wg-check-tg]');
ok('toggle: any real countermodel solves it, checked by truth table',await p.evaluate(()=>S.cartridge[1].st.done));
await p.setViewportSize({width:380,height:800});ok('new widgets fit a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.setViewportSize({width:1280,height:900});

// ---------- 4. Drill: rewrite, exact checks, commitment, appeal, misapplications, botched attempt ----------
await p.click('[data-v=socratic]');await p.waitForSelector('[data-act=socratic-start]');const d0=calls.length;
await p.click('[data-act=socratic-start]');for(let i=0;i<3;i++){await p.waitForSelector('[data-act=soc-diag-skip]');await p.click('[data-act=soc-diag-skip]');}
await p.waitForFunction(()=>S.soc?.stage==='drill',null,{timeout:10000});
const dc=calls.slice(d0);
ok('question tree thinks hard, works answers first and carries the moves',dc[0].effort==='high'&&/"_worked_solution"/.test(dc[0].t)&&/"probe_commit"/.test(dc[0].t)&&/find a countermodel to an invalid argument/.test(dc[0].t)&&/"misapplications"/.test(dc[0].t)&&/"flawed_attempt"/.test(dc[0].t));
ok('a definition in disguise gets exactly one rewrite of that skill',dc.length===2&&/Rewrite only skills K1/.test(dc[1].t)&&/definition or description in disguise/.test(dc[1].t),JSON.stringify(dc.map(x=>x.t.slice(-200,-150))));
const D=await p.evaluate(()=>{const s=S.soc,k1=cartSkill(s,'K1'),k3=cartSkill(s,'K3');
 const run=(kind,skill,ans,conf=95,pick=null)=>{s.pending=null;s.turn={kind,skill,q:'q'};s.appeal=null;const r=socAnswer(ans,conf,pick);return {pass:r.pass,notes:r.notes.join(' '),appeal:!!r.appeal}};
 return {k1:k1.probe.slice(0,20),checks:Object.keys(k1.checks).join(','),
  f1:run('probe','K1','I would write it as P -> G, since only if marks the necessary condition.'),
  f2:run('probe','K1','It is G → P because the goods come first.'),
  c1:run('break','K3','B = F, T = T makes both premises true.'),c2:run('break','K3','B is true and T is true.'),c3:run('break','K3','T true.'),
  w1:run('probe','K2','The lease is silent about the fee once the inspection happens, because unless is an or.',95,(cartSkill(s,'K2').commits.probe.answer+1)%3),
  devils:s.devils.map(d=>d.misuse?'misuse':'rival')}});
ok('the rewritten skill replaced the bad one, with exact checks',D.k1==='A contract says "Pay'&&D.checks==='probe,unprompted,break',JSON.stringify(D));
ok('formula answers: any equivalent form passes, a wrong one gets the row where it fails',D.f1.pass&&!D.f2.pass&&/wrong truth value when G true, P false|wrong truth value when G false, P true|when P/.test(D.f2.notes)&&!D.f2.appeal,JSON.stringify([D.f1,D.f2]));
ok('countermodel answers checked by truth table, with a clear reason',D.c1.pass&&!D.c2.pass&&/conclusion/.test(D.c2.notes)&&!D.c3.pass&&/Give a true or false value for B/.test(D.c3.notes),JSON.stringify([D.c1,D.c2,D.c3]));
ok('a wrong call is a clear fail, with no AI check offered',!D.w1.pass&&/The right call is “The clause does not settle it”/.test(D.w1.notes)&&!D.w1.appeal,JSON.stringify(D.w1));
ok('Level 4 has misapplications instead of an invented debate on a formal topic',JSON.stringify(D.devils)==='["misuse","misuse"]',JSON.stringify(D.devils));
// The right call with a real reason in unexpected words: one small check, which saves the words that worked.
const A0=await p.evaluate(()=>{const s=S.soc;s.pending=null;s.turn={kind:'probe',skill:'K2',q:cartSkill(s,'K2').probe};const r=socAnswer('Because unless just means an either-or, the inspection on day three leaves the fee open: the lease is silent about what happens then.',95,cartSkill(S.soc,'K2').commits.probe.answer);renderSocratic();return {appeal:!!r.appeal,pass:r.pass,checks:s.checks}});
ok('right call, real reason, unexpected words: the check is offered',A0.appeal&&!A0.pass,JSON.stringify(A0));
const j0=calls.length;await p.click('[data-act=soc-appeal]');await p.waitForFunction(()=>S.soc.last?.pass===true,null,{timeout:8000});
const A1=await p.evaluate(()=>{const s=S.soc,c=cartSkill(s,'K2');return {calls:0,syn:c.syn,h:s.history.at(-1).appealed,appeals:s.appeals,free:socCheck('The lease is silent here, and it means an either-or, so nothing is fixed.',c.anchors,S.lecture,{syn:c.syn}).pass}});
const jc=calls.slice(j0);
ok('the check is one call at low thinking, and upholds the answer',jc.length===1&&/^Judge one answer/.test(jc[0].t)&&jc[0].effort==='low'&&A1.h==='upheld'&&A1.appeals===1,JSON.stringify([jc.length,jc[0]?.effort,A1.h]));
ok('only words really in the answer are saved, and the same phrasing then passes for free',JSON.stringify(A1.syn)==='{"does not settle it":["the lease is silent"],"reads as or":["means an either-or"]}'&&A1.free,JSON.stringify(A1));
const A2=await p.evaluate(()=>{const s=S.soc;s.appeals=3;s.pending=null;s.turn={kind:'probe',skill:'K2',q:'q'};return !!socAnswer('Because unless is an either-or kind of thing, the outcome for the tenant on that day remains completely open.',95,cartSkill(S.soc,'K2').commits.probe.answer).appeal});
ok('no more than 3 checks a drill',A2===false);
// Reaching Level 4 unlocks transfer cards for the topic.
await p.evaluate(()=>{save('prism_spaced_queue',[{id:'T1',kind:'transfer',topic:'Propositional logic',scenario:'old story',expertKey:'k',dueAt:Date.now()+9*864e5,st:2}]);const s=S.soc;s.level=3;s.checks=5;socLevelUp(s)});
const TU=await p.evaluate(()=>({open:transferOpen('Propositional logic'),due:(load('prism_spaced_queue',[])[0].dueAt-Date.now())/864e5}));
ok('passing Level 3 unlocks transfer cards and brings them to tomorrow',TU.open&&TU.due<1.01&&TU.due>.9,JSON.stringify(TU));
// Level 5: find the botched line for free, then the fix is audited.
await p.evaluate(()=>{const s=S.soc;s.level=5;s.stage='teach';s.turn={kind:'teach'};socEnterTeach(s);renderSocratic()});
await p.click('[data-act=soc-step][data-j="0"]');await p.click('[data-act=soc-step][data-j="2"]');
ok('the faulty line is found on the device, second try',await p.evaluate(()=>S.soc.fixTap.found===true&&S.soc.fixTap.tries===1));
await p.fill('#socFix','Line 3 should say R does not follow: O is true with R false too, so both premises hold and the conclusion fails.');
await p.fill('#socSyn','First translate each clause into a formula, then build the truth table, then look for a row where every premise is true and the conclusion false. That row is a countermodel, so the argument is invalid; if none exists it is valid.');
await p.click('[data-act=soc-conf][data-v="95"]');const a0=calls.length;await p.click('[data-act=soc-teach]');await p.waitForFunction(()=>S.soc.l5,null,{timeout:8000});
const ac=calls.slice(a0)[0]?.t||'';
ok('one audit call grades the fix against the key',/Part 3\. A confused student tried this problem/.test(ac)&&/Line 3 is the faulty one/.test(ac)&&!/Play a student/.test(ac));
ok('found + fix passed + synthesis passed = Level 5',await p.evaluate(()=>S.soc.mastered&&S.soc.l5.fix.verdict==='pass'),JSON.stringify(await p.evaluate(()=>S.soc.l5)));
ok('the audit screen names the fix verdict',/Fix: pass/.test(await p.textContent('#socraticView')));

// ---------- 5. Review: a missed transfer card comes back tomorrow with a new story ----------
await p.evaluate(()=>{save('prism_spaced_queue',[{id:'T2',kind:'transfer',topic:'Modal logic',scenario:'A Leeds cafe sign says "Closed unless the owner is in."',expertKey:'Not settled.',dueAt:Date.now()-1000,st:3,last:Date.now()-3*864e5}]);S.ai.variants=true;showTab('queue')});
await p.click('[data-act=rev-mode][data-m=long]');const r0=calls.length;
await p.waitForTimeout(300);const pre=calls.length-r0; // A topic with transfer unlocked may already get a new story when shown.
await p.click('[data-act=reveal][data-id=T2]');await p.click('[data-act=grade-q][data-id=T2][data-g="1"]');
await p.waitForFunction(()=>/Cardiff bakery/.test(load('prism_spaced_queue',[])[0].scenario),null,{timeout:8000});
const RV=await p.evaluate(()=>{const c=load('prism_spaced_queue',[])[0];return {days:(c.dueAt-Date.now())/864e5,rewrap:c.rewrap,orig:c.original?.scenario}});
ok('a missed transfer card is due tomorrow, not in 10 minutes, and gets a new story',RV.days>.9&&RV.days<1.01&&!RV.rewrap&&/Leeds cafe/.test(RV.orig),JSON.stringify({...RV,pre}));

// ---------- 6. Daily limit ----------
const c2=await b.newContext();const q=await c2.newPage();await q.route(/^https?:/,r=>r.abort());
await q.addInitScript(()=>{if(!localStorage.getItem('prism_ai'))localStorage.setItem('prism_ai',JSON.stringify({active:'deepseek',remember:true,budget:12000,p:{},dailyCap:30,think:{workout:'off'}}))});
await q.goto(APP);await q.waitForFunction(()=>window.prismReady===true);
ok('an old default of 30 becomes 75, and workout thinking Off becomes Low',await q.evaluate(()=>S.ai.dailyCap===75&&S.ai.think.workout==='low'));
await q.evaluate(()=>openSettings('ai'));
ok('workout thinking can no longer be set to Off',await q.evaluate(()=>![...document.querySelector('[data-think=workout]').options].some(o=>o.value==='off')&&[...document.querySelector('[data-think=lecture]').options].some(o=>o.value==='off')));
await q.evaluate(()=>openSettings('sources'));
await q.fill('#dailyCap','');ok('clearing the box to type a new number never switches the limit off',await q.evaluate(()=>S.ai.dailyCap===75));
await q.fill('#dailyCap','120');ok('typing a number saves it as you type',await q.evaluate(()=>S.ai.dailyCap===120&&load('prism_ai',{}).dailyCap===120));
await q.fill('#dailyCap','lots');await q.evaluate(()=>$('dailyCap').dispatchEvent(new Event('change',{bubbles:true})));
ok('leaving the box with nonsense keeps and shows the saved limit',await q.evaluate(()=>$('dailyCap').value==='120'&&S.ai.dailyCap===120)&&/Kept your limit of 120/.test(await q.textContent('#toasts')));
await q.fill('#dailyCap','0');await q.evaluate(()=>$('dailyCap').dispatchEvent(new Event('change',{bubbles:true})));
ok('0 means no limit, and the line under the box says so',await q.evaluate(()=>S.ai.dailyCap===0&&/No daily limit/.test($('capLine').textContent)));
ok('the count resets at local midnight',await q.evaluate(()=>usage().day===localDay()&&/^\d{4}-\d\d-\d\d$/.test(localDay())));
console.log('errs',errs);await b.close()})();
