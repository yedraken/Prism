// Cancelling, stalled replies, unreadable replies, and keeping practice questions that pass their checks.
const APP=require('./_app');const {chromium}=require('playwright');const http=require('http');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{let mode='',hits=0,closed=0;const chunk=t=>`data: ${JSON.stringify({choices:[{delta:{content:t}}]})}\n\n`,whole=t=>JSON.stringify({choices:[{message:{content:t}}]});
const srv=http.createServer((q,s)=>{const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(q.method==='OPTIONS'){s.writeHead(204,H);return s.end()}q.resume();q.on('end',()=>{hits++;s.on('close',()=>{if(!s.writableEnded)closed++});
 const json=()=>s.writeHead(200,{...H,'content-type':'application/json'}),sse=()=>s.writeHead(200,{...H,'content-type':'text/event-stream'});
 if(mode==='slow')return;
 if(mode==='stall'){sse();return void s.write(chunk('{"ok":'))}
 if(mode==='bodystall'){json();return void s.write('{"choices"')}
 if(mode==='alive'){json();let n=0;const t=setInterval(()=>{s.write('\n');if(++n===8){clearInterval(t);s.end(whole('{"ok":1}'))}},150);return}
 if(mode==='badonce'){json();return s.end(whole(hits===1?'{"ok":':'{"ok":1}'))}
 json();s.end(whole('{"ok":'));})});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(base=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash',base};S.ai.active='deepseek';S.ai.strong=null;S.ai.dailyCap=0},`http://127.0.0.1:${srv.address().port}`);
const call=(m,o={},limits={})=>{mode=m;hits=0;return p.evaluate(async({o,limits})=>{Object.assign(STALL,{start:180000,mid:60000},limits);const t=performance.now(),opt={fresh:true};if(o.stream)opt.onText=()=>{};if(o.cancel){const c=new AbortController();opt.signal=c.signal;setTimeout(()=>c.abort(),o.cancel)}
 let out;try{out=(await ai('reliability '+Math.random(),opt)).ok}catch(e){out=e.name==='AbortError'?'cancelled':e.message}return {out,ms:performance.now()-t}},{o,limits})};
let r=await call('slow',{cancel:300});await p.waitForTimeout(100);ok('Cancel stops a normal call at once, and hangs up',r.out==='cancelled'&&r.ms<1500&&closed===1,JSON.stringify(r));
r=await call('stall',{stream:true,cancel:300});ok('and a streamed one',r.out==='cancelled'&&r.ms<1500,JSON.stringify(r));
r=await call('stall',{stream:true},{mid:400});ok('a stream that goes quiet ends with a reason',/stopped sending/.test(r.out)&&r.ms<3000&&hits===1,JSON.stringify(r));
r=await call('bodystall',{},{start:400});ok('so does a normal reply that goes quiet',/stopped sending/.test(r.out)&&r.ms<3000,JSON.stringify(r));
r=await call('alive',{},{start:500});ok('a slow reply that keeps the line open is left alone',r.out===1&&r.ms>1000,JSON.stringify(r));
r=await call('badonce');ok('unreadable JSON is asked for once more, with no stronger model set',r.out===1&&hits===2);
r=await call('bad');ok('and only once',/expected format|badly formed/.test(r.out)&&hits===2);
// Practice: three questions wanted, and one is rejected each time.
const practice=(plan)=>p.evaluate(async plan=>{const T=(i,covers)=>({question:`Case ${i}: a clinic number ${i} reports result ${i*7}. Explain what follows.`,answer:'Answer '+i,reason:'Reason '+i,operation:'op'+i,level:3,covers}),log=[];let n=0,round=0;const real=ai;
 ai=async t=>{if(t.startsWith('Set practice')){round++;const want=+(/Return exactly (\d+) new tasks/.exec(t)?.[1]||3);log.push('write '+want+(/must cover concept numbers ([\d, ]+)/.exec(t)?' cover '+/must cover concept numbers ([\d, ]+)/.exec(t)[1]:''));return {tasks:Array.from({length:want},()=>{n++;return T(n,[Math.min(n,3)>2&&round===1?3:round>1?3:n])})}}
  if(t.startsWith('Solve these')){const qs=JSON.parse(t.slice(t.indexOf('\n{')+1)).questions;log.push('solve '+qs.length);return {solutions:qs.map(q=>({answer:'a',problem:plan.unfair.some(i=>q.startsWith(`Case ${i}:`))?'Ambiguous':''}))}}
  if(t.startsWith('Compare each key')){const ts=JSON.parse(t.slice(t.indexOf('\n{')+1)).tasks;log.push('audit '+ts.length);return {checks:ts.map(q=>({pass:!plan.wrong.some(i=>q.question.startsWith(`Case ${i}:`)),reason:'r'}))}}throw Error('unexpected '+t.slice(0,40))};
 const u={name:'L',goal:'g',mode:'mechanism',skills:[1,2,3].map(i=>({id:'s'+i,name:'Skill '+i,criterion:'c'})),body:{edition:35,overview:'o',sections:[{title:'a',text:'b',evidence:[]}],why:'w',tasks:[]}},c={id:'c',title:'T',discipline:'lifesci',level:'intermediate',at:0,cumulative:0,pace:{...tempoDefaults(),questions:3},lessons:[u]};
 let err='';try{await preparePractice(c,u,document.createElement('button'))}catch(e){err=e.message}finally{ai=real}return {log:log.join(', '),got:u.body.tasks.map(t=>+/Case (\d+)/.exec(t.question)[1]),err}},plan);
r=await practice({unfair:[],wrong:[]});ok('a good set still takes three calls',r.log==='write 3, solve 3, audit 3'&&r.got.length===3,JSON.stringify(r));
r=await practice({unfair:[3],wrong:[]});ok('only the rejected question is written again, for the skill it covered',r.log==='write 3, solve 3, audit 2, write 1 cover 3, solve 1, audit 1'&&r.got.join()==='1,2,4',JSON.stringify(r));
r=await practice({unfair:[],wrong:[3,4]});ok('if its replacement fails too, you keep the ones that passed',r.got.join()==='1,2'&&!r.err,JSON.stringify(r));
r=await practice({unfair:[1,2,3,4,5,6],wrong:[]});ok('with nothing usable, it still says so',!r.got.length&&/did not pass review/.test(r.err),JSON.stringify(r));
console.log('errs',errs);await b.close();srv.closeAllConnections?.();srv.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
