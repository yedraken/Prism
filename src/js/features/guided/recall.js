// Keep scheduling and provenance separate from the short recall prompt.
// Keep mathematical operators when comparing saved questions.
function recallKey(t){
 const raw=String(t||"").trim().normalize("NFC").replace(/\s+/g," ");
 return /[=+*/^_<>\\$−×÷∫∑√∀∃¬→≤≥]|[\w)]\s*-\s*[\w(]/u.test(raw)?raw:norm(raw);
}
const recallBrief='Include flash:{front,back} for each item. Test ONE transferable idea in a standalone question of at most 16 words. Answer directly in at most 30 words. Keep necessary assumptions and units. No references to a passage, marking, the student or the exercise. Use LaTeX between $ delimiters for formulas. Escape backslashes in JSON.';
function acceptFlash(x){
 if(!hasText(x?.front)||!hasText(x.back)||x.front.trim().split(/\s+/).length>22||x.back.trim().split(/\s+/).length>40||norm(x.front)===norm(x.back))return null;
 if(/\b(?:the passage|passage \d|the student|award marks|accept any|any defensible|full credit|marking scheme|the excerpt|this section)\b/i.test(x.front+" "+x.back))return null;
 return {front:x.front.trim(),back:x.back.trim()};
}
function cleanRecall(t){
 return String(t||"").replace(/(?:^|(?<=[.!?])\s+)(?:accept (?:any |a |all )?(?:defensible|equivalent|valid|alternative|reasonable|correct)|award (?:full |partial )?(?:credit|marks)|acceptable answers?\b|deduct (?:points|marks)|the (?:student|learner) must\b)[^]*$/i,"").trim();
}
function recallPair(card){
 const prefix=card.topic+" · ";
 const source=String(card.scenario||""),question=source.startsWith(prefix)?source.slice(prefix.length):source;
 const original=String(card.expertKey||"");
 if(card.customFlash)return {front:question,back:original};
 const guided=!!card.courseId||source.startsWith(prefix);
 const body=guided?original.replace(/\s+—\s+(?:Passage \d+|Section \d+|This (?:question|task|item)|The (?:passage|task|question) )[^]*$/i,""):original;
 const full=cleanRecall(body)||body;
 if(!guided||!isFact(card))return {front:question,back:full};
 const compact=acceptFlash(card.flash);
 if(compact)return {...compact,detail:compact.back===full?"":full};
 const front=question.replace(/\b(?:using|based on) (?:the |this )?(?:passage|section|excerpt)(?:['’]s [^,]{1,90})?,\s*/i,"").replace(/\b(?:evaluate|assess) (?:the student['’]s|this) reasoning\.$/i,"Is the reasoning sound?");
 const sentences=full.split(/(?<=[.!?])\s+(?=[A-Z])/);
 let back=sentences[0];
 if(sentences[1]&&/^(however|but|yet|although|unless|only|this assumes|in contrast|except|that assumes)\b/i.test(sentences[1]))back+=" "+sentences[1];
 if(back===sentences[0]&&back.length<28&&sentences[1])back+=" "+sentences[1];
 return {front,back,detail:full!==back?full:""};
}
function recallDetails(c){
 const pair=recallPair(c);
 return `${pair.detail?`<details class="small"><summary>Worked explanation</summary>${lessonText(pair.detail)}</details>`:""}
 <details class="item"><summary>Edit flashcard</summary><label class="field">Front<textarea rows="2" data-front maxlength="800">${esc(pair.front)}</textarea></label>
 <label class="field">Back<textarea rows="3" data-back maxlength="2400">${esc(pair.back)}</textarea></label>
 <button class="btn" data-act="update-flash" data-id="${esc(c.id)}">Save card</button></details>`;
}
actions["update-flash"]=el=>{
 const list=queue(),c=list.find(x=>String(x.id)===el.dataset.id),box=el.closest("details");
 const front=box.querySelector("[data-front]").value.trim(),back=box.querySelector("[data-back]").value.trim();
 if(!c||!front||!back)return toast("Fill in both sides.",true);
 if(list.some(x=>x.id!==c.id&&recallKey(recallPair(x).front)===recallKey(front)&&x.topic===c.topic))return toast("This question is already saved.",true);
 c.scenario=front;c.expertKey=back;c.customFlash=true;delete c.flash;c.rev=(c.rev||0)+1;
 if(save("prism_spaced_queue",list)){syncSoon();renderQueue();toast("Card updated. Review schedule kept.");}
};
function sectionFlash(s,q){
 const direct=acceptFlash(q.flash);if(direct)return direct;
 if(q.fallback)return {front:"What is the key idea behind “"+s.title+"”?",back:s.micro?.idea||s.text};
 return recallPair({scenario:q.question,expertKey:q.answer,courseId:true,kind:"fact"});
}
