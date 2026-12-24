// Real DeepSeek replies from 4 December 2026 (PRISM 1.10, propositional logic) that exposed bugs, kept passing:
// a "state what" question and a "definition of" mention were
// flagged as recall; and every prerequisite check had its answer first.
const APP=require('./_app');const fs=require('fs');const path=require('path');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const E=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','2026-12-04-propositional-logic.json'),'utf8')).entries;
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const R=await p.evaluate(E=>{const lec=JSON.parse(E[2].reply),l={...lec,topic:'propositional logic',discipline:'philosophy',topicMode:normMode(lec.topic_mode,'philosophy'),source:''},out={};
 out.mode=l.topicMode;
 out.recall=checkWorkout(JSON.parse(E[13].reply).challenges,lectureText(l),'propositional logic','philosophy',[],{lecture:lectureText(l),applied:true,inventOk:true}).filter(x=>/recall/.test(x));
 out.gates=cleanPrereqs(JSON.parse(E[0].reply).prereqs,'propositional logic').map(x=>x.gate.answer);
 out.strong=[DISGUISED.test('A colleague asks you to define the material conditional.'),DISGUISED.test("Compare the Wikipedia overview's definition of propositional logic with this case: P is false.",'A Leeds lease, P false, Q true.','')];
 return out},E);
ok('the real lecture is classed as a formal procedure, not as debate',R.mode==='formal_procedural');
ok('a mention of a "definition" or a "state what" in an application question is not recall',R.recall.length===0,JSON.stringify(R.recall));
ok('"define X" as an instruction still counts as recall; a mention does not',R.strong[0]===true&&R.strong[1]===false,JSON.stringify(R.strong));
ok('prerequisite check answers are spread over positions, not always first',new Set(R.gates).size>1&&!R.gates.every(g=>g===0),JSON.stringify(R.gates));
console.log('errs',errs);await b.close()})();
