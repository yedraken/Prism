const APP=require('./_app');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await (await b.newContext()).newPage();const e=[];p.on('pageerror',x=>e.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const r=await p.evaluate(async()=>{const said=[];window.speak=(t,done,v)=>{said.push((v?'['+v+'] ':'')+t.slice(0,50));if(done)setTimeout(done,0)};window.setMic=()=>{};speech.rec={start(){},stop(){}};
S.lecture={id:'L',topic:'Stoicism',title:'Stoicism',overview:'Overview.',sections:[{heading:'Assent',teaching:'Assent is judgement.',check:{question:'What is assent?',answer:'Assent is a judgement we control'},pitfall:{mistake:'Stoics feel nothing',correct:'They reject false judgements'}},{heading:'Two',teaching:'More.'}],conflicts:[]};
lectureViva(-1);await new Promise(z=>setTimeout(z,50));speech.handle('assent is a judgement');speech.handle('we control next');await new Promise(z=>setTimeout(z,50));
const out=[...said];
said.length=0;save('prism_spaced_queue',[{id:'f1',kind:'fact',topic:'S',scenario:'What is assent?',expertKey:'Judgement',dueAt:1}]);S.deck=['f1'];S.deckDone=0;S.revMode='flash';showTab('queue');speech.cards=true;voiceCard();await new Promise(z=>setTimeout(z,30));speech.handle('judgement');await new Promise(z=>setTimeout(z,30));speech.handle('good');await new Promise(z=>setTimeout(z,400));
return [out,said,queue()[0].st>0, $('chk-in-0')?.value]});console.log(JSON.stringify(r,null,1).slice(0,900));await b.close();console.log('errs',e)})()
