// Every AI provider's request, checked without real keys: the exact URL, headers and body sent, the parsed reply,
// the error messages, the claude.ai artifact viewer, mixed content, and the Android bridge path.
const APP=require('./_app');const fs=require('fs');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
const sse=events=>events.map(e=>'data: '+JSON.stringify(e)+'\r\n\r\n').join('');
const ANSWER={answer:'Mercury',parts:['a','b']}, A=JSON.stringify(ANSWER);
(async()=>{const b=await chromium.launch();const c=await b.newContext();let next=null;const sent=[];
await c.route(/generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.deepseek\.com|api\.openai\.com|192\.168\.1\.5/,async r=>{
 const q=r.request();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:CORS});
 sent.push({url:q.url(),headers:q.headers(),body:q.postData()?JSON.parse(q.postData()):null});
 return next?next(r):r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const call=(prov,model,opt={})=>p.evaluate(async([prov,model,opt])=>{S.ai.active=prov;S.ai.p[prov]={key:prov==='gemini'?'GK-123':'SK-456',model};S.ai.strong=null;S.ai.dailyCap=0;await clearCache();
 const meta={};try{const v=await ai('Reply in strict JSON about Mercury '+Math.random(),{...opt,fresh:true,onText:opt.stream?()=>{}:undefined});return {v,meta:opt.meta}}catch(e){return {err:e.message}}},[prov,model,opt]);
const last=()=>sent[sent.length-1];

// ---------- Gemini: the native streaming API, x-goog-api-key, thinking level, thoughts skipped ----------
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([
 {candidates:[{content:{role:'model',parts:[{text:'Weighing the planets first.',thought:true}]}}]},
 {candidates:[{content:{role:'model',parts:[{text:A.slice(0,12)}]}}]},
 {candidates:[{content:{role:'model',parts:[{text:A.slice(12)}]},finishReason:'STOP'}],usageMetadata:{totalTokenCount:40}}])});
let r=await call('gemini','models/gemini-4-hydrogen ',{stream:true});const g=last();
ok('gemini: exact URL, model prefix and spaces cleaned',g.url==='https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse',g.url);
ok('gemini: x-goog-api-key, no Bearer header',g.headers['x-goog-api-key']==='GK-123'&&!g.headers.authorization&&g.headers['content-type']==='application/json',JSON.stringify(g.headers));
const gc=g.body.generationConfig;
ok('gemini: body has contents, systemInstruction and generationConfig',g.body.contents[0].role==='user'&&/Mercury/.test(g.body.contents[0].parts[0].text)&&/JSON/.test(g.body.systemInstruction.parts[0].text)&&gc.temperature===1,JSON.stringify(g.body).slice(0,200));
ok('gemini: maxOutputTokens at least 16384',gc.maxOutputTokens>=16384,String(gc.maxOutputTokens));
ok('gemini: thinkingLevel low for lectures, no thinkingBudget',gc.thinkingConfig?.thinkingLevel==='low'&&!('thinkingBudget' in gc.thinkingConfig),JSON.stringify(gc.thinkingConfig));
ok('gemini: thought parts skipped, text parsed',JSON.stringify(r.v)===A,JSON.stringify(r));
r=await call('gemini','gemini-4-hydrogen',{strong:true});ok('gemini: important jobs use high, never minimal',last().body.generationConfig.thinkingConfig.thinkingLevel==='high');
r=await call('gemini','gemini-4-hydrogen',{job:'workout'});ok('gemini: thinking "off" becomes low, since Gemini 4 rejects minimal',last().body.generationConfig.thinkingConfig.thinkingLevel==='low');
r=await call('gemini','gemini-2.5-flash');ok('gemini: older models get no thinking level',!last().body.generationConfig.thinkingConfig);
r=await call('gemini','');ok('gemini: an empty saved model uses the default',/models\/gemini-4-hydrogen:/.test(last().url),last().url);
const think=await p.evaluate(async()=>{S.ai.p.gemini={key:'GK',model:'gemini-4-hydrogen'};S.ai.active='gemini';await clearCache();const opt={fresh:true,job:'lecture',onText:()=>{}};await ai('strict JSON '+Math.random(),opt);return opt.meta.reasoning});
ok('gemini: thoughts kept for the AI log, not the reply',think==='Weighing the planets first.',think);
// Cut off at the output limit.
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{candidates:[{content:{parts:[{text:'{"answer":"Merc'}]},finishReason:'MAX_TOKENS'}]}])});
r=await call('gemini','gemini-4-hydrogen');ok('gemini: MAX_TOKENS reported as cut off',/cut off at its output limit/.test(r.err),r.err);
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{candidates:[{content:{parts:[{text:'thinking...',thought:true}]},finishReason:'MAX_TOKENS'}]}])});
r=await call('gemini','gemini-4-hydrogen');ok('gemini: all thinking, no reply, says so',/whole output allowance on thinking/.test(r.err),r.err);
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{promptFeedback:{blockReason:'SAFETY'}}])});
r=await call('gemini','gemini-4-hydrogen');ok('gemini: blocked prompt explained',/blocked this request \(SAFETY\)/.test(r.err),r.err);
// Error statuses carry Google's own words plus a hint.
const gerr=(status,message)=>r=>r.fulfill({status,headers:{...CORS,'content-type':'application/json'},body:JSON.stringify([{error:{code:status,message,status:'X'}}])});
for(const [st,msg,hint] of [[400,'API key not valid. Please pass a valid API key.','request'],[401,'Request had invalid authentication credentials.','key is wrong'],[403,'Permission denied.','isn\'t allowed'],[404,'models/gemini-9 is not found for API version v1beta','model name is wrong'],[429,'Resource has been exhausted (e.g. check quota).','rate limit, or no credit'],[503,'The model is overloaded.','having trouble']]){
 next=gerr(st,msg);r=await call('gemini','gemini-9');ok(`gemini: ${st} shows Google's message and a hint`,r.err.includes(`(${st})`)&&r.err.includes(msg)&&r.err.includes(hint),r.err)}

