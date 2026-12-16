const APP=require('./_app');
const {chromium,devices}=require('playwright');
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
const cimg=(n,w=900,h=700)=>({title:'File:'+n,imageinfo:[{mime:n.endsWith('svg')?'image/svg+xml':'image/png',url:'https://img.test/'+encodeURIComponent(n),thumburl:'https://img.test/t-'+encodeURIComponent(n),width:w,height:h,descriptionurl:'https://commons.test/'+n,extmetadata:{LicenseShortName:{value:'CC BY-SA 4.0'},Artist:{value:'<a>Jane Doe</a>'}}}]});
const ytHtml=`<script>var ytInitialData={"contents":[{"videoRenderer":{"videoId":"AAAAAAAAAAA","thumbnail":{},"title":{"runs":[{"text":"Heart anatomy explained"}]},"ownerText":{"runs":[{"text":"Ninja Nerd"}]},"lengthText":{"simpleText":"12:30"}}},{"videoRenderer":{"videoId":"BBBBBBBBBBB","title":{"runs":[{"text":"Heart reaction prank"}]},"ownerText":{"runs":[{"text":"Random"}]},"lengthText":{"simpleText":"0:45"}}},{"videoRenderer":{"videoId":"CCCCCCCCCCC","title":{"runs":[{"text":"How the heart works"}]},"ownerText":{"runs":[{"text":"Some Channel"}]},"lengthText":{"simpleText":"8:02"}}}]}</script>`;
const ytMd='Results\n[Cardiac cycle of the heart explained](https://www.youtube.com/watch?v=DDDDDDDDDDD)\n[Heart valves lecture](https://www.youtube.com/watch?v=EEEEEEEEEEE&pp=x)\n';
(async()=>{const b=await chromium.launch();const hits={};let fail={},ytMode='md';
const c=await b.newContext({...devices['Pixel 7'],colorScheme:'dark'});const p=await (async x=>{const pg=await x.newPage(),g=pg.goto.bind(pg);pg.goto=async(...a)=>{const r=await g(...a);await pg.waitForFunction(()=>window.prismReady===true);await pg.evaluate(()=>{try{if(S.tab==='today')showTab('workbench')}catch{}});return r};return pg})(c);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const cors={'access-control-allow-origin':'*'};
await c.route('**/*',async r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();const hit=k=>{hits[k]=(hits[k]||0)+1};const j=o=>r.fulfill({json:o,headers:cors});
 if(/img\.test|i\.ytimg/.test(u))return r.fulfill({status:200,contentType:'image/png',body:png,headers:cors});
 if(u.includes('generator=images'))return j({query:{pages:{1:cimg('Heart diagram from article.png'),2:cimg('Wikipedia logo.png')}}});
 if(u.includes('commons.wikimedia')&&u.includes('filetype%3Avideo')){hit('cvideo');return j({query:{pages:{1:{title:'File:Heart beat in echo.webm',imageinfo:[{mime:'video/webm',url:'https://img.test/heart.webm',thumburl:'https://img.test/t.jpg',descriptionurl:'https://c/x'}]}}}})}
 if(u.includes('commons.wikimedia')){hit('commons');if(fail.commons)return r.abort();const off=/gsroffset=(\d+)/.exec(u)[1];return j({query:{pages:off==='0'?{1:cimg('Heart anatomy diagram.svg'),2:cimg('Heart flag icon.png'),3:cimg('Heart tiny pathway.png',80,80),4:cimg('Unrelated beach.png'),5:cimg('Heart pathway schematic.png')}:{9:cimg('Heart valve diagram page two.png')}}})}
 if(u.includes('api.openverse')){hit('openverse');if(fail.openverse)return r.abort();return j({results:[{title:'Human heart illustration diagram',url:'https://img.test/o1.jpg',thumbnail:'https://img.test/o1t.jpg',creator:'A. Artist',license:'by',license_version:'2.0',foreign_landing_url:'https://f/1',width:800,height:600},{title:'Heart anatomy diagram.svg',url:'https://img.test/dup.jpg',width:800,height:600}]})}
 if(u.includes('images-api.nasa')){hit('nasa');return j({collection:{items:[{href:'h',data:[{title:'Heart of the galaxy'}],links:[{href:'https://img.test/n.jpg'}]}]}})}
 if(u.includes('googleapis.com/youtube/v3/search')){hit('ytapi');return j({items:[{id:{videoId:'FFFFFFFFFFF'},snippet:{title:'Heart physiology lecture',channelTitle:'Khan Academy',description:'About the heart cycle.'}}]})}
 if(u.includes('googleapis.com/youtube/v3/videos'))return j({items:[{id:'FFFFFFFFFFF',contentDetails:{duration:'PT14M5S'},statistics:{viewCount:'500000'}}]});
 if(u.includes('r.jina.ai')&&u.includes('youtube.com/results')){hit('ytpage');if(fail.yt)return r.abort();return r.fulfill({status:200,headers:cors,body:ytMode==='md'?ytMd:ytHtml})}
 if(u.includes('r.jina.ai'))return r.fulfill({status:200,headers:cors,body:'Page text of the chosen video.'});
 if(u.includes('noembed'))return j({title:'x'});
 if(u.includes('list=search'))return j({query:{search:[{title:'Heart',snippet:''}]}});
 if(u.includes('action=parse'))return j({parse:{title:'Heart',externallinks:[],text:{'*':'<div><p>The heart pumps blood around the body through a network of arteries and veins all day.</p></div>'}}});
 return r.abort()});
await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);await p.evaluate(()=>{setDiscipline('lifesci');document.getElementById('topic').value='Heart'});
await p.click('#fetchBtn');await p.waitForFunction(()=>/Done/.test(document.getElementById('log').textContent));await p.waitForTimeout(400);
const items=await p.evaluate(()=>S.visuals.map(v=>[v.type,v.title,v.from,+(v.score||0).toFixed(1),!!v.sel]));items.forEach(i=>console.log('  ',JSON.stringify(i)));
console.log('1 junk gone',!items.some(i=>/logo|flag icon|beach|prank|tiny/i.test(i[1])),'dup removed',items.filter(i=>/Heart anatomy diagram/.test(i[1])).length,'status',await p.textContent('#visStatus'),'none selected',!items.some(i=>i[4]));
await p.locator('#gallery').scrollIntoViewIfNeeded();await p.waitForTimeout(100);await p.screenshot({path:'g1.png'});
const n=items.length;await p.locator('#visMore').evaluate(e=>e.click());await p.waitForFunction(k=>S.visuals.length>k,n);console.log('2 more',await p.evaluate(k=>S.visuals.slice(k).map(v=>v.title),n));
ytMode='html';await p.evaluate(()=>{S.visuals=[];renderGallery()});await p.click('[data-act=vis-type][data-t=videos]');await p.waitForTimeout(400);
console.log('3 html parse',JSON.stringify(await p.evaluate(()=>S.visuals.map(v=>[v.title,v.by,v.secs,!!v.trusted]))));
await p.locator('[data-vis="0"]').check();await p.waitForTimeout(300);console.log('4 tick adds source',await p.evaluate(()=>S.cards.filter(c=>c.badge.includes('YOUTUBE')).map(c=>c.text)));
fail.yt=true;await p.evaluate(()=>{S.visuals=[];renderGallery()});await p.fill('#visQ','Cardiac cycle');await p.click('#visBtn');await p.waitForTimeout(400);console.log('5 yt down',await p.textContent('#visStatus'),'link',await p.$$eval('#visStatus a',x=>x.map(a=>a.href.slice(0,60))));fail.yt=false;
await p.evaluate(()=>{S.ai.p.youtube={key:'YK'};persistAI();S.visuals=[];renderGallery();S.visSearch=null});await p.fill('#visQ','Heart');await p.click('#visBtn');await p.waitForTimeout(400);console.log('6 api',JSON.stringify(await p.evaluate(()=>S.visuals.map(v=>[v.title,v.by,fmtLen(v.secs),v.views,!!v.trusted]))),'hits',JSON.stringify(hits));
await p.click('[data-act=vis-type][data-t=images]');fail.commons=true;fail.openverse=true;await p.waitForTimeout(100);await p.evaluate(()=>{S.visuals=[];renderGallery();S.visSearch=null});await p.fill('#visQ','Lung');await p.click('#visBtn');await p.waitForTimeout(400);console.log('7 all down',await p.textContent('#visStatus'));
console.log('errs',errs,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await b.close()})().catch(e=>{console.error(String(e).slice(0,400));process.exit(1)});
