/* all names it as clearing every lesson, for use beside controls that remove one. */
function removeControl(c,index,all=false){
 const unit=c.lessons[index];
 const label=all&&!unit&&c.lessons.length>1?`Remove all ${c.lessons.length} lessons`:unit?(unit.body?"Delete lecture":"Remove lesson"):c.lessons.length===1?"Delete lecture":"Delete course";
 return `<button type="button" class="link" data-act="remove-guided" data-course="${esc(c.id)}" data-rev="${c.rev||0}" data-unit="${index??""}" aria-label="${label} · ${esc(unit?.name||c.title)}">${label}</button>`;
}
actions["remove-guided"]=async el=>{
 if(courseWorking)return toast("Finish the current operation first.");
 const id=el.dataset.course,idx=el.dataset.unit,clean=el.dataset.cleanup==="samples";
 const before=savedCourses(),c=before.find(v=>v.id===id),unit=idx!==""?c?.lessons[idx]:null;
 if(!clean&&(!c||(c.rev||0)!==Number(el.dataset.rev)||(idx!==""&&!unit)))return showTab(S.tab);
 const whole=!clean&&(!unit||c.lessons.length===1);
 const title=clean?"saved progress from the retired examples":whole&&c.lessons.length>1?`“${c.title}” and all ${c.lessons.length} lessons`:`“${(unit||c.lessons[0]).body?.title||(unit||c.lessons[0]).name}” from “${c.title}”`;
 const message=clean?`Delete ${title}? Your own courses stay.`:`Delete ${title}? ${whole?"This removes the course and its progress.":"The other lessons and their progress stay."} Saved review cards, notes and past exams stay. This can’t be undone.`;
 const pending=ask(message,"Delete");$("askNo").focus();
 if(!await pending)return;
 const list=savedCourses();
 if(courseWorking||JSON.stringify(before)!==JSON.stringify(list)){showTab(S.tab);return toast("Your library changed. Please check it and try again.");}
 const removed=clean?list.filter(retiredSample):whole?[c]:[];
 if(!clean&&!whole){
  const current=c.lessons[c.at];
  c.lessons.splice(Number(idx),1);
  c.at=c.lessons.indexOf(current);
  if(c.at<0)c.at=c.lessons.findIndex(u=>!u.done);
  if(c.at<0)c.at=c.lessons.length;
  c.edited=Date.now();c.rev=(c.rev||0)+1;
  list[list.findIndex(x=>x.id===id)]=c;
 }
 if(!saveCourses(list.filter(x=>!removed.some(y=>y.id===x.id))))return toast("Unable to save changes.",true);
 forget(removed);
 if(!courses().length)courseScreen="new";
 $("courseLibrary").innerHTML=courseLibrary();guidedRender();guidedHome();
 toast(clean?"Sample progress cleared.":whole&&c.lessons.length>1?"Course deleted.":"Lecture removed.");
};
