const courseKey="prism_guided_v3";
const savedCourses=()=>load(courseKey,[]);
const retiredSample=c=>c.local===true&&/^(reference-[0-4]|predicate-foundations)$/.test(c.id);
const courses=()=>savedCourses().filter(c=>!retiredSample(c)).map(mapSkills);
function rememberCourse(c,before=null){
 if(!c.id)throw Error("No course to save.");
 const list=savedCourses(),latest=list.find(x=>x.id===c.id);
 // Something else saved this course while a long request ran, such as a card review or a sync. Keep both.
 if(before&&latest&&(latest.rev||0)!==(before.rev||0))c=mergeCourse(mapSkills(latest),stampLessons(c,before,Date.now()));
 c.edited=Date.now();c.rev=(c.rev||0)+1;revive(c.id);
 if(!saveCourses([c,...list.filter(x=>x.id!==c.id)]))throw Error("Could not save your lesson.");
}
// Every change to a course is saved here, so changed lessons are dated and a sync follows.
function saveCourses(list){
 const old=new Map(savedCourses().map(c=>[c.id,c]));
 for(const c of list){
  const was=old.get(c.id);
  if(!was||(was.rev||0)!==(c.rev||0))stampLessons(mapSkills(c),was&&mapSkills(was),Date.now());
 }
 if(!save(courseKey,list))return false;
 syncSoon();return true;
}
// A half-typed answer is kept on this device without counting as progress.
function saveDraft(c){
 save(courseKey,savedCourses().map(x=>x.id===c.id?c:x));
}
