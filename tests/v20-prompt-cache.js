// Version 2.0: every call about a lecture opens with the same text (house style, sources, lecture), so providers can serve
// it from their prompt cache. The opening is checked byte for byte, the marks are stripped for providers that cache on their own,
// Anthropic gets cache breakpoints, and the share of text read from cache is shown.
const APP=require('./_app');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const SRC='In Stoic ethics, the Stoics held that only virtue is good. Externals such as health and wealth are preferred indifferents. Assent is the act of accepting an impression as true, and it is up to us. Epictetus taught that we should distinguish what is up to us from what is not. '.repeat(6);
const lec={topic_mode:'discursive',title:'Stoic ethics',overview:'o',breadth:[],sections:[1,2,3].map(n=>({heading:`Part ${n}`,teaching:`The Stoics held that only virtue is good, part ${n}. Assent is up to us.`,sources:['S1'],confidence:'high',check:{question:'q',answer:'a'}})),coreIdeas:[{id:'K1',idea:'Only virtue is good.',terms:['virtue']}],keyTerms:[],conflicts:[],debates:[],gaps:[],mustRemember:[],prerequisites:[],unlocks:[],claimUpdates:[]};
const work={challenges:[1,2,3].map(n=>({stepTitle:'s'+n,type:'text',sourceEvidence:'Assent is the act of accepting an impression as true',scenarioOrFlawedText:'Invented: Marcus, 1 May.',question:`Step ${n}: Marcus faces a loss. Apply Epictetus on assent.`,_secretFlawOrMechanism:'x',hint1:'h',hint2:'h'}))};
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const sent=[];
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;sent.push({t,stream:!!q.stream,inc:q.stream_options?.include_usage});
  const o=/lecturer preparing/.test(t)?lec:/strict fact-checker/.test(t)?{total:2,problems:[]}:/Write study cards/.test(t)?{reviewCards:[],flashcards:[]}:/examiner writing a 3-step/.test(t)?work:/answer key of each workout step/.test(t)?{steps:[]}:{};
  const usage={prompt_tokens:4000,prompt_cache_hit_tokens:sent.length>1?3000:0,completion_tokens:100};
  if(q.stream){const body=`data: ${JSON.stringify({choices:[{delta:{content:JSON.stringify(o)}}]})}\n\ndata: ${JSON.stringify({choices:[],usage})}\n\ndata: [DONE]\n\n`;return r.fulfill({status:200,headers:{...H,'content-type':'text/event-stream'},body})}
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(o)}}],usage},headers:H})}
 if(u.includes('anthropic')){const q=JSON.parse(r.request().postData());sent.push({anthropic:q.messages[0].content});return r.fulfill({json:{content:[{type:'text',text:'{"ok":true}'}],usage:{input_tokens:200,cache_read_input_tokens:1800}},headers:H})}
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(SRC=>{showTab('workbench');S.ai.p.deepseek={key:'K',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.dailyCap=0;S.ai.depth=1;S.ai.warmup=false;persistAI();renderAIQuick();setDiscipline('philosophy');$('topic').value='Stoic ethics';
 S.cards=[{id:'a',checked:true,badge:'STANFORD ENCYCLOPEDIA OF PHILOSOPHY',title:'Stoicism',text:SRC}];renderCards()},SRC);
await p.click('#lecBtn');await p.waitForFunction(()=>S.lecture&&S.lecture.claimStat,null,{timeout:10000});
await p.evaluate(()=>{setView('workout');$('genBtn').click()});await p.waitForFunction(()=>S.cartridge&&S.cartridge.length===3,null,{timeout:10000});await p.waitForTimeout(300);
const pick=re=>sent.find(x=>x.t&&re.test(x.t))?.t||'';
const L=pick(/lecturer preparing/),C=pick(/strict fact-checker/),K=pick(/Write study cards/),W=pick(/examiner writing a 3-step/),T=pick(/answer key of each workout step/);
const P=await p.evaluate(()=>{const a=plainPrompt(studyPrefix(S.lecture,false)),b=plainPrompt(studyPrefix(S.lecture));return {src:a.slice(0,a.indexOf('=== TASK ===')),lec:b.slice(0,b.indexOf('=== TASK ==='))}});
ok('the lecture call opens with house style and the sources',L.startsWith(P.src)&&/^House style/.test(L)&&L.includes('Assent is the act'),String(P.src.length));
ok('the claim check, cards, workout and answer check all open with the same sources, byte for byte',[C,K,W,T].every(t=>t&&t.startsWith(P.src)),JSON.stringify([C,K,W,T].map(t=>t.startsWith(P.src))));
ok('calls after the lecture also share the lecture itself',[K,W,T].every(t=>t.startsWith(P.lec))&&P.lec.length>P.src.length+200,JSON.stringify([K,W,T].map(t=>t.startsWith(P.lec))));
ok('the claim check never sees the lecture block, so AI-knowledge sections are never judged against sources',!C.startsWith(P.lec));
ok('cache marks are removed before sending, and the task comes after the shared part',sent.every(x=>!x.t||!x.t.includes('␞'))&&/=== TASK ===\nWrite study cards/.test(K));
ok('replies are still checked against the right shape',await p.evaluate(K=>shapeOf(K)?.[0]==='cards',K));
ok('DeepSeek streaming asks for usage, so cache hits are counted',sent.filter(x=>x.stream).every(x=>x.inc===true)&&sent.some(x=>x.stream));
const U=await p.evaluate(()=>{const u=usage();return {pct:Math.round(u.cachedTok/u.inTok*100),line:$('usageLine').textContent}});
ok('the usage line says how much was read from the cache',U.pct>50&&/read from your provider's cache/.test(U.line),JSON.stringify(U));
// Anthropic: each shared part becomes a content block with a cache breakpoint.
const A=await p.evaluate(async()=>{S.ai.p.anthropic={key:'K',model:'claude-sonnet-5-5'};const cfg=provCfg('anthropic');const pr=studyPrefix(S.lecture)+'Say ok. '+'x'.repeat(10);await ai(pr,{cfg,fresh:true});return 1});
const blocks=sent.find(x=>x.anthropic)?.anthropic||[];
ok('Anthropic gets the sources and lecture as cached blocks, then the task',blocks.length===3&&blocks[0].cache_control?.type==='ephemeral'&&blocks[1].cache_control?.type==='ephemeral'&&!blocks[2].cache_control&&/Reply with the JSON object only/.test(blocks[2].text)&&/Sources:/.test(blocks[0].text),JSON.stringify(blocks.map(b=>[b.text.length,!!b.cache_control])));
console.log('errs',errs);await b.close()})();
