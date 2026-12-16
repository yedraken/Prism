// Version 1.7: restoring a backup shows what's different, then merges item by item like sync, or replaces on request.
const APP=require('./_app');const fs=require('fs');const {chromium}=require('playwright');
const ok=(name,pass,info='')=>console.log(`${pass?'ok  ':'FAIL'} ${name}${info?'  '+info:''}`);
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',x=>errs.push(x.message));
await p.route(/^https?:/,r=>r.abort());await p.goto(APP);await p.waitForFunction(()=>window.prismReady===true);
const T=Date.now();
// This device: notes A (edited lately), B and E. Note X was deleted here.
await p.evaluate(T=>{save('prism_vault',[{id:'A',title:'Note A',text:'mine, edited',at:T-5e6,edited:T-1e5},{id:'B',title:'Note B',text:'old',at:T-5e6},{id:'E',title:'Note E',text:'e',at:T-5e6}]);
 save('prism_deleted',['X']);save('prism_spaced_queue',[{id:'c1',front:'Card one',back:'b',due:T}]);save('prism_custom_prompts',{maths:'mine'});save('prism_scores',{'deepseek-flash':{calls:9}});
 save('prism_exams',[{id:'E1',title:'Exam one',at:T-9e6}])},T);

// 1. Downloading remembers a fingerprint, so Settings can say what changed since.
await p.evaluate(()=>openSettings('data'));
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=backup]')]);
await p.waitForFunction(()=>/Nothing has changed since your last backup/.test($('backupLine').textContent));
const file=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));
ok('backup has every synced kind, deletions and a date',Array.isArray(file.prism_deleted)&&file.prism_backup?.v===2&&'prism_updates' in file&&Array.isArray(file.prism_packs),Object.keys(file).join(','));
ok('backup is named by date and never includes keys',/^prism-backup-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename())&&!/sk-|github_pat|prism_ai/.test(JSON.stringify(file)),dl.suggestedFilename());
await p.evaluate(T=>{const v=load('prism_vault',[]);v.push({id:'C',title:'Note C',text:'new here',at:T});v[0].text='mine, edited twice';v[0].edited=T;save('prism_vault',v)},T);
await p.evaluate(()=>backupLine());await p.waitForFunction(()=>/Changed since your last backup/.test($('backupLine').textContent));
ok('settings say what changed since the backup',/notes \(2\)/.test(await p.textContent('#backupLine')),await p.textContent('#backupLine'));

// 2. A backup from another device: B is newer there, D is new, A is older there, X still exists there, E was deleted there.
const other={...file,prism_backup:{v:2,at:T-1000,app:'1.7'},
 prism_vault:[{id:'A',title:'Note A',text:'older copy',at:T-5e6},{id:'B',title:'Note B',text:'newer on the laptop',at:T-5e6,rev:2},{id:'D',title:'Note D',text:'from the laptop',at:T-2000},{id:'X',title:'Note X',text:'x',at:T-9e6}],
 prism_deleted:['E'],prism_spaced_queue:[{id:'c1',front:'Card one',back:'b',due:T},{id:'c2',front:'Card two',back:'b2',due:T}],
 prism_custom_prompts:{maths:'theirs',history:'theirs too'},prism_scores:{'deepseek-flash':{calls:1},'gemini-4-hydrogen':{calls:4}},
 prism_exams:[{id:'E1',title:'Exam one',at:T-9e6},{id:'E2',title:'Exam two',at:T-3000}],
 prism_packs:[{key:'philosophy|stoicism',topic:'Stoicism',savedAt:T-4000,visuals:[]}],prism_studied:[{key:'philosophy|stoicism',topic:'Stoicism',discipline:'philosophy',date:T-4000}],
 prism_bodies:[{key:'paper:E2',value:{questions:[{q:'Q'}],date:T-3000},at:T-3000},{key:'material:philosophy|stoicism',value:{text:'Stoicism material',at:T-4000},at:T-4000}]};
const upload=async(obj,name='prism-backup-laptop.json')=>{await p.setInputFiles('#restoreIn',{name,mimeType:'application/json',buffer:Buffer.from(typeof obj==='string'?obj:JSON.stringify(obj))});};
await upload(other);await p.waitForSelector('#mergeDlg[open]');
const rows=await p.evaluate(()=>S.restore.rows.map(r=>[r.key,r.added.length,r.updated.length,r.kept.length,r.removed.length,r.stillDeleted.length]));
const notes=rows.find(r=>r[0]==='prism_vault');
ok('preview: notes 1 new, 1 newer there, 1 kept, 1 removed, 1 still deleted',JSON.stringify(notes)==='["prism_vault",1,1,1,1,1]',JSON.stringify(rows));
ok('preview: new cards, exams, lectures and prompts counted',['prism_spaced_queue','prism_exams','packs','prism_custom_prompts'].every(k=>rows.find(r=>r[0]===k)?.[1]===1),JSON.stringify(rows));
const text=await p.textContent('#mergeBody');
ok('preview names the items and says nothing is lost',/Note D/.test(text)&&/Anything only on this device stays/.test(text)&&/newer here, kept as they are/.test(text)&&/made on/.test(text),text.slice(0,200));
ok('nothing changes until you choose',(await p.evaluate(()=>load('prism_vault',[]).length))===4);