// ---------- Network and CORS failures ----------
next=r=>r.abort('failed');r=await call('gemini','gemini-4-hydrogen');
ok('no response: says network or CORS',/No reply reached PRISM from Google Gemini\. This is a network or CORS problem/.test(r.err),r.err);
// A real browser rejects an error reply that lacks CORS headers, exactly like a failed request. Playwright's mock skips that check, so it is simulated by a failed request.
next=r=>r.abort('failed');r=await call('deepseek','deepseek-flsh');
ok('error reply without CORS headers: points at the model name',/network or CORS/.test(r.err)&&/wrong model name \("deepseek-flsh"\)/.test(r.err),r.err);
r=await p.evaluate(async()=>{S.ai.active='gemini';S.ai.p.gemini={key:'GK‘bad’',model:'gemini-4-hydrogen'};await clearCache();try{await ai('strict JSON '+Math.random(),{fresh:true})}catch(e){return e.message}});
ok('a key with a curly quote is explained',/can't be sent/.test(r),r);

// ---------- Anthropic: browser access header ----------
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{type:'message_start',message:{}},{type:'content_block_delta',index:0,delta:{type:'text_delta',text:A.slice(0,9)}},{type:'content_block_delta',index:0,delta:{type:'text_delta',text:A.slice(9)}},{type:'message_delta',delta:{stop_reason:'end_turn'}}])});
r=await call('anthropic','claude-sonnet-5-5',{stream:true});const an=last();
ok('anthropic: URL and the three required headers',an.url==='https://api.anthropic.com/v1/messages'&&an.headers['x-api-key']==='SK-456'&&an.headers['anthropic-version']==='2023-06-01'&&an.headers['anthropic-dangerous-direct-browser-access']==='true',JSON.stringify(an.headers));
ok('anthropic: model, stream and max_tokens in the body, reply parsed',an.body.model==='claude-sonnet-5-5'&&an.body.stream===true&&an.body.max_tokens>=8000&&JSON.stringify(r.v)===A,JSON.stringify(r));
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'application/json'},body:JSON.stringify({content:[{type:'thinking',thinking:'x'},{type:'text',text:A}],stop_reason:'end_turn'})});
r=await call('anthropic','claude-sonnet-5-5');ok('anthropic: non-streamed reply skips thinking blocks',JSON.stringify(r.v)===A,JSON.stringify(r));
next=r=>r.fulfill({status:401,headers:{...CORS,'content-type':'application/json'},body:JSON.stringify({type:'error',error:{type:'authentication_error',message:'invalid x-api-key'}})});
r=await call('anthropic','claude-sonnet-5-5');ok('anthropic: 401 shows the message and the key hint',/invalid x-api-key/.test(r.err)&&/key is wrong/.test(r.err),r.err);

