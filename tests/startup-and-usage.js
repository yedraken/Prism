// A record that can't be drawn never stops the app opening, and AI usage counts what the provider says, thinking included.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const c=await b.newContext();let answer;
await c.route(/^https?:/,r=>r.request().url().includes('deepseek')?r.request().method()==='OPTIONS'?r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}}):r.fulfill({headers:{'access-control-allow-origin':'*'},...answer}):r.abort());
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const open=async()=>{await p.reload();await p.waitForFunction(()=>window.prismReady===true,null,{timeout:8000})};
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);ok('a healthy start reports nothing',await p.evaluate(()=>startFaults.length===0&&!$('toasts').textContent));
// 1. A damaged lecture, saved in the session.
await p.evaluate(async()=>{save('prism_vault',[{id:'v',title:'Note',content:'c'}]);S.lecture={id:'L',topic:'T',discipline:'lifesci',breadth:[null],sections:[{heading:'H',teaching:'T',sources:[]}]};S.tab='today';saveSession();await flushStore()});await open();
const A=await p.evaluate(()=>({f:startFaults,tab:S.tab,today:$('todayView').innerHTML.length>500,drive:!!$('drivePanel'),toast:$('toasts').textContent,log:JSON.parse(localStorage.getItem('prism_errors')||'[]').some(e=>/^start: the lecture/.test(e.where)),vault:vault().length}));
ok('a lecture that can\'t be drawn leaves the rest of the app working',A.f.includes('the lecture')&&A.tab==='today'&&A.today&&A.drive&&A.vault===1,JSON.stringify(A).slice(0,300));
ok('its place says so, and the sidebar is complete',await p.evaluate(()=>/couldn't be shown/.test($('lectureView').textContent)&&!!$('targets').textContent&&startFaults.join()==='the lecture'));
ok('you are told, and diagnostics has the details',/couldn't load .*the lecture/.test(A.toast)&&A.log);
// 2. The page you had open is the one that's damaged.
await p.evaluate(async()=>{S.lecture=null;S.tab='guided';saveSession();save('prism_guided_v3',[{id:'c',title:'Broken',discipline:'nosuch',at:0,lessons:[{name:'x',goal:'g',skills:[{id:'s',name:'n',criterion:'c'}],phase:9,body:{tasks:[]}}]}]);await flushStore()});await open();
ok('if the last page fails, the app still opens and can be used',await p.evaluate(()=>startFaults.length>0&&window.prismReady&&savedCourses().length===1));
await p.click('.tab[data-tab=vault]');ok('and the menu works',await p.isVisible('#vaultList'));
await p.evaluate(async()=>{drop('prism_guided_v3');await flushStore()});
// 3. Usage, for each provider's way of reporting it.
const N=await p.evaluate(()=>[{prompt_tokens:1000,completion_tokens:12000,completion_tokens_details:{reasoning_tokens:11000}},{promptTokenCount:900,candidatesTokenCount:100,thoughtsTokenCount:700},{input_tokens:800,output_tokens:600}].map(u=>{const m={};noteUsage(m,u);return [m.inTok,m.outTok]}));
ok('DeepSeek and OpenAI, Gemini, and Anthropic output all include thinking',JSON.stringify(N)==='[[1000,12000],[900,800],[800,600]]',JSON.stringify(N));
const spend=()=>p.evaluate(async()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;const t=usage().tokens;await ai('usage '+Math.random(),{fresh:true,onText:window.streamIt?()=>{}:undefined});return usage().tokens-t});
answer={json:{choices:[{message:{content:'{"ok":1}',reasoning_content:'x'.repeat(4000)}}],usage:{prompt_tokens:1000,completion_tokens:12000}}};ok('a call is counted at what the provider reports',await spend()===13000);
answer={contentType:'text/event-stream',body:'data: {"choices":[{"delta":{"reasoning_content":"thinking"}}]}\n\ndata: {"choices":[{"delta":{"content":"{\\"ok\\":1}"}}]}\n\ndata: {"choices":[],"usage":{"prompt_tokens":500,"completion_tokens":2500}}\n\ndata: [DONE]\n\n'};
await p.evaluate(()=>{window.streamIt=true});ok('so is a streamed one',await spend()===3000);
await p.evaluate(()=>{window.streamIt=false});answer={json:{choices:[{message:{content:'{"ok":1}',reasoning_content:'x'.repeat(4000)}}]}};const est=await spend();ok('with no figures, thinking is still estimated',est>1000&&est<1020,String(est));
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
