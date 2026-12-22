// The short learning loop, from a question to the next one: what you see, what is sent, and what survives when things go wrong.
const APP=require('./_app');const {chromium,devices}=require('playwright');const path=require('path');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
const teach={reaction:'You are right that size mattered, but size alone had worked for centuries.',answer:'The western empire fell when it could no longer pay for its army. Soldiers were paid from taxes, and most of the tax came from a few rich provinces.\n\nWhen the Vandals took Carthage in 439, the west lost its richest one. Less money meant fewer soldiers, and fewer soldiers meant more provinces lost. Each loss made the next one likelier.',key:'Rome lost the tax base that paid for its army, and each loss caused the next.',
 case:{question:'A kingdom loses its wheat lands but keeps its capital and its laws. What fails first?',options:[{text:'Its paid army shrinks',trap:''},{text:'Its people forget the laws',trap:'Laws outlive money by generations.'},{text:'Its capital empties overnight',trap:'Cities shrink slowly.'}],answer:1,why:'Wheat lands pay tax, and tax pays soldiers.'},evidence:[{source:'S1',quote:'the loss of the African provinces deprived the west of its main source of revenue'},{source:'S1',quote:'a quotation nobody ever wrote about any of this'}],discipline:'history'};
const reply={caseAnswer:0,caseNote:'',feedback:'You now see the link between tax and soldiers. What is missing is why the losses fed each other.',solid:true,changed:'You moved from size to money.',next:[{kind:'deeper',question:'How did tax reach the army?',search:'late Roman taxation'},{kind:'challenge',question:'Why did the richer east survive?',search:'Byzantine economy'},{kind:'across',question:'Why do banks fail in chains?',search:'bank run contagion'}]};
(async()=>{const b=await chromium.launch(),errs=[];let sent=[],mode='ok',wiki=0;
const H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
const device=async(o={})=>{const c=await b.newContext({...devices['Pixel 7'],...o});await c.route(/^https?:/,async r=>{const q=r.request(),u=q.url();
 if(u.includes('en.wikipedia.org')){wiki++;return r.fulfill({headers:H,json:{query:{pages:{1:{pageid:7,index:1,title:'Fall of the Western Roman Empire',extract:'Historians argue about causes. '+'Many agree that the loss of the African provinces deprived the west of its main source of revenue. '.repeat(3)}}}}});}
 if(!u.includes('deepseek'))return r.abort();if(q.method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 const body=JSON.parse(q.postData()),t=body.messages[0].content,isTeach=/^Teach one curious person/.test(t);sent.push(t);
 if(mode==='hang')return;
 if(mode==='down')return r.fulfill({status:500,headers:H,json:{error:{message:'Server busy'}}});
 const j=isTeach?mode==='nocase'?{...teach,case:{question:'x'}}:teach:{...reply,caseAnswer:+(/"options":(\[.*?\])\}/.exec(t)?JSON.parse(/"options":(\[.*?\])\}/.exec(t)[1]).indexOf('Its paid army shrinks')+1:0)};
 if(mode==='doubt'&&!isTeach){j.caseAnswer=j.caseAnswer%3+1;j.caseNote='The capital could also be argued for.';}
 const text=JSON.stringify(j);
 return body.stream?r.fulfill({headers:{...H,'content-type':'text/event-stream'},body:text.match(/[\s\S]{1,60}/g).map(x=>`data: ${JSON.stringify({choices:[{delta:{content:x}}]})}\n\n`).join('')+'data: [DONE]\n\n'}):r.fulfill({headers:H,json:{choices:[{message:{content:text}}]}});});
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);await p.evaluate(()=>{S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';S.ai.strong=null;S.ai.dailyCap=0;persistAI()});return p;};
const p=await device(),shot=async(n,x=p)=>{if(process.env.SHOTS)await x.screenshot({path:path.join('/tmp/shots',n+'.png'),fullPage:true})};
const step=()=>p.evaluate(()=>{const {q,s}=askNow();return JSON.parse(JSON.stringify({q:{...q,steps:q.steps.length},s}))});const wide=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);

// 1. Ask and guess
await p.evaluate(()=>showTab('today'));await shot('1-today');
ok('Today opens with a question, and starters that need no AI',await p.isVisible('#todayView #askInput')&&await p.locator('#todayView [data-act=ask-start]').count()===3&&sent.length===0);
await p.fill('#askInput','Why did Rome fall?');await p.press('#askInput','Enter');await p.waitForSelector('#askGuess');await shot('2-guess');
ok('the guess comes before any answer, and before any AI call',sent.length===0&&!/tax/.test(await p.textContent('#askView')));
await p.waitForTimeout(200);ok('sources are looked up while you think',wiki===1);
await p.fill('#askGuess','It got too big <b>to run</b>');await p.click('[data-act=ask-sure][data-v="75"]');
ok('choosing how sure you are keeps what you typed',await p.inputValue('#askGuess')==='It got too big <b>to run</b>');
await p.reload();await p.waitForFunction(()=>window.prismReady===true);await p.evaluate(()=>{const o=questions()[0];openQuestion(o.id)});
ok('a half-written guess survives closing the app',await p.inputValue('#askGuess')==='It got too big <b>to run</b>');
// 2. Learn
await p.click('[data-act=ask-guess]');await p.waitForSelector('[data-act=ask-try]');await shot('3-learn');
let d=await step();
ok('the prompt carries the guess, how sure you were, the depth and the sources',/It got too big/.test(sent[0])&&/fairly sure/.test(sent[0])&&/"The gist"/.test(sent[0])&&/loss of the African provinces/.test(sent[0]));
ok('only the real quotation is shown as support',d.s.support.length===1&&/Backed by a source passage/.test(await p.textContent('#askView')));
ok('what you typed is shown as text, never as markup',await p.locator('#askView b').count()===0);
// 3. The case
await p.click('[data-act=ask-try]');await p.waitForSelector('.ask-opt');await shot('4-case');
ok('you must commit before you see anything',await p.isDisabled('[data-act=ask-commit]')&&!/Wheat lands pay tax/.test(await p.textContent('#askView')));
await p.fill('#askReason','Soldiers need pay');await p.click('.ask-opt:has-text("forget the laws")');ok('picking an option keeps your reason',await p.inputValue('#askReason')==='Soldiers need pay');
await p.click('[data-act=ask-commit]');await p.waitForSelector('#askThink');await shot('5-now');
ok('the result is instant, and names the mistake you made',sent.length===1&&/doesn't hold up/.test(await p.textContent('.ask-result'))&&/Laws outlive money/.test(await p.textContent('.ask-result')));
// 4. Think again
await p.fill('#askThink','It ran out of tax money for soldiers');await p.click('[data-act=ask-think]');await p.waitForSelector('.ask-next');await shot('6-done');d=await step();
ok('the second call sees your choice, reason and new view, and is never told the key',/Soldiers need pay/.test(sent[1])&&/ran out of tax money/.test(sent[1])&&!/Wheat lands pay tax/.test(sent[1])&&!/"answer":/.test(sent[1]));
ok('you see what you thought next to what you think now',/It got too big/.test(await p.textContent('.ask-shift'))&&/ran out of tax money/.test(await p.textContent('.ask-shift')));
ok('one step costs two calls and makes no review cards',sent.length===2&&await p.evaluate(()=>queue().length===0));
ok('three ways on, and your own',await p.locator('.ask-next').count()===3&&await p.isVisible('#askOwn')&&!d.s.reply.doubt);
// 5. Deeper, and keeping
await p.click('[data-act=ask-keep]');const K=await p.evaluate(()=>{const c=queue();return [c.length,Math.round((c[0].dueAt-Date.now())/DAY),c[0].kind,/tax base/.test(c[0].expertKey)]});
ok('keeping it adds one check, a week away',JSON.stringify(K)==='[1,7,"card",true]',JSON.stringify(K));
await p.click('.ask-next:has-text("How did tax reach")');await p.waitForSelector('#askGuess');ok('going deeper is a new step, one level down',(await step()).s.depth===2&&await p.isVisible('.ask-trail'));
mode='doubt';await p.click('[data-act=ask-noidea]');await p.waitForSelector('[data-act=ask-try]');ok('it builds on what you worked out',/already worked through/.test(sent[2])&&/ran out of tax money/.test(sent[2])&&/"How it works"/.test(sent[2])&&/no idea/.test(sent[2]));
await p.click('[data-act=ask-try]');await p.click('.ask-opt >> nth=0');await p.click('[data-act=ask-commit]');await p.fill('#askThink','Through land surveys');await p.click('[data-act=ask-think]');await p.waitForSelector('.ask-next');
ok('if the second look disagrees with the key, you are told not to count it',/Don't count the case/.test(await p.textContent('#askView')));mode='ok';
await p.click('.ask-trail summary');await shot('7-trail');ok('the trail shows how your thinking moved',/It got too big.*ran out of tax money/s.test(await p.textContent('.ask-trail')));
ok('a kept question still has one check, with both ideas in it',await p.evaluate(()=>queue().length===1&&/Through land surveys/.test(queue()[0].expertKey)));
ok('nothing runs off a phone screen, even with wide text',await wide()&&(await p.addStyleTag({content:'*{letter-spacing:.06em!important}'}),await wide()));
// 6. A course from here
await p.click('[data-act=ask-course]');await p.waitForSelector('#courseTopic');ok('a course starts from what you already worked out',await p.inputValue('#courseTopic')==='Why did Rome fall?'&&await p.inputValue('#courseSubject')==='history'&&/tax base/.test(await p.inputValue('#outlineText')));
// 7. When it goes wrong
await p.evaluate(()=>startQuestion('Why do we sleep?'));mode='hang';await p.fill('#askGuess','To rest');await p.click('[data-act=ask-guess]');await p.waitForSelector('[data-act=ask-cancel]');await p.waitForTimeout(300);const t0=Date.now();await p.click('[data-act=ask-cancel]');await p.waitForSelector('#askGuess');
ok('Cancel works straight away and keeps your guess',Date.now()-t0<1500&&await p.inputValue('#askGuess')==='To rest'&&!await p.evaluate(()=>!!askWork));
mode='down';await p.click('[data-act=ask-guess]');await p.waitForFunction(()=>document.querySelector('.toast.err')&&$('askGuess'),null,{timeout:15000});ok('a failed call says why and keeps your guess',await p.inputValue('#askGuess')==='To rest');
mode='nocase';await p.click('[data-act=ask-guess]');await p.waitForSelector('[data-act=ask-try]');await p.click('[data-act=ask-try]');ok('a bad case is skipped, not the whole answer',await p.isVisible('#askThink')&&(await step()).s.case===null);mode='ok';
await p.click('[data-act=ask-skip]');await p.waitForSelector('#askOwn');await p.fill('#askOwn','Do fish sleep?');await p.press('#askOwn','Enter');await p.waitForSelector('#askGuess');ok('you can finish without writing, and ask your own next question',(await step()).q.steps===2);
// 8. The answer arrives while you are elsewhere
await p.click('[data-act=ask-noidea]');await p.evaluate(()=>showTab('vault'));await p.waitForFunction(()=>!askWork);ok('leaving the page doesn\'t lose the answer or pull you back',await p.evaluate(()=>S.tab==='vault'&&questions()[0].steps[1].stage==='learn'));
// 9. The list, deleting and sync
await p.evaluate(()=>actions['ask-home']());await shot('8-list');ok('your questions and the two-week try are listed',await p.locator('#askView [data-act=ask-open]').count()===2&&/Day 1 of a two-week try/.test(await p.textContent('#askView')));
const M=await p.evaluate(async()=>{const here={prism_questions:structuredClone(questions())},there=structuredClone(here);const rome=there.prism_questions.find(q=>/Rome/.test(q.title));rome.steps.push({...newStep('From the laptop?'),at:Date.now()+5});rome.rev+=90;here.prism_questions.find(q=>/Rome/.test(q.title)).steps[0].now='Changed here';here.prism_questions.find(q=>/Rome/.test(q.title)).steps[0].edited=Date.now()+9;
 const m=mergeData(here,there).prism_questions.find(q=>/Rome/.test(q.title));const same=asSync(await backupBundle());return [m.steps.length,m.steps[0].now,compareData(same,structuredClone(same)).length]});
ok('two devices\' steps are both kept, and an identical backup shows nothing new',JSON.stringify(M)==='[3,"Changed here",0]',JSON.stringify(M));
await p.click('.item:has-text("Rome") [data-act=ask-delete]');await p.click('#askYes');await p.waitForFunction(()=>questions().length===1);ok('deleting a kept question takes its check with it',await p.evaluate(()=>queue().length===0&&tombs(load('prism_deleted',[])).size>=2));
const w=await device({viewport:{width:1280,height:900},isMobile:false,hasTouch:false,colorScheme:'dark'});await w.evaluate(()=>showTab('today'));await shot('9-desktop-dark',w);
console.log('errs',errs);await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
