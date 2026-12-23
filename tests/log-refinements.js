// Fixes that came out of the first real stress-test log (tests/fixtures/2026-11-09-stress.json).
const APP=require('./_app');const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const c=await b.newContext();let screenReply=null,prompts=[];
await c.route('**/*',async r=>{const u=r.request().url(),H={'access-control-allow-origin':'*','access-control-allow-headers':'*'};if(u.startsWith('file:'))return r.continue();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:H});
 if(u.includes('deepseek')){const q=JSON.parse(r.request().postData()),t=q.messages[0].content;prompts.push({t,think:q.thinking?.type,effort:q.reasoning_effort});
  const reply=/^Screen these sources/.test(t)?screenReply:/file its material under other titles/.test(t)?{inside:['Two-source hypothesis','Marcan priority','The Synoptic Problem'],around:['Biblical criticism','Marcan priority']}:{};
  return r.fulfill({json:{choices:[{message:{content:JSON.stringify(reply)}}]},headers:H})}
 return r.abort()});
const p=await c.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
await p.evaluate(()=>{showTab('workbench');S.ai.p.deepseek={key:'k',model:'deepseek-flash'};S.ai.active='deepseek';persistAI();setDiscipline('religion');$('topic').value='The Synoptic Problem'});

// 1. The live preview reads half-written JSON in one pass, and a very long string can't overflow the stack.
const live=await p.evaluate(()=>{const big='x'.repeat(400000);return [liveFields('{"title":"A \\"quoted\\" title","sections":[{"heading":"One","teaching":"First line\\nsecond \\u00e9 and half-writ',"teaching"),liveFields('{"title":"A \\"quoted\\" title"',"title"),liveFields('{"teaching":"'+big,"teaching")[0].length,liveFields('{"heading" : "spaced"}',"heading")]});
ok('live fields',live[0][0]==='First line\nsecond é and half-writ'&&live[1][0]==='A "quoted" title'&&live[2]===400000&&live[3][0]==='spaced',JSON.stringify(live).slice(0,120));
const sent=await p.evaluate(()=>{const t='One sentence. Two "quoted." Three! '+'word '.repeat(60000);return [sentences(t).join('')===t,sentences(t).length,sourceChunks('y'.repeat(300000)).length]});
ok('sentence splitting keeps every character',sent[0]&&sent[1]===4&&sent[2]>=1,String(sent));

// 2. Topic matching uses whole words.
const topic=await p.evaluate(()=>[onTopic('In memoriam. A scholar arose from the proses of war','war of the roses'),onTopic('The Wars of the Roses began in 1455','war of the roses'),onTopic('An extension of the Hubble law','Hubble tension'),onTopic('The Hubble tension between measurements','Hubble tension'),onTopic('hyponatraemia and hyponatremic patients','hyponatremia')]);
ok('whole-word topic matching',JSON.stringify(topic)==='[false,true,false,true,true]',JSON.stringify(topic));

// 3. Related titles: named parts count in full for passage picking, wider headings are searched in reference works only.
const rel=await p.evaluate(()=>relatedTerms('The Synoptic Problem',DISCIPLINES.religion,'religion'));
ok('related titles split into inside and around',JSON.stringify(rel.core)==='["Two-source hypothesis","Marcan priority"]'&&JSON.stringify(rel.terms)==='["Two-source hypothesis","Marcan priority","Biblical criticism"]',JSON.stringify(rel));
ok('related prompt quick, no thinking',prompts.at(-1).think==='disabled'&&/"inside"/.test(prompts.at(-1).t)&&/Two-source hypothesis/.test(prompts.at(-1).t));
const pick=await p.evaluate(()=>{const text=['The synoptic gospels are Matthew, Mark and Luke, and they share much wording. '.repeat(6),'Weather over the region was mild that year, and the harvest was good in most places. '.repeat(6),'The Farrer view holds that Luke used Matthew, so no lost sayings document is needed. Marcan priority is kept. '.repeat(5),'A note on manuscript bindings and the trade in vellum across the period in question here. '.repeat(6)].join('\n');
 return [bestPassages(text,1100,'The Synoptic Problem',[],null,['Marcan priority','Farrer hypothesis']).includes('Farrer view'),bestPassages(text,1100,'The Synoptic Problem').includes('Farrer view')]});
ok('named parts steer passage picking',pick[0]===true,String(pick));

