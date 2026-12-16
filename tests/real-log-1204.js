// Real DeepSeek replies from 4 December 2026 (PRISM 1.10, propositional logic) that exposed bugs, kept passing:
// the drill tree named its skills S1–S7 and every one was dropped; a "state what" question and a "definition of" mention were
// flagged as recall; derivations weren't seen as fresh cases; and every prerequisite check had its answer first.
const APP=require('./_app');const fs=require('fs');const path=require('path');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const E=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','2026-12-04-propositional-logic.json'),'utf8')).entries;
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const R=await p.evaluate(E=>{const lec=JSON.parse(E[2].reply),l={...lec,topic:'propositional logic',discipline:'philosophy',topicMode:normMode(lec.topic_mode,'philosophy'),source:''},out={};
 out.mode=l.topicMode;
 for(const k of [7,8]){const r=JSON.parse(E[k].reply),ids=[...E[k].prompt.matchAll(/^(K\d+|P\d+|D\d+) \(([a-z]+)\): (.*)$/gm)].map(m=>({id:m[1],kind:m[2],text:m[3],terms:[]})),cart=socValidate(r,ids,l);
  out['t'+k]={kept:cart.skills.length,of:ids.length,exact:cart.skills.reduce((n,s)=>n+Object.keys(s.checks).length,0),rewrite:Object.keys(checkDrillTree(cart,l)),misuse:cart.misuse.length,flawed:!!cart.flawed};}
 out.recall=checkWorkout(JSON.parse(E[13].reply).challenges,lectureText(l),'propositional logic','philosophy',[],{lecture:lectureText(l),applied:true,inventOk:true}).filter(x=>/recall/.test(x));
 out.gates=cleanPrereqs(JSON.parse(E[0].reply).prereqs,'propositional logic').map(x=>x.gate.answer);
 const pr=socPrompt(l,[{id:'K1',kind:'core',text:'a'},{id:'K2',kind:'core',text:'b'}],'philosophy');out.ids=/Write exactly 2 skills, one for each line below, and set each skill's "id" to that line's id \(K1, K2\)/.test(pr);out.movesApart=/These moves are not subskills/.test(pr);
 out.strong=[DISGUISED.test('A colleague asks you to define the material conditional.'),DISGUISED.test("Compare the Wikipedia overview's definition of propositional logic with this case: P is false.",'A Leeds lease, P false, Q true.','')];
 return out},E);
ok('the real lecture is classed as a formal procedure, not as debate',R.mode==='formal_procedural');
ok('renamed skill ids no longer throw the questions away',R.t7.kept===6&&R.t8.kept===6&&R.t8.exact>=6,JSON.stringify([R.t7,R.t8]));
ok('real derivations and formula cases count as fresh, so no needless rewrite',R.t7.rewrite.length===0&&R.t8.rewrite.length===0,JSON.stringify([R.t7.rewrite,R.t8.rewrite]));
ok('a mention of a "definition" or a "state what" in an application question is not recall',R.recall.length===0,JSON.stringify(R.recall));
ok('"define X" as an instruction still counts as recall; a mention does not',R.strong[0]===true&&R.strong[1]===false,JSON.stringify(R.strong));
ok('prerequisite check answers are spread over positions, not always first',new Set(R.gates).size>1&&!R.gates.every(g=>g===0),JSON.stringify(R.gates));
ok('the drill prompt names the ids to use and keeps the moves apart from the subskills',R.ids&&R.movesApart);
// Opening the drill again while questions are being written waits for the same call.
const D=await p.evaluate(async()=>{let n=0;const real=window.ai;window.ai=async()=>{n++;await new Promise(r=>setTimeout(r,300));return {skills:[]}};
 S.lecture={id:'Lx',topic:'Ego depletion',discipline:'psychology',sections:[{heading:'h',teaching:'Baumeister proposed the strength model.',check:{question:'q',answer:'a'}}],coreIdeas:[{id:'K1',idea:'Self-control is limited.',terms:['self-control']},{id:'K2',idea:'It recovers.',terms:['recovers']}],source:''};saveStudied(S.lecture);
 S.soc={v:1,key:studiedKey(S.lecture),lectureId:'Lx',topic:'Ego depletion',discipline:'psychology',skills:socSkills(S.lecture),diag:[],stage:'prep',level:1,checks:0,turns:0,done:{},history:[],audit:[],devils:[],devilsPassed:[],credited:[]};
 await Promise.all([socPrepare(),socPrepare(),socPrepare()]);const first=n;S.soc.stage='prepfail';
 let fresh=null;window.ai=async(pr,o)=>{fresh=o?.fresh;return {skills:[]}};await socPrepare();window.ai=real;return {calls:first,retryFresh:fresh}});
ok('opening the drill again while questions are written never pays twice',D.calls===1,JSON.stringify(D));
ok('after a failed tree, trying again asks the model afresh instead of reusing the bad reply',D.retryFresh===true,JSON.stringify(D));
console.log('errs',errs);await b.close()})();
