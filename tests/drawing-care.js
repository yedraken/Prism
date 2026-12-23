// What goes wrong when a drawing is changed, left half way, zoomed, given odd names or opened again. Also: thousands of broken diagrams.
const APP=require('./_app');const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED|net::/.test(m.text())&&errs.push(m.text()));await c.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,v?'':JSON.stringify(x))};
ok('pasted numbers are split where you would split them',await p.evaluate(()=>[['Oslo 700,000','Rome 2,800,000'],['Oslo,700,000','Rome,£1,200'],['North,120,34','South,90,45'],['160,500'],['New York,120','Rome,95'],['Year\tPeople','1950\t2.5']].map(x=>drawRows(x.join('\n')).join(' / ')).join('\n')===`Oslo | 700,000 / Rome | 2,800,000\nOslo | 700,000 / Rome | £1,200\nNorth | 120 | 34 / South | 90 | 45\n160 | 500\nNew York | 120 / Rome | 95\nYear | People / 1950 | 2.5`));
const cdp=await c.newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i}))});
const drag=async(a,z,n=8)=>{await T('touchStart',[a]);for(let i=1;i<=n;i++){await T('touchMove',[[a[0]+(z[0]-a[0])*i/n,a[1]+(z[1]-a[1])*i/n]]);await p.waitForTimeout(14)}await T('touchEnd',[]);await p.waitForTimeout(320)};
const open=async()=>{await p.evaluate(()=>openDrawing({kind:'library'}));await p.waitForTimeout(80)};
const S=f=>p.evaluate(f);
// 1. boxes: two boxes, join twice, label goes on the right arrow
await S(()=>{drop(DRAW_DRAFT);drop(DRAW_CHANGE)});await open();
let area=await p.locator('.dw-world').boundingBox();
await p.touchscreen.tap(area.x+90,area.y+50);await p.waitForTimeout(80);await p.keyboard.type('A -> B (red)');await p.keyboard.press('Enter');await p.waitForTimeout(60);
await p.touchscreen.tap(area.x+90,area.y+180);await p.waitForTimeout(80);await p.keyboard.type('Two');await p.keyboard.press('Enter');await p.waitForTimeout(60);
await p.touchscreen.tap(area.x+250,area.y+180);await p.waitForTimeout(80);await p.keyboard.type('Three');await p.keyboard.press('Enter');await p.waitForTimeout(60);
ok('three boxes',await S(()=>drawing.d.boxes.nodes.length===3),await S(()=>drawing.d.boxes));
const join=async(from,to)=>{await S(i=>{},0);await p.evaluate(i=>{drawing.sel=drawing.d.boxes.nodes[i].id;drawDraw()},from);const d=await p.locator('.dw-dot.down').boundingBox(),t=await p.locator('.dw-box').nth(to).boundingBox();await drag([d.x+d.width/2,d.y+d.height/2],[t.x+t.width/2,t.y+t.height/2])};
await join(0,1);await join(0,2);ok('two arrows',await S(()=>drawing.d.boxes.edges.length===2));
await join(0,1);ok('joining again picks the arrow already there',await S(()=>drawing.d.boxes.edges.length===2&&drawing.sel===drawing.d.boxes.edges[0].id),await S(()=>[drawing.sel,drawing.d.boxes.edges]));
await p.locator('[data-f=words]').fill('yes');ok('label lands on that arrow',await S(()=>drawing.d.boxes.edges[0].label==='yes'&&!drawing.d.boxes.edges[1].label));
await p.locator('#drawTitle').fill('My map');await p.locator('#drawUndo').tap();ok('undo keeps the title',await S(()=>drawing.d.title==='My map'&&!drawing.d.boxes.edges[0].label),await S(()=>drawing.d.title));
await p.locator('#drawRedo').tap();ok('redo brings the label back',await S(()=>drawing.d.boxes.edges[0].label==='yes'));
// back button mid way, then look, close, open again
await S(()=>__prismBack());await p.waitForTimeout(60);await open();ok('back button keeps it',await S(()=>drawing.d.boxes.nodes.length===3));await S(()=>__prismBack());await p.waitForTimeout(60);await open();ok('still there after only looking',await S(()=>drawing.d.boxes.nodes.length===3));
await p.locator('[data-act=draw-done]').tap();await p.waitForTimeout(200);
ok('saved, dialog shut, draft gone',await S(()=>!$('drawDlg').open&&!load(DRAW_DRAFT,null)&&savedMedia().length===1));
ok('name kept exactly',await S(()=>drawFrom(savedMedia()[0].figure).boxes.nodes[0].label==='A -> B (red)'),await S(()=>savedMedia()[0].figure));
ok('words for the review card are words',await S(()=>{const w=visualWords(savedMedia()[0].figure);return !/@|\d\d/.test(w)&&/→ Two \(yes\)/.test(w)}),await S(()=>visualWords(savedMedia()[0].figure)));
// 2. change a saved one, leave half way, come back
await S(()=>{const m=savedMedia()[0];openDrawing({kind:'library',id:m.id},drawFrom(m.figure))});await p.waitForTimeout(60);await p.locator('[data-act=box-add]').tap();await p.keyboard.type('Four');await p.keyboard.press('Enter');await S(()=>__prismBack());await p.waitForTimeout(60);
await open();ok('a new drawing starts empty',await S(()=>!drawing.d.boxes.nodes.length));await p.locator('[data-m=graph]').tap();await p.locator('[data-row="0"]').fill('|x - 1| + v0');await p.waitForTimeout(800);
ok('v0 has one slider and |x| draws',await S(()=>document.querySelectorAll('[data-var]').length===1&&document.querySelector('.dw-plot .curve')?.getAttribute('d').length>100));
await S(()=>__prismBack());await p.waitForTimeout(60);
await S(()=>{const m=savedMedia()[0];openDrawing({kind:'library',id:m.id},drawFrom(m.figure))});await p.waitForTimeout(60);ok('changes picked up where they were left',await S(()=>drawing.d.boxes.nodes.length===4));await p.locator('[data-act=draw-done]').tap();await p.waitForTimeout(150);
await open();ok('and the graph draft survived that',await S(()=>drawing.d.mode==='graph'&&drawing.d.graph.rows[0]==='|x - 1| + v0'),await S(()=>drawing.d));
// 3. graph: tap a point, drag, pinch, zoom far in, save, reopen
let pl=await p.locator('.dw-plot svg').boundingBox();await p.touchscreen.tap(pl.x+200,pl.y+90);await p.waitForTimeout(700);ok('tap marks a point',await S(()=>drawing.d.graph.points.length===1));
await p.locator('.dw-plot').scrollIntoViewIfNeeded();pl=await p.locator('.dw-plot svg').boundingBox();const m0=[pl.x+190,pl.y+100];await T('touchStart',[[m0[0]-20,m0[1]],[m0[0]+20,m0[1]]]);for(let i=1;i<=10;i++)await T('touchMove',[[m0[0]-20-i*7,m0[1]],[m0[0]+20+i*7,m0[1]]]);await T('touchEnd',[]);await p.waitForTimeout(80);
const span=await S(()=>drawing.d.graph.x[1]-drawing.d.graph.x[0]);ok('pinch zooms in',span<10&&span>.5,span);
for(let i=0;i<14;i++)await S(()=>{plotZoom(drawing.d,.5,.9,.9);drawDraw()});await p.waitForTimeout(50);
ok('far in: marks all differ, view survives saving',await S(()=>{const t=[...document.querySelectorAll('.dw-plot .tick')].map(x=>x.textContent),x=drawing.d.graph.x,r=drawFrom(drawFence(drawing.d)).graph.x;return Math.abs(r[0]-x[0])<(x[1]-x[0])*.01&&Math.abs(r[1]-x[1])<(x[1]-x[0])*.01}),await S(()=>[drawing.d.graph.x,drawFence(drawing.d)]));
await p.locator('[data-act=plot-fit]').tap();ok('Fit goes home',await S(()=>drawing.d.graph.x[0]===-10));
await p.locator('[data-act=plot-add]').tap();await p.locator('[data-row="1"]').fill('x^2+y^2=9');await p.waitForTimeout(800);ok('an equation in x and y says what to do',/Write it as y/.test(await p.locator('[data-bad="1"]').textContent()));
await p.locator('[data-row="1"]').fill('2x');await p.waitForTimeout(800);await p.locator('[data-name="1"]').fill('Double');await p.waitForTimeout(100);ok('a line can be named',await S(()=>/curve: y = 2x \| Double/.test(drawFence(drawing.d))),await S(()=>drawFence(drawing.d)));
const wide=await S(()=>{const d=$('drawDlg');return [...d.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().right>innerWidth+1&&!x.closest('.dw-area,svg')).length});ok('nothing spills',!wide,wide);
if(process.env.SHOTS)await p.screenshot({path:'/tmp/shots/care-names.png'});
// numbers with two columns
await p.selectOption('#plotKind','bars');await p.locator('[data-f=data]').fill('North, 4, 6\nSouth, 12, 15');await p.waitForTimeout(800);ok('columns can be named',await p.locator('[data-f=series]').count()===1);await p.locator('[data-f=series]').fill('2010, 2020');ok('and are saved',await S(()=>/series: 2010 \| 2020/.test(drawFence(drawing.d))));if(process.env.SHOTS)await p.screenshot({path:'/tmp/shots/care-columns.png'});
await S(()=>{drawing.finished=true;$('drawDlg').close()});await p.waitForTimeout(50);
// 4. one pen stroke
await open();await p.locator('[data-m=shapes]').tap();await p.waitForTimeout(80);const pp=await p.locator('.dw-paper svg').boundingBox();await drag([pp.x+50,pp.y+50],[pp.x+200,pp.y+150]);await p.locator('[data-act=draw-done]').tap();await p.waitForTimeout(150);ok('one stroke saves',await S(()=>!$('drawDlg').open&&savedMedia().length===2),await S(()=>drawing?.note));
// 5. review cards for them
ok('review cards draw them',await S(()=>savedMedia().every(m=>/<svg/.test(cardShows({figure:m.figure},true))&&/<svg/.test(cardShows({figure:m.figure},false)))));
ok('pictures of them',await S(async()=>{for(const m of savedMedia()){const u=await figurePicture(m.figure);if(!/^data:image\/png/.test(u)||u.length<3000)return false}return true}));
// 6. diagrams the AI wrote, opened and saved untouched, lose nothing you can see
const lost=await S(()=>{const words=h=>{const d=document.createElement('div');d.innerHTML=h;d.querySelectorAll('.vz-tools').forEach(x=>x.remove());return d.textContent.replace(/\s+/g,' ').trim()},out=[];
 for(const f of ['graph: Growth\nslider: v0 = 5 | 0 to 12 | Interest rate (%)\ncurve: y = 100*(1+v0/100)^x | Savings\ncurve: y = 100 + 5x | Simple\nx: 0 to 40 | Years\ny: Value (£)\narea: 0 to 10\npoint: 10, 163 | ten years\ncaption: Watch the end','flowchart: Rain\nIs it raining? -> Umbrella | yes\nIs it raining? -> Go | no\ncaption: Look up first','bars: Jobs\nseries: 2010 | 2020\nNorth, east | 4 | 6\nSouth | 1,200 | 15\ny: Thousands\ncaption: The south grew','line: Pop\n1900 | 1.6\n1950 | 2.5\n2000 | 6.1\nx: Year\ny: Billions','scatter: Shoes\n160 | 5\n172 | 8\n180 | 10\nx: Height','share: Air\nNitrogen | 78%\nOxygen | 21%\nThe rest | 1%','sketch: Ladder\nsize: 100 x 70\nline 10 62 90 62 | ground\narrow 50 39 50 56 red | weight\ncaption: Forces']){const t='```'+f+'\n```',d=drawFrom(t),r=d&&drawFence(d);if(!r||words(lessonText(t))!==words(lessonText(r)))out.push([f.split('\n')[0],r])}return out});