// 4. The relevance screen unticks off-topic sources, never touches your own material, and never empties the list.
const cards=[['WIKIPEDIA · OVERVIEW','Synoptic Gospels'],['DOAJ · OPEN ACCESS PAPER','The Indian Ocean coupled mesoscale prediction framework'],['OPENALEX','Marcan priority reconsidered'],['STANFORD ENCYCLOPEDIA OF PHILOSOPHY','Hermeneutics'],['PDF','My own synoptic weather notes'],['DOAJ · OPEN ACCESS PAPER','Leachate formation from gold mine waste rocks']];
screenReply={sources:[{n:1,fit:'off'},{n:2,fit:'core'},{n:3,fit:'side'},{n:4,fit:'OFF'},{n:9,fit:'off'}]};
const scr=await p.evaluate(async cards=>{S.cards=cards.map(([badge,title])=>({badge,title,text:'Some opening text about '+title+'. '.repeat(30),checked:true}));await screenSources('The Synoptic Problem',DISCIPLINES.religion);return S.cards.map(c=>[c.checked,c.fit||''])},cards);
ok('screen sets aside off-topic sources',JSON.stringify(scr)==='[[true,""],[false,"off"],[true,"core"],[true,"side"],[true,""],[false,"off"]]',JSON.stringify(scr));
const sp=prompts.filter(x=>/^Screen these sources/.test(x.t)).at(-1);
ok('screen prompt lists only found sources',sp&&!/My own synoptic/.test(sp.t)&&!/Synoptic Gospels: /.test(sp.t)&&/1\. \[DOAJ/.test(sp.t)&&sp.think==='disabled');
ok('screen shows on the cards',(await p.$$eval('#cards .chip',x=>x.map(e=>e.textContent))).join('|').includes('Looks off-topic'));
screenReply={sources:[{n:1,fit:'off'},{n:2,fit:'off'},{n:3,fit:'off'}]};
const keep=await p.evaluate(async()=>{S.cards=['a','b','c'].map(t=>({badge:'OPENALEX',title:t,text:'x'.repeat(300),checked:true}));await screenSources('The Synoptic Problem',DISCIPLINES.religion);return S.cards.filter(c=>c.checked).length});
ok('screen never empties the list',keep===3,String(keep));
const share=await p.evaluate(()=>{const mk=(id,badge,fit)=>({id,label:badge+': t',badge,fit,text:Array.from({length:120},(_,i)=>'Paragraph '+i+': the synoptic problem asks how the three gospels relate to one another in wording and in order.').join('\n')});const out=fitItems([mk('S1','WIKIPEDIA · OVERVIEW'),mk('S2','OPENALEX'),mk('S3','OPENALEX','side')],6000);return out.map(i=>i.text.length)});
ok('survey sources get more room, side sources less',share[0]>share[1]&&share[1]>share[2],String(share));
const sc=await p.evaluate(()=>[scoreSource({badge:'EUROPE PMC · REVIEW',label:'Ego depletion: a multi-lab preregistered replication',text:'x'.repeat(1500)},'psychology').score-scoreSource({badge:'EUROPE PMC · REVIEW',label:'Ego depletion in students',text:'x'.repeat(1500)},'psychology').score,scoreSource({badge:'OPENALEX',text:'x'.repeat(1500),fit:'side'},'history').score-scoreSource({badge:'OPENALEX',text:'x'.repeat(1500)},'history').score]);
ok('replications score higher, side sources lower',sc[0]===8&&sc[1]===-10,String(sc));

// 5. Two sides quoted from one source become a debate, not a source-against-source dispute.
const dis=await p.evaluate(()=>{const map={S7:{id:'S7',label:'x',badge:'OPENALEX',text:"the literary evidence is overwhelmingly supportive of 2 Peter's dependency on Jude although the prominence of the figure of Peter in Christian history seems to have influenced certain scholars to propose the contrary"},S1:{id:'S1',label:'w',badge:'WIKIPEDIA',text:'fought for control of the English throne from 1455 to 1487'},S6:{id:'S6',label:'o',badge:'OPENALEX',text:'beginning with the majority of Henry VI in c. 1437 up to the accession of Henry VII in 1509'}};
 return verifyDisputes([{issue:'Direction',section:3,positions:[{sources:['S7'],claim:'2 Peter used Jude.',quote:"the literary evidence is overwhelmingly supportive of 2 Peter's dependency on Jude"},{sources:['S7'],claim:'Some argue the reverse.',quote:'the prominence of the figure of Peter in Christian history seems to have influenced certain scholars'}]},{issue:'Dates',section:1,positions:[{sources:['S1'],claim:'1455 to 1487',quote:'fought for control of the English throne from 1455 to 1487'},{sources:['S6'],claim:'1437 to 1509',quote:'beginning with the majority of Henry VI in c. 1437 up to the accession of Henry VII in 1509'}]}],map)});
ok('same-source dispute becomes a debate',dis.kept.length===1&&dis.kept[0].issue==='Dates'&&dis.debates.length===1&&/Against that/.test(dis.debates[0].summary)&&dis.dropped===0,JSON.stringify([dis.kept.length,dis.debates]));
const close=await p.evaluate(()=>[shouldClose({cause:'error',stakes:1,margin:0}),shouldClose({cause:'data',stakes:3,margin:0}),shouldClose({cause:'interpretation',stakes:3,margin:0})]);
ok('minor disputes close without a search',JSON.stringify(close)==='[true,false,true]',String(close));

// 6. Figures worked out from source figures aren't reported as missing, but figures from memory still are.
const der=await p.evaluate(()=>{const l={source:'[S1 · X]\nconsistent with the SH0ES local distance ladder measurement of H0=(73.0±1.0)km/s/Mpc. Replacing 2D BAO with 3D BAO results in H0=(68.6±0.5)km/s/Mpc',topic:'Hubble tension',sections:[{teaching:'The local side is quoted as 73.0 ± 1.0 km/s/Mpc and the early side is 68.6 ± 0.5 km/s/Mpc. The gap is 4.4 km/s/Mpc, about 6%. One megaparsec is 3.09 × 10^19 km.'}]};factCheck(l);return l.sections[0].unfound});
ok('derived figures pass, remembered ones are flagged',!der.includes('4.4')&&!der.includes('6%')&&der.includes('3.09'),JSON.stringify(der));

// 7. Thinking: the claim check runs one level below accuracy checks, and disputes use the accuracy level, not the top one.
const eff=await p.evaluate(()=>{S.ai.think={};const a=[effortFor({job:'claims'}),effortFor({job:'check',strong:true}),effortFor({strong:true}),effortFor({job:'lecture'})];S.ai.think={check:'high'};a.push(effortFor({job:'claims'}));S.ai.think={};return a});
ok('thinking levels',JSON.stringify(eff)==='["off","low","high","low","low"]',JSON.stringify(eff));

// 8. The claim check keeps only problems that rest on real source words, and at most three a section.
const claim=await p.evaluate(async()=>{const l={id:'L',source:'[S1 · WIKIPEDIA: X]\nThe complement system is a cascade of proteins, each activated by cleavage via a protease. Sidgwick gave one of the most interesting arguments.',sections:[{teaching:'Complement proteins are cut by proteases. Sidgwick gave the strongest argument. It was discovered in 1750. Think of dominoes falling. A fifth claim. A sixth claim.',sources:['S1']}]};S.lecture=l;
 const real=window.ai;window.ai=async()=>({total:9,problems:[{section:1,claim:'Sidgwick gave the strongest argument.',sourceSays:'Sidgwick gave one of the most interesting arguments',verdict:'partly',why:'w',fix:'f'},{section:1,claim:'Think of dominoes falling.',sourceSays:'the dominoes are described as falling in sequence',verdict:'partly',why:'w',fix:''},{section:1,claim:'It was discovered in 1750.',sourceSays:'nothing',verdict:'unsupported',why:'w',fix:''},{section:1,claim:'A fifth claim.',sourceSays:'nothing',verdict:'unsupported',why:'w',fix:''},{section:1,claim:'A sixth claim.',sourceSays:'nothing',verdict:'unsupported',why:'w',fix:''}]});
 try{await claimCheck(l)}finally{window.ai=real}return [l.sections[0].claimIssues.map(c=>[c.claim,c.verdict,!!c.says]),l.claimStat.total]});
ok('claim check keeps grounded problems only',JSON.stringify(claim[0])==='[["Sidgwick gave the strongest argument.","partly",true],["It was discovered in 1750.","unsupported",false],["A fifth claim.","unsupported",false]]'&&claim[1]===9,JSON.stringify(claim));

// 9. The logged lectures replay cleanly through the new rules.
const L=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/2026-11-09-stress.json'))).entries.filter(e=>/"coreIdeas":\[/.test(e.prompt));
const rep=await p.evaluate(L=>L.map(({prompt,reply})=>{const r=parseJson(reply),src=prompt.slice(prompt.indexOf('Sources:\n')+9,prompt.indexOf('\nLeave "debates"')),topic=/lecture on "([^"]+)"/.exec(prompt)[1];
 const items=src.split('\n\n====\n\n').map(x=>{const m=/^\[(S\d+) · ([^\]]+)\]\n([\s\S]*)$/.exec(x);return m&&{id:m[1],label:m[2],badge:m[2].split(':')[0],text:m[3]}}).filter(Boolean),map=Object.fromEntries(items.map(i=>[i.id,i]));
 const l={...r,topic,source:src,sourceList:items};scrubIds(l);factCheck(l);const v=verifyDisputes(l.conflicts,map);
 return [topic,v.kept.length,v.debates.length,l.sections.reduce((a,x)=>a+x.unfound.length,0)]}),L.map(e=>({prompt:e.prompt,reply:e.reply})));
console.log('replay',JSON.stringify(rep));
const syn=rep.find(x=>x[0]==='The Synoptic Problem'),hub=rep.find(x=>x[0]==='Hubble tension');
ok('replay: synoptic same-source dispute is now a debate',syn&&syn[1]===0&&syn[2]===1,JSON.stringify(syn));
ok('replay: Hubble flags fewer worked-out figures',hub&&hub[3]>0&&hub[3]<19,JSON.stringify(hub));
console.log('errs',errs);await b.close()})();