// ---------- DeepSeek and OpenAI: Bearer, streaming, length cut-off, credit ----------
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{choices:[{delta:{reasoning_content:'hmm'}}]},{choices:[{delta:{content:A.slice(0,5)}}]},{choices:[{delta:{content:A.slice(5)},finish_reason:'stop'}]}])+'data: [DONE]\n\n'});
r=await call('deepseek','deepseek-flash',{stream:true});const ds=last();
ok('deepseek: URL, Bearer key, model, stream, thinking',ds.url==='https://api.deepseek.com/chat/completions'&&ds.headers.authorization==='Bearer SK-456'&&ds.body.model==='deepseek-flash'&&ds.body.stream===true&&ds.body.thinking?.type==='enabled'&&JSON.stringify(r.v)===A,JSON.stringify([ds.body.thinking,r]));
next=r=>r.fulfill({status:200,headers:{...CORS,'content-type':'text/event-stream'},body:sse([{choices:[{delta:{content:'{"answer":"Mer'},finish_reason:'length'}]}])});
r=await call('openai','gpt-6-luna',{stream:true});ok('openai: finish_reason length reported as cut off',last().url==='https://api.openai.com/v1/chat/completions'&&/cut off at its output limit/.test(r.err),r.err);
next=r=>r.fulfill({status:402,headers:{...CORS,'content-type':'application/json'},body:JSON.stringify({error:{message:'Insufficient Balance',type:'unknown_error'}})});
r=await call('deepseek','deepseek-flash');ok('deepseek: 402 shows "Insufficient Balance" and the credit hint',/Insufficient Balance/.test(r.err)&&/no credit/.test(r.err),r.err);
const models=await p.evaluate(()=>[provCfg('openai').model,(()=>{S.ai.p.custom={base:' https://my.server/v1/ ',model:'models/llama'};const c=provCfg('custom');return c.base+' '+c.model})()]);
ok('saved base address and model tidied',models[1]==='https://my.server/v1 llama',JSON.stringify(models));

