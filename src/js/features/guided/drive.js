// User-selected document only. Google Drive handles file transport.
const driveKey="prism-linked-document",driveLimit=12*1024*1024;
let fileHandle=null,driveBusy=false,driveLinked=false;
const androidDrive=typeof window.PrismDrive?.postMessage==="function";
function driveMessage(op,data={}){
 return new Promise((resolve,reject)=>{
  window.PrismDrive.onmessage=e=>{
   const s=e.data;window.PrismDrive.onmessage=null;
   if(s.startsWith("+"))resolve(s.slice(1));else reject(Error(s.slice(1)));
  };
  window.PrismDrive.postMessage(JSON.stringify({op,...data}));
 });
}
function driveData(text){
 if(!text.trim())return {};
 let data;
 try{data=JSON.parse(text);}catch{}
 if(data?.format!=="prism-drive-v1"||!Array.isArray(data.packs)||!Array.isArray(data.bodies)||
  ["prism_guided_v3","prism_revlog","prism_activity","prism_spaced_queue","prism_deleted"].some(k=>data[k]!=null&&!Array.isArray(data[k]))||
  data.prism_guided_v3?.some(c=>!c?.id||!Array.isArray(c.lessons))||
  data.prism_spaced_queue?.some(c=>!c?.id||!hasText(c.scenario)))throw Error("This isn't a valid Prism study file. Nothing was overwritten.");
 return data;
}
function driveMerge(local,remote){
 const result=mergeData(local,remote);
 result.bodies=mergeList(local.bodies,remote.bodies,new Set()).filter(x=>/^(material|paper):/.test(x.key));
 // Lists that are trimmed on append must retain their newest records.
 for(const key of ["prism_revlog","prism_activity"])result[key]?.sort((a,b)=>a.at-b.at);
 return {...result,format:"prism-drive-v1",updated:Date.now(),version:APP_VERSION};
}
async function readLinked(){
 if(androidDrive)return driveMessage("read");
 const file=await fileHandle.getFile();
 if(file.size>driveLimit)throw Error("Study file is over the 12 MB limit.");
 return file.text();
}
async function writeLinked(before,next){
 if(new Blob([next]).size>driveLimit)throw Error("Study file exceeds 12 MB. No changes saved.");
 if(androidDrive)return driveMessage("write",{before,next});
 if(await readLinked()!==before)throw Error("Study file changed. Sync again.");
 const writer=await fileHandle.createWritable();
 try{await writer.write(next);await writer.close();}
 catch(e){await writer.abort().catch(()=>{});throw e;}
}
async function mergeLinked(){
 if(!androidDrive&&await fileHandle.requestPermission({mode:"readwrite"})!=="granted")throw Error("File permission needed. Link the file again.");
 const before=await readLinked(),remote=driveData(before);
 const local=await syncBundle(),merged=driveMerge(local,remote);
 const changes=compareData(local,remote),removed=changes.reduce((n,x)=>n+x.removed.length,0);
 const confirm=ask(`Merge this device with the selected file? The merged copy will contain ${merged.prism_guided_v3?.length||0} courses and ${merged.prism_spaced_queue?.length||0} review items. ${removed?removed+" local items have deletion records on the other device. ":""}Newer versions win. Use only your own private file.`,"Merge and sync");
 $("askNo").focus();
 if(!await confirm)return "Linked. Sync cancelled.";
 const next=JSON.stringify(merged);
 // Save a recoverable copy on this device before modifying the shared file.
 const snapshot={...local,prism_backup:{v:2,app:APP_VERSION,at:Date.now()},prism_bodies:local.bodies,prism_packs:local.packs};
 delete snapshot.bodies;delete snapshot.packs;
 await idb("readwrite",st=>st.put(snapshot,"drive-previous"),"kv");
 if(JSON.stringify(await syncBundle())!==JSON.stringify(local))throw Error("Local study data changed. Sync again.");
 await writeLinked(before,next);
 const latest=await syncBundle();
 await applyMerged(driveMerge(latest,merged));
 S.deck=null;S.flip=false;counts();
 if(S.tab==="today")renderToday();
 if(S.tab==="queue")renderQueue();
 if(S.tab==="guided")guidedRender();
 if(S.tab==="vault"){$("courseLibrary").innerHTML=courseLibrary();renderVault();renderPacks();}
 const message="File saved "+new Date().toLocaleString()+". Wait for Drive to finish uploading before syncing the other device.";
 save("prism_drive_status",message);return message;
}
function driveStatus(message){
 $("driveStatus").textContent=message||(driveLinked?load("prism_drive_status","Linked. Ready to sync."):"No file linked.");
 for(const btn of $("drivePanel").querySelectorAll("button"))btn.disabled=driveBusy;
 $("driveSync").hidden=$("driveForget").hidden=!driveLinked;
}
async function useDrive(op){
 if(driveBusy)return;
 if(courseWorking||prepJob||trialBusy||S.syncing)return toast("Finish your current task before syncing.");
 driveBusy=true;driveStatus("Opening study file…");
 let message="";
 try{
  if(op==="forget"){
   if(androidDrive)await driveMessage("forget");else await kv.del(driveKey);
   fileHandle=null;driveLinked=false;save("prism_drive_status","");
   message="Unlinked. The file and local progress are unchanged.";
  }else if(op==="backup"){
   const data=await kv.get("drive-previous");
   if(!data)throw Error("No previous local snapshot available.");
   download("Prism-before-sync.json",JSON.stringify(data),"application/json");
  }else{
   if(op==="create"||op==="open"){
    if(androidDrive)await driveMessage(op);
    else{
     const options={types:[{description:"Prism study file",accept:{"application/json":[".json"]}}]};
     const handle=op==="create"?await window.showSaveFilePicker({...options,suggestedName:"Prism-study.json"}):(await window.showOpenFilePicker(options))[0];
     if(!handle)return;
     await idb("readwrite",st=>st.put(handle,driveKey),"kv");
     fileHandle=handle;
    }
    driveLinked=true;save("prism_drive_status","");
   }
   if(driveLinked)message=await mergeLinked();
  }
 }catch(err){message=err.name==="AbortError"?"Selection cancelled.":err.message||"Cannot access file. Please link it again.";}
 finally{driveBusy=false;driveStatus(message);}
}
actions["drive-file"]=el=>useDrive(el.dataset.op);
async function initDrive(){
 const available=androidDrive||!!(window.showOpenFilePicker&&window.showSaveFilePicker);
 $("syncLine").closest(".lec-block").insertAdjacentHTML("beforebegin",`<div id="drivePanel" class="stack lec-block">
 <h3>Google Drive · linked file</h3>
 <p class="small">On your computer, create a new file in your private Google Drive folder. On Android choose Link existing file, then select the same file in Drive. Use Sync file when you finish studying and again before starting on another device.</p>
 <small>Manual merge · one device at a time. The file includes study history, lectures, notes and cards in plain text. Provider keys are excluded. Keep this file private. Use one sync method at a time.</small>
 ${available?`<div class="row"><button class="btn" data-act="drive-file" data-op="create">Create new file</button><button class="btn" data-act="drive-file" data-op="open">Link existing file</button></div>
 <div class="row"><button class="btn primary" id="driveSync" data-act="drive-file" data-op="sync" hidden>Sync file</button><button class="link" id="driveForget" data-act="drive-file" data-op="forget" hidden>Unlink</button>
 <button class="link" data-act="drive-file" data-op="backup">Download pre-sync snapshot</button></div>`:"<p>Use desktop Chrome or Edge with Drive for desktop, or the updated Android app. Backup and restore are also available above.</p>"}
 <p class="small" role="status" id="driveStatus"></p></div>`);
 if(!available)return;
 driveBusy=true;driveStatus("Checking link…");
 try{
  if(androidDrive)driveLinked=!!await driveMessage("status");
  else{fileHandle=await kv.get(driveKey);driveLinked=!!fileHandle;}
 }finally{driveBusy=false;driveStatus();}
}
window.addEventListener("prismready",initDrive,{once:true});
