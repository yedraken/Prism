// The library reads the same records as review and Anki, including future cards.
let cardFilters={query:"",topic:"",when:"",page:0};
const cardPageSize=15;
function libraryButton(topic=""){
 return `<button class="btn" data-act="browse-cards" data-topic="${esc(topic)}">${topic?"View saved cards for this topic":"Browse saved flashcards"}</button>`;
}
actions["browse-cards"]=el=>{
 if(speech.cards)stopVoice();
 cardFilters={query:"",topic:el.dataset.topic||"",when:"",page:0};
 S.revMode="library";showTab("queue");
 $("cardSearch")?.scrollIntoView({block:"nearest"});
};
function renderCardLibrary(){
 const cards=queue().filter(isFact),topics=[...new Set(cards.map(c=>c.topic).filter(Boolean))].sort();
 if(!topics.includes(cardFilters.topic))cardFilters.topic="";
 $("queueList").innerHTML=`<div class="stack">
 <div class="spread"><h3>Saved flashcards</h3><small>${cards.length} total</small></div>
 <label class="field">Search cards<input id="cardSearch" type="search" placeholder="Question, answer or lecture" value="${esc(cardFilters.query)}"></label>
 <div class="row"><label class="field" style="flex:1;min-width:0">Topic<select id="cardTopic"><option value="">All topics</option>${topics.map(t=>`<option value="${esc(t)}" ${cardFilters.topic===t?"selected":""}>${esc(t)}</option>`).join("")}</select></label>
 <label class="field" style="flex:1;min-width:0">Review status<select id="cardWhen">${[["","All cards"],["due","Due now"],["later","Upcoming"],["flagged","Flagged"]].map(([key,label])=>`<option value="${key}" ${cardFilters.when===key?"selected":""}>${label}</option>`).join("")}</select></label></div>
 <div class="spread"><small id="cardRange" role="status"></small><button class="link" data-act="browse-cards">Clear filters</button></div>
 ${freshButton(plainCards().length)?`<div class="stack">${freshButton(plainCards().length)}<small class="muted">Asks the same things through real cases, slips to spot and gaps to fill. Each new version is checked, and you can go back.</small></div>`:""}
 <div class="stack" id="cardResults"></div></div>`;
 renderCardRows();
}
function renderCardRows(){
 const box=$("cardResults");if(!box)return;
 const now=Date.now(),{topic,query,when}=cardFilters,needle=query.trim().toLowerCase();
 const results=[];
 for(const c of queue().reverse()){
  if(!isFact(c)||topic&&topic!==c.topic)continue;
  const state=c.flagged?"flagged":(c.dueAt||0)<=now?"due":"later";
  if(when&&when!==state)continue;
  const pair=recallPair(c);
  if(needle&&![pair.front,pair.back,c.topic,c.lectureTitle].some(x=>String(x||"").toLowerCase().includes(needle)))continue;
  results.push({c,pair,state});
 }
 const n=results.length,limit=cardPageSize;
 cardFilters.page=Math.max(0,Math.min(cardFilters.page,Math.ceil(n/limit)-1));
 const start=cardFilters.page*limit;
 $("cardRange").textContent=n?(start+1)+"–"+Math.min(n,start+limit)+" of "+n:"0 cards";
 box.innerHTML=results.slice(start,start+limit).map(({c,pair,state})=>`<article class="item stack" style="overflow-wrap:anywhere;min-width:0">
 <div class="spread"><span class="eyebrow">${esc(c.topic||"Flashcard")}</span><small>${state==="flagged"?"Flagged":state==="due"?"Due now":"Due "+esc(new Date(c.dueAt).toLocaleDateString())}</small></div>
 ${c.lectureTitle&&c.lectureTitle!==c.topic?`<small class="muted">${esc(c.lectureTitle)}</small>`:""}
 ${pair.kind?flashKind(pair):""}<strong>${typeset(pair.front)}</strong><div class="analysis">${typeset(pair.back)}${pair.why?`<p class="flash-why">${typeset(pair.why)}</p>`:""}</div>
 ${recallDetails(c)}</article>`).join("")||`<p class="empty">${needle||topic||when?"No matching cards. Try clearing the filters.":"Save a lecture card to spaced repetition to see it here."}</p>`;
 if(n>limit)box.insertAdjacentHTML("beforeend",`<div class="spread"><button class="btn" data-act="card-page" data-dir="-1" ${!start?"disabled":""}>Previous</button><button class="btn" data-act="card-page" data-dir="1" ${start+limit>=n?"disabled":""}>Next</button></div>`);
}
actions["card-page"]=el=>{cardFilters.page+=Number(el.dataset.dir);renderCardRows();$("cardRange").scrollIntoView({block:"start"});};
$("queueList").addEventListener("input",e=>{
 if(e.target.id!=="cardSearch")return;
 cardFilters.query=e.target.value;cardFilters.page=0;renderCardRows();
});
$("queueList").addEventListener("change",e=>{
 if(e.target.id==="cardWhen")cardFilters.when=e.target.value;
 else if(e.target.id==="cardTopic")cardFilters.topic=e.target.value;
 else return;
 cardFilters.page=0;renderCardRows();
});
function cardTools(c){
 return `<div class="row"><button class="btn" data-act="edit-saved" data-id="${esc(c.id)}">Edit flashcard</button>
 <button class="link" data-act="delete-saved" data-id="${esc(c.id)}">Delete flashcard</button></div>`;
}
actions["edit-saved"]=el=>{
 const c=queue().find(x=>isFact(x)&&String(x.id)===el.dataset.id);
 if(!c)return;
 const pair=recallPair(c),dialog=document.createElement("dialog");
 dialog.style.cssText="width:min(520px,calc(100vw - 24px));max-height:88dvh;overflow:auto";
 dialog.innerHTML=`<form class="stack"><h3>Edit flashcard</h3>
 <small>${esc(c.topic)} · Your review schedule will stay the same.</small>
 <label class="field">Front<textarea name="front" rows="3" required>${esc(pair.front)}</textarea></label>
 <label class="field">Back<textarea name="back" rows="4" required>${esc(pair.back)}</textarea></label>
 <div class="item stack" data-live style="overflow-wrap:anywhere"></div>
 <div role="alert"></div><div class="row"><button type="button">Cancel</button><button class="btn primary" type="submit">Save card</button></div></form>`;
 const form=dialog.querySelector("form"),{front,back}=form.elements;
 const preview=()=>dialog.querySelector("[data-live]").innerHTML=`<strong>${typeset(front.value)}</strong><div>${typeset(back.value)}</div>`;
 form.oninput=preview;preview();
 form.querySelector("button").onclick=()=>dialog.close();
 form.onsubmit=event=>{
  event.preventDefault();
  const fail=msg=>dialog.querySelector("[role=alert]").textContent=msg;
  const list=queue(),target=list.find(x=>x.id===c.id&&isFact(x));
  if(!target||JSON.stringify(target)!==JSON.stringify(c))return fail("This card has changed. Reopen it before editing.");
  const f=front.value.trim(),b=back.value.trim();
  if(!f||!b)return fail("Fill in both sides.");
  if(f===pair.front&&b===pair.back)return dialog.close();
  if(f!==pair.front&&list.some(x=>x.id!==c.id&&x.topic===c.topic&&isFact(x)&&recallKey(recallPair(x).front)===recallKey(f)))return fail("This question already exists in the topic.");
  target.scenario=f;target.expertKey=b;target.customFlash=true;delete target.flash;delete target.fresh;
  target.rev=(target.rev||0)+1;
  if(!save("prism_spaced_queue",list))return fail("Unable to save this card.");
  dialog.close();syncSoon();renderQueue();toast("Card updated. Review schedule kept.");
 };
 dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
};
actions["delete-saved"]=async el=>{
 const card=queue().find(x=>String(x.id)===el.dataset.id&&isFact(x));if(!card)return;
 const confirmation=ask(`Delete this flashcard from ${card.topic||"spaced repetition"}?\n\n“${recallPair(card).front}”\n\nIts schedule will be removed. Your lecture will stay saved.`,"Delete flashcard");
 $("askNo").focus();
 if(!await confirmation)return;
 const list=queue(),index=list.findIndex(x=>x.id===card.id&&isFact(x));
 if(index<0||JSON.stringify(list[index])!==JSON.stringify(card))return toast("Card changed. Reopen it to delete.",true);
 list.splice(index,1);
 if(!save("prism_spaced_queue",list))return toast("Unable to delete this card.",true);
 remember(card.id);syncSoon();
 if(S.deck)S.deck=S.deck.filter(id=>id!==card.id);
 if(S.revTopic&&!list.some(x=>isFact(x)&&!x.flagged&&x.topic===S.revTopic)){S.revTopic="";S.deck=null;}
 delete S.revConf?.[card.id];S.flip=false;counts();renderQueue();toast("Flashcard deleted.");
};
