// Bugs found by the 1.10 hands-on QA testers (Haiku agents driving the app with every network call blocked), kept fixed.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const L=mode=>({id:'L'+mode,topic:'Feedback loops',discipline:mode==='discursive'?'philosophy':'lifesci',topicMode:mode,sections:[{heading:'Delay',teaching:'The output follows the input after a delay.',check:{question:'q',answer:'a'}}],coreIdeas:[{idea:'Output follows input after a delay.',terms:['delay']}],source:''});
// Drill answer checks
await p.evaluate(src=>{window.L=eval(src)},L.toString());
const A=await p.evaluate(()=>{const mech=L('mechanistic'),disc=L('discursive');
 return {fails:anchorIn('Sam misses that the rule fails at extremes, because cold stops it.','extremes'),lacks:anchorIn('The patient lacks insulin, so glucose stays high.','insulin'),not:anchorIn('It is not the delay that matters here.','delay'),
  plain:socCheck('the delay means the output rises after a few seconds because the cause comes first',['delay','output rises'],mech,{strict:true}).pass,
  disc:socCheck('the delay means the output rises after a few seconds because the cause comes first',['delay','output rises'],disc,{strict:true}).pass,
  discNamed:socCheck('the delay in the Hull case means the output rises later because the cause comes first',['delay','output rises'],disc,{strict:true,extra:'A factory in Hull changes its input.'}).pass,
  defence:socCheck('The objection fails because the rule fails at extremes only, and the data come from a mild range.',['extremes'],mech,{need:1,negOk:true}).pass}});
ok('"fails" and "lacks" no longer read as denying the term after them; "not" still does',A.fails===true&&A.lacks===true&&A.not==='neg',JSON.stringify(A));
ok('a correct plain-words answer passes on a mechanism topic; debate topics still need a name, which the case can supply',A.plain&&!A.disc&&A.discNamed,JSON.stringify(A));
ok('in a defence, a rejected term still counts as used',A.defence);
const D=await p.evaluate(()=>{S.lecture=L('mechanistic');saveStudied(S.lecture);
 const sk={id:'K1',kind:'core',text:'t',terms:['delay'],section:0,diag:null,pass:0,fails:0,asked:0},c={id:'K1',anchors:['delay','output rises'],syn:{},traps:[],checks:{},commits:{},probe:'p',unprompted:'u',model:'The output rises after a delay.',why:'Why?',narrow1:'n1',narrow2:'n2',narrow2Answer:'cause',breakQ:'',breakAnchors:[]};
 const base=()=>({v:1,key:studiedKey(S.lecture),lectureId:S.lecture.id,topic:S.lecture.topic,discipline:'lifesci',skills:[{...sk}],cart:{skills:[c],flawed:{problem:'P',steps:['a','b','c'],wrong:1,why:'Because b skips the delay.',fix:'b after the delay'},synthesis:'s'},devils:[{issue:'m',holder:'',q:'Sam in Hull misapplies it.',terms:['extremes'],model:'The rule fails at extremes.',misuse:true,tries:0}],devilsPassed:[],level:2,checks:0,turns:0,done:{},history:[],audit:[],stage:'drill',credited:[]});
 const out={};let s=S.soc=base();s.turn={kind:'probe',skill:'K1',q:'p'};let r=socAnswer('The output rises after the delay because the cause comes first.',50);
 out.guessDone=(s.done.probe||[]).includes('K1');out.why=s.turn?.kind;r=socAnswer('Because the signal needs time to travel, so the output rises later.',75);out.afterWhy=(s.done.probe||[]).includes('K1');
 s=S.soc=base();s.turn={kind:'probe',skill:'K1',q:'p'};r=socAnswer("I'm stuck.",50);out.stuckNotes=r.notes.length;
 s=S.soc=base();s.level=4;s.turn={kind:'devil',devil:0,q:'q'};r=socAnswer('He did it wrong in some way that I cannot quite explain here at all.',75);out.dev1=r.msg;s.turn={kind:'devil',devil:0,q:'q'};r=socAnswer('He did it wrong in some way that I cannot quite explain here at all.',75);out.dev2=[r.msg,r.reveal];
 return out});
ok('2.0: a guessed right answer counts straight away, with no forced why',D.guessDone&&D.why!=='why',JSON.stringify(D));
ok('"I\'m stuck" gets no "write a full sentence" note',D.stuckNotes===0);
ok('a failed challenge says what to do, and a misapplication shows its answer at the end',/Say exactly what the person missed/.test(D.dev1)&&/didn't hold up/.test(D.dev2[0])&&D.dev2[1]==='The rule fails at extremes.',JSON.stringify(D));
const F=await p.evaluate(async()=>{const s=S.soc;s.stage='teach';s.level=5;s.fixTap={tries:2,found:false,picks:[0,2]};s.devils=[];s.audit=[];
 const real=window.ai;window.ai=async()=>({items:[],synthesis:{verdict:'pass',why:'w',missing:[]},fix:{verdict:'pass',why:'w'}});await socAudit('a synthesis of the whole topic in a few sentences right here now','b after the delay, since b skipped it',75);window.ai=real;
 return {stage:s.stage,mastered:!!s.mastered,msg:s.last.msg}});
ok('missing the faulty line ends the drill clearly instead of a dead end',F.stage==='done'&&!F.mastered&&/didn't find the faulty line/.test(F.msg),JSON.stringify(F));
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
