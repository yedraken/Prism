const APP=require('./_app');
const {chromium,devices}=require('playwright');
const A='Mercury orbits the Sun every 87.97 days and its core fills about 85 percent of the planet radius according to MESSENGER gravity measurements taken in orbit.';
const B='Mercury orbits the Sun quickly and older textbooks state that its core fills about 75 percent of the planet radius based on Mariner flyby estimates.';
const C='Mercury has been called a dead world because its surface shows no volcanic activity today, though some geologists describe the planet as tectonically alive.';
const D='The word alive for Mercury refers here to recent thrust faulting from global contraction rather than to volcanic activity of any modern kind.';
const lec={title:'Mercury',overview:'Small and dense.',breadth:[{angle:'Core',why:'density'},{angle:'Surface',why:'history'}],sections:[{heading:'Core',teaching:'Large core.',sources:['S1','S2']},{heading:'Surface',teaching:'Old surface.',sources:['S3','S4']},{heading:'Orbit',teaching:'Fast.',sources:['S1']}],conflicts:[
{issue:'Core size',section:1,positions:[{sources:['S1'],claim:'85%',quote:'its core fills about 85 percent of the planet radius'},{sources:['S2'],claim:'75%',quote:'its core fills about 75 percent of the planet radius'}]},
{issue:'Is Mercury alive',section:2,positions:[{sources:['S3'],claim:'Dead',quote:'called a dead world because its surface shows no volcanic activity'},{sources:['S4'],claim:'Active',quote:'recent thrust faulting from global contraction'}]},
{issue:'Invented dispute',section:3,positions:[{sources:['S1'],claim:'x',quote:'this sentence was never written by anybody at all'},{sources:['S2'],claim:'y',quote:'older textbooks state that its core fills'}]}]};
(async()=>{const b=await chromium.launch();const log=[],web=[];
const c=await b.newContext({viewport:{width:1280,height:900},colorScheme:'dark'});const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
 if(u.includes('openalex')){web.push(u);return r.fulfill({json:{results:[{title:'Mercury interior from MESSENGER',publication_year:2024,cited_by_count:300,doi:'https://doi.org/10.1/x',abstract_inverted_index:Object.fromEntries('Mercury core radius of about 85 percent measured with gravity data from orbit around the planet in this study of the innermost planet and its large iron interior using radio tracking data over several years of operations'.split(' ').map((w,i)=>[w+(i>5?'':''),[i]]))}]},headers:cors})}
 if(u.includes('crossref')){return r.fulfill({json:{message:{items:[]}},headers:cors})}
 if(u.includes('deepseek')){const body=JSON.parse(r.request().postData()).messages[0].content;log.push(body.slice(0,50));let o=lec;
  if(/why sources disagree/.test(body))o={disputes:[{id:'D1',cause:'data',why:'Newer orbital data replaced flyby estimates.',stakes:3,whatWouldSettle:'Direct gravity field data',searchQuery:'Mercury core radius'},{id:'D2',cause:'definition',why:'They use alive differently.',stakes:1,whatWouldSettle:'',searchQuery:'x'}]};
  if(/Decide which side/.test(body)){const side=body.includes('Side 0: 85%')?0:1;o={evidence:[{ref:'E1',side,quote:'Mercury core radius of about 85 percent measured with gravity',note:'Agrees with orbital data.'}]}}
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}]},headers:cors})}return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(({A,B,C,D})=>{S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';renderAIQuick();document.getElementById('topic').value='Mercury';setDiscipline('physsci');
 S.cards=[{id:'a',checked:true,badge:'WIKIPEDIA · OVERVIEW',title:'A',text:A},{id:'b',checked:true,badge:'REFERENCE · SITE',title:'B',text:B},{id:'c',checked:true,badge:'WIKIPEDIA · DETAILED SECTIONS',title:'C',text:C},{id:'d',checked:true,badge:'CROSSREF · P',title:'D',text:D,year:2001,cited:9}];renderCards()},{A,B,C,D});
await p.click('#lecBtn');await p.waitForSelector('.lec');
const st=await p.evaluate(()=>S.lecture.conflicts.map(c=>({i:c.issue,v:c.verdict,d:c.depth,m:c.margin,cl:c.closed,sc:c.positions.map(x=>x.score),ex:c.positions.map(x=>x.extra.length),r:c.positions[0].reasons})));
console.log(JSON.stringify(st,null,0));console.log('dropped',await p.evaluate(()=>S.lecture.dropped),'ai calls',log.length,'web',web.length,log.map(x=>x.slice(0,30)));
console.log('banner',await p.textContent('.banner'),'disputed chips',await p.$$eval('.chip.warn',x=>x.map(e=>e.textContent)));
await p.evaluate(()=>document.getElementById('disputes').scrollIntoView());await p.waitForTimeout(100);await p.screenshot({path:'d1.png'});
// depth off
log.length=0;await p.evaluate(()=>{S.ai.depth=1;S.lecture=null});await p.evaluate(()=>renderBudget());await p.click('#lecBtn');await p.waitForTimeout(400);console.log('depth1 calls',log.length,'verdict',await p.evaluate(()=>S.lecture.conflicts[0].verdict));
console.log('errs',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
