const APP=require('./_app');
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext();
await c.route('**/*',r=>{const u=decodeURIComponent(r.request().url()),H={'access-control-allow-origin':'*'};
 if(u.startsWith('file:'))return r.continue();
 if(u.includes('fmt=json3'))return r.fulfill({json:{events:[{segs:[{utf8:'Hello '},{utf8:'world '}]},{tStartMs:1},{segs:[{utf8:'of transcripts'}]}]},headers:H});
 if(u.includes('watch?v='))return r.fulfill({body:'x"captionTracks":[{"baseUrl":"https://www.youtube.com/api/timedtext?v=abc\\u0026lang=en","languageCode":"en"}],"audioTracks"',headers:H});
 return r.abort()});
const p=await c.newPage();await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
console.log(await p.evaluate(()=>fetchTranscript({url:'https://www.youtube.com/watch?v=abcdefghijk'})));
console.log(await p.evaluate(()=>sourceTier('VIDEO TRANSCRIPT')));await b.close()})()
