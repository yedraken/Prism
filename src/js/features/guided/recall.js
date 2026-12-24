// Keep scheduling and provenance separate from the short recall prompt.
// Keep mathematical operators when comparing saved questions.
function recallKey(t){
 const raw=String(t||"").trim().normalize("NFC").replace(/\s+/g," ");
 return /[=+*/^_<>\\$−×÷∫∑√∀∃¬→≤≥]|[\w)]\s*-\s*[\w(]/u.test(raw)?raw:norm(raw);
}
const recallBrief=FLASH_BRIEF;
const acceptFlash=readFlash; // core/flash.js
function cleanRecall(t){
 return String(t||"").replace(/(?:^|(?<=[.!?])\s+)(?:accept (?:any |a |all )?(?:defensible|equivalent|valid|alternative|reasonable|correct)|award (?:full |partial )?(?:credit|marks)|acceptable answers?\b|deduct (?:points|marks)|the (?:student|learner) must\b)[^]*$/i,"").trim();
}
// A diagram inside a question or answer is put into words, because a card holds only a line or two.
function recallPair(card){const p=recallParts(card);return p.front.includes("```")||p.back.includes("```")?{...p,front:fenceToWords(p.front),back:fenceToWords(p.back)}:p;}
function recallParts(card){
 const prefix=card.topic+" · ";
 const source=String(card.scenario||""),question=source.startsWith(prefix)?source.slice(prefix.length):source;
 const original=String(card.expertKey||"");
 const fresh=card.fresh&&readFlash(card.fresh);
 if(fresh)return {...dressFlash(fresh),detail:original.trim()===fresh.back?"":cleanRecall(original)||original};
 if(card.customFlash){const own=card.flash&&readFlash(card.flash);return own&&flashText(own)===question&&own.back===original?dressFlash(own):{front:question,back:original};}
 const guided=!!card.courseId||source.startsWith(prefix);
 const body=guided?original.replace(/\s+—\s+(?:Passage \d+|Section \d+|This (?:question|task|item)|The (?:passage|task|question) )[^]*$/i,""):original;
 const full=cleanRecall(body)||body;
 if(!guided||!isFact(card))return {front:question,back:full};
 const compact=acceptFlash(card.flash);
 if(compact)return {...dressFlash(compact),detail:compact.back===full?"":full};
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
 ${c.fresh?`<button type="button" class="link" data-act="flash-old" data-id="${esc(c.id)}">Go back to the old wording</button>`:""}${cardTools(c)}`;
}
function sectionFlash(s,q){
 const direct=acceptFlash(q.flash);if(direct)return dressFlash(direct);
 if(q.fallback)return {front:"What is the key idea behind “"+s.title+"”?",back:s.micro?.idea||proseOf(s.text)};
 return recallPair({scenario:q.question,expertKey:q.answer,courseId:true,kind:"fact"});
}