// ---------- Mixed content and local servers ----------
const html=fs.readFileSync(require('path').resolve(__dirname,'../app/src/main/assets/index.html'),'utf8');
next=r=>r.abort('blockedbyclient'); // The browser blocks both before any reply arrives.
for(const [host,label] of [['https://studyhost.test/prism.html','https page'],['https://abc123.claudeusercontent.com/prism.html','artifact viewer']]){
 await c.route(host,r=>r.fulfill({status:200,headers:{'content-type':'text/html'},body:html}));
 const q=await c.newPage();await q.goto(host);await q.waitForFunction(()=>window.prismReady===true);
 const msg=await q.evaluate(async label=>{S.ai.dailyCap=0;if(label==='https page'){S.ai.active='custom';S.ai.p.custom={base:'http://192.168.1.5:11434/v1',model:'llama3'}}else{S.ai.active='gemini';S.ai.p.gemini={key:'GK',model:'gemini-4-hydrogen'}}await clearCache();try{await ai('strict JSON '+Math.random(),{fresh:true})}catch(e){return e.message}},label);
 if(label==='https page')ok('mixed content: explains the http address on an https page',/plain http address/.test(msg),msg);
 else ok('claude.ai artifact viewer: says so, and that the key is fine',/artifact viewer, which blocks every connection/.test(msg)&&/key isn't the problem/.test(msg),msg);
 await q.close()}
next=r=>r.abort('connectionrefused');
r=await p.evaluate(async()=>{S.ai.active='ollama';S.ai.p.ollama={model:'llama3'};await clearCache();try{await ai('strict JSON '+Math.random(),{fresh:true})}catch(e){return e.message}});
ok('ollama: names OLLAMA_ORIGINS',/OLLAMA_ORIGINS set to \*/.test(r),r);
ok('no Content-Security-Policy blocks API hosts',!/Content-Security-Policy/i.test(html));

// ---------- Android: requests go through the bridge, in order: status, data, data, done ----------
const android=await b.newContext();const ap=await android.newPage();const aerr=[];ap.on('pageerror',x=>aerr.push(x.message));
let browserCalls=0;await android.route(/generativelanguage\.googleapis\.com|api\.anthropic\.com|api\.deepseek\.com/,r=>{browserCalls++;return r.abort()});
await ap.addInitScript(([A])=>{const calls=[];window.__bridgeCalls=calls;const send=(id,k,p)=>window.__prismAI(id,k,p);
 window.PrismNative={secureGet:()=>'{}',secureSet:()=>{},setBars:()=>{},speak:()=>{},stopSpeaking:()=>{},listen:()=>{},
  http:(id)=>setTimeout(()=>window.__prismHttp(id,404,'','')),
  aiAbort:id=>calls.push(['abort',id]),
  aiRequest:(id,url,headers,body)=>{calls.push(['request',id,url,JSON.parse(headers),body?JSON.parse(body):null]);const mode=window.__bridgeMode||'ok';
   if(mode==='ok'){const ev=[{candidates:[{content:{parts:[{text:A.slice(0,10)}]}}]},{candidates:[{content:{parts:[{text:A.slice(10)}]},finishReason:'STOP'}]}];
    setTimeout(()=>send(id,'status','200|text/event-stream; charset=UTF-8'),5);setTimeout(()=>send(id,'data','data: '+JSON.stringify(ev[0])+'\n\nda'),10);setTimeout(()=>send(id,'data','ta: '+JSON.stringify(ev[1])+'\n\n'),15);setTimeout(()=>send(id,'done',''),20)}
   if(mode==='404'){setTimeout(()=>send(id,'status','404|application/json'),5);setTimeout(()=>send(id,'data','{"error":{"code":404,"message":"models/x is not found"}}'),10);setTimeout(()=>send(id,'done',''),15)}
   if(mode==='error')setTimeout(()=>send(id,'error','UnknownHostException: Unable to resolve host "generativelanguage.googleapis.com"'),5);
   if(mode==='hang'){setTimeout(()=>send(id,'status','200|text/event-stream'),5)}}};},[A]);
await ap.goto(APP);await ap.waitForFunction(()=>window.prismReady===true);
const run=(mode,opt={})=>ap.evaluate(async([mode,opt])=>{window.__bridgeMode=mode;S.ai.active='gemini';S.ai.p.gemini={key:'GK-9',model:'gemini-4-hydrogen'};S.ai.dailyCap=0;await clearCache();
 const ctl=new AbortController();if(opt.abort)setTimeout(()=>ctl.abort(),60);
 try{return {v:await ai('strict JSON '+Math.random(),{fresh:true,signal:ctl.signal,onText:()=>{}})}}catch(e){return {err:e.message,name:e.name}}},[mode,opt]);
r=await run('ok');const bc=await ap.evaluate(()=>window.__bridgeCalls.at(-1));
ok('android: AI request sent through aiRequest, not the browser',bc[0]==='request'&&browserCalls===0,JSON.stringify([bc[0],browserCalls]));
ok('android: same URL, headers and body as the browser',bc[2]==='https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:streamGenerateContent?alt=sse'&&bc[3]['x-goog-api-key']==='GK-9'&&bc[4].generationConfig.thinkingConfig.thinkingLevel==='low',JSON.stringify(bc).slice(0,240));
ok('android: status, data, data, done parsed, even with a line split across chunks',JSON.stringify(r.v)===A,JSON.stringify(r));
r=await run('404');ok('android: 404 shows Google\'s message and the model hint',/models\/x is not found/.test(r.err)&&/model name is wrong/.test(r.err),r.err);
r=await run('error');ok('android: a connection error says the phone could not connect',/phone couldn't connect \(UnknownHostException/.test(r.err),r.err);
r=await run('hang',{abort:true});const ab=await ap.evaluate(()=>window.__bridgeCalls.at(-1));
ok('android: cancelling calls aiAbort with the same id',ab[0]==='abort'&&r.name==='AbortError',JSON.stringify([ab,r]));
const lm=await ap.evaluate(async()=>{window.__bridgeMode='ok';const c=provCfg('gemini');try{await listModels(c)}catch{}const x=window.__bridgeCalls.at(-1);return [x[2],x[4]]});
ok('android: model list is a GET (empty body) through the bridge',/\/v1beta\/models\?pageSize=200$/.test(lm[0])&&lm[1]===null,JSON.stringify(lm));
console.log('errs',[...errs,...aerr]);await b.close()})();