ok('changing a diagram the AI wrote keeps its names, units, shading and caption',!lost.length,lost);
ok('a model with worked-out results is left to the text editor',await S(()=>drawFrom('```graph: T\nslider: r = 5 | 1 to 12\nout: T = 72/r | Years\ncurve: y = r*x\n```')===null));
ok('typing in a preview leaves the diagrams on the page working',await S(()=>{const x=document.createElement('div');x.innerHTML=lessonText('```graph: G\nslider: a = 1 | 0 to 5\ncurve: y = a*x\n```');document.body.append(x);const id=x.querySelector('.vz').dataset.vz;for(let i=0;i<400;i++)visualHtml(readVisual('flow','t','a -> b'),{bare:true});const here=liveVisuals.has(id)&&liveVisuals.size<300;x.remove();return here}));
ok('code typed in an answer is not taken for a drawing',await S(()=>answerShown('Use:\n```js\nlet a = 1;\n```').includes('let a = 1;')&&/^\[drawing \d+\]$/.test(answerShown('```flowchart: x\nA -> B\n```'))));
ok('there is a limit to boxes, and it says so',await S(()=>{openDrawing({kind:'library'});for(let i=0;i<45;i++)actions['box-add']();const n=drawing.d.boxes.nodes.length,t=drawing.note;for(let i=1;i<n;i++)drawing.d.boxes.edges.push({id:'z'+i,a:drawing.d.boxes.nodes[i-1].id,b:drawing.d.boxes.nodes[i].id,label:'',kind:'arrow'});drawing.d.boxes.nodes.forEach((x,i)=>x.label='Box '+i);const kept=drawFrom(drawFence(drawing.d)).boxes.nodes.length;drawing.finished=true;$('drawDlg').close();return n===40&&kept===40&&/as many boxes/.test(t)}));
// 7. thousands of diagrams with something wrong in them
const wild=await S(()=>{let a=2024;const R=n=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*n)},pick=l=>l[R(l.length)],out=new Set(),drew=new Set();window.hacked=0;
 const bits=['A','B -> C','<img src=x onerror=hacked++>','"><script>hacked++<\/script>','$x^2$','$','$$','\\frac{1}{','|','| |','||a||','->','A -> A','(ask)','@ 5 5','[x]','[','**','`','"','"A','x: 5 to 1','slider: a = 9e999 | 0 to 1','curve: 1/0','curve: a*tan(x)','curve: |x','0','-1','1e309','1e308','-0','1,2,3','300 to 200 BC','size: 1e9 x 1','circle 1 2 -3','rect 0 0 0 0','scale: log','unit: %','total: 0','a: b','claim:','+ y','parents: Aa x','dna: ATGNNN','chord: H','日本語 | 説明','x'.repeat(300),'\u202e','  in','\ttab','```','```flow','#hash','caption: c'],forms=[...visualForms.keys()];
 for(let i=0;i<4000;i++){const f=pick(forms),x=visualForms.get(f),l=(x.when?x.how||'':VISUAL_EXAMPLES[f]).split('\n');for(let k=0;k<1+R(5);k++){const j=R(l.length),w=R(5);if(!w)l.splice(j,1);else if(w===1)l.splice(j,0,pick(bits));else if(w===2)l[j]=(l[j]||'').replace(/[\w.]+/,()=>pick(bits));else if(w===3)l[j]=(l[j]||'')+' | '+pick(bits);else l[j]=(l[j]||'').replace(/-?[\d.]+/g,m=>R(2)?m:pick(['0','-5','1e308','1e-300','999999','']))}
  const t='```'+f+': T\n'+l.join('\n')+'\n```';let h='';try{h=lessonText(t)}catch(e){out.add('stopped '+f+' '+e.message);continue}if(/data-form/.test(h))drew.add(f);if(/<script|<img/i.test(h))out.add('unsafe '+f);if(/ (?:x|y|r|width|height|cx|cy|x1|x2|y1|y2|d|points)="[^"]*(?:NaN|Infinity|undefined)/.test(h)||/>(?:undefined|\[object)/.test(h))out.add('nonsense '+f+' '+l.join('⏎').slice(0,90))}
 return {bad:[...out].slice(0,6),kinds:drew.size,all:forms.length,hacked}});
ok('4,000 broken diagrams: none stops the page, runs code or draws nonsense',!wild.bad.length&&!wild.hacked&&wild.kinds===wild.all,wild);
console.log('errs',errs);await b.close()})()
