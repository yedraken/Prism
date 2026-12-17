const courseKey="prism_guided_v3";
const savedCourses=()=>load(courseKey,[]);
const retiredSample=c=>c.local===true&&/^(reference-[0-4]|predicate-foundations)$/.test(c.id);
const courses=()=>savedCourses().filter(c=>!retiredSample(c)).map(mapSkills);
function rememberCourse(c){
 if(!c.id)throw Error("No course to save.");
 c.edited=Date.now();c.rev=(c.rev||0)+1;revive(c.id);
 const list=savedCourses().filter(x=>x.id!==c.id);
 if(!save(courseKey,[c,...list]))throw Error("Could not save your lesson.");
}
