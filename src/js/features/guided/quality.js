function taskSignature(s){
 return s.normalize("NFKC").toLowerCase().replace(/^\s*(?:(?:guided|independent|transfer|practice)\s*(?:task|question|practice)?|(?:task|question)\s*\d+)\s*[.:)\-–—]\s*/i,"").replace(/\s+/g," ").trim().replace(/[?.]+$/,"");
}
function draftIssues(b,mode){
 if(!focusedLesson(b))return ["Return the complete required lesson shape with the requested number of distinct questions."];
 const issues=repetitionFlags(b),ref=teachingExamples[mode]||teachingExamples.application;
 const prose=norm([b.problem,...b.sections.map(s=>s.text),b.example,b.contrast,...b.tasks.map(t=>t.question)].join(" "));
 if(["opening","worked","guided","transfer"].some(k=>prose.includes(norm(ref[k]).split(" ").slice(0,12).join(" "))))issues.push("Replace text copied from the teaching reference with your own subject-specific case.");
 for(const t of b.tasks){
   if(/\([aA]\).*\([bB]\)/s.test(t.question))issues.push("Split multipart practice into one action.");
   const key=norm(t.answer);
   if(key.split(" ").length>=7&&norm(t.question).includes(key))issues.push("The question contains its own answer. Remove the solution from the question.");
 }
 return [...new Set(issues)];
}
