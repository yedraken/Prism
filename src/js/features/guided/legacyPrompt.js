function reference33(c,u,refs){
 const pace=c.pace,concepts=u.concepts,standard=legacyStandard(c.level,{...pace,breadth:concepts.length}),packet=refs.map(s=>({label:s.label,text:s.text}));
 const reference=c.level==="beginner"?exampleBrief(u.mode,"lesson"):academicSample(u.mode);
 const context=JSON.stringify({course:c.title,level:c.level,standard,concepts,subject:DISCIPLINES[c.discipline].name,lesson:u.name,alreadyTaught:c.lessons.slice(0,c.at).filter(x=>x.done).map(x=>x.goal),goal:u.goal,method:teachingBrief(c.discipline,u.mode),deferUntilLater:c.lessons.slice(c.at+1).map(x=>x.name),abstracts:packet});
 
 const plan={steps:concepts};
 const spec=`Teach one coherent lecture in a natural academic voice. ${standard}
Begin with a disciplinary puzzle under 200 characters. Develop an argument across 2 to 6 titled sections. Show how ALL the assigned concepts explain the puzzle through mechanisms, evidence or derivations. Use standard terminology and notation, defining a difficult distinction once when it earns its place. Vary paragraph length. Avoid invented labels, tutor stage directions, repeated summaries, instructions to the writer, filler, artificial dialogue and narration of obvious actions. Avoid formulaic openings such as “Picture this”, “In words”, “Now let's” or “Change exactly one thing”. Respect the learner’s intelligence. Explain the hard inference in detail even at high pace.
Use a fully worked new case that demonstrates a consequential decision. Contrast it with an exception, competing interpretation or altered assumption. No duplicate headings. Use plain text with paragraph breaks. Never invent citations or pass hypothetical evidence off as fact. ${teachingBrief(c.discipline,u.mode)}
${testBrief(pace,concepts)}
${reference}
Return JSON {"problem":"one opening question","sections":[{"title":"short heading","text":"connected reasoning in up to 1400 characters"}],"example":"step by step","contrast":"under 650 characters","tasks":${JSON.stringify(Array.from({length:pace.questions},(_,i)=>({question:"fresh case "+(i+1),answer:"model response",reason:"why it works",covers:concepts.map((_,j)=>j+1)})))}}\n${context}\nPlan ${JSON.stringify(plan)}`;

 return spec;
}
function legacyStandard(level,p){
 const prior={
  beginner:"Assume no specialist knowledge. Build from an intelligible case, define new terms in context and retain the real disciplinary problem.",
  intermediate:"Assume an educated adult who knows everyday vocabulary, basic numeracy and how to read data. Teach at undergraduate depth. Introduce technical terms economically in context. Start with a disciplinary puzzle requiring explanation, not a vocabulary drill.",
  advanced:"Assume fluency in the field’s core vocabulary and standard methods. Open with a demanding problem, competing models, an exception or a contested inference. Make assumptions and limitations explicit."
 };
 return `${prior[level]||prior.intermediate} ${tempoNames[p.breadth]} pace. Each lesson develops exactly ${p.breadth} distinct, substantive, tightly linked concept(s) serving one intellectual question. ${p.breadth===1?"Go deep on the central idea.":"Show how the ideas interact. Combine elementary prerequisites into brief explanations inside the lesson."} The learner must be able to do something they could not do using common sense alone. Target assessment: ${demandRules[p.demand]}`;
}