// 3. Merge.
await p.click('[data-act=restore-merge]');await p.waitForFunction(()=>!$('mergeDlg').open);
const after=await p.evaluate(async()=>({vault:load('prism_vault',[]).map(n=>n.id+':'+n.text).sort(),cards:load('prism_spaced_queue',[]).length,prompts:load('prism_custom_prompts',{}),scores:Object.keys(load('prism_scores',{})).sort(),mine:load('prism_scores',{})['deepseek-flash'].calls,
 exams:load('prism_exams',[]).map(e=>e.id).sort(),paper:!!(await kv.get('paper:E2')),material:(await kv.get('material:philosophy|stoicism'))?.text,packs:(await packs()).map(x=>x.key),deleted:load('prism_deleted',[]).map(t=>t.id).sort()}));
ok('merge: newer kept from each side, new added, deletions respected',JSON.stringify(after.vault)==='["A:mine, edited twice","B:newer on the laptop","C:new here","D:from the laptop"]',JSON.stringify(after.vault));
ok('merge: cards, exams with their papers, lectures and material added',after.cards===2&&JSON.stringify(after.exams)==='["E1","E2"]'&&after.paper&&after.material==='Stoicism material'&&after.packs.includes('philosophy|stoicism'),JSON.stringify(after));
ok('merge: your own prompts and scores win, new ones are added',after.prompts.maths==='mine'&&after.prompts.history==='theirs too'&&after.mine===9&&after.scores.length===2,JSON.stringify([after.prompts,after.scores]));
ok('merge: deletions from both sides are remembered',JSON.stringify(after.deleted)==='["E","X"]',JSON.stringify(after.deleted));
await upload(other);await p.waitForSelector('#mergeDlg[open]');
ok('merging the same backup again finds nothing new',/nothing newer than what's already here/.test(await p.textContent('#mergeBody'))&&!(await p.$('[data-act=restore-merge]')));
// 4. Replace goes back to exactly the backup, after a confirmation.
await p.click('[data-act=restore-replace]');await p.waitForSelector('#askDlg[open]');await p.click('#askYes');await p.waitForFunction(()=>!$('mergeDlg').open);
const rep=await p.evaluate(()=>load('prism_vault',[]).map(n=>n.id).sort().join(''));ok('replace restores exactly the backup',rep==='ABDX',rep);
// 5. Old backups without dates or deletions still merge, and bad files are refused without changing anything.
const old={prism_vault:[{id:'Z',title:'Old note',text:'z',at:T-9e9}],prism_studied:[{key:'maths|basel problem',topic:'Basel problem',discipline:'maths',date:T-9e9}]};
await upload(old,'prism-backup-2026-11-10.json');await p.waitForSelector('#mergeDlg[open]');
ok('old-format backup: shown with its file name',/from prism-backup-2026-11-10\.json/.test(await p.textContent('#mergeBody')));
await p.click('[data-act=restore-merge]');await p.waitForFunction(()=>!$('mergeDlg').open);
ok('old-format backup merges',(await p.evaluate(()=>load('prism_vault',[]).some(n=>n.id==='Z')&&load('prism_studied',[]).some(s=>s.topic==='Basel problem'))));
const before=await p.evaluate(()=>JSON.stringify(load('prism_vault',null)));
await upload('{"hello":1}','notes.json');await p.waitForTimeout(300);
ok('a file with no PRISM data is refused',!(await p.evaluate(()=>$('mergeDlg').open))&&/Couldn't read that backup: no PRISM data/.test(await p.textContent('#toasts')));
await upload('not json','x.json');await p.waitForTimeout(300);
ok('a broken file changes nothing',(await p.evaluate(()=>JSON.stringify(load('prism_vault',null))))===before);
// 6. Phone width.
await p.setViewportSize({width:380,height:800});await upload(other);await p.waitForSelector('#mergeDlg[open]');
ok('preview fits a phone',await p.evaluate(()=>{const d=$('mergeDlg');return d.scrollWidth<=d.clientWidth+1}));
console.log('errs',errs);await b.close()})();
