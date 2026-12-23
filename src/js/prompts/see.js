/* ---------- Prompts for pictures and videos ---------- */
const LOOK_BRIEF = `up to 3 pictures and 2 videos worth searching free libraries for, because seeing the thing makes the idea clearer than words do: a structure, a process, a map, a real object or document, a worked diagram, a demonstration. "find" is 2 to 5 words that would really appear in the title or caption of the right result. Name the specific thing in the field's own terms, so the same word in another field isn't found: "truth table implication", not "logic". For a video you may add a channel's name if you're confident it covers this. "shows" says what seeing it would make clear. Leave out portraits, book covers and anything decorative. Use an empty list if nothing is worth seeing`;
const LOOK_SHAPE = `"look":[{"kind":"image or video","find":"","shows":""}]`;
const seeLesson = x => JSON.stringify({ subject:x.subject, about:x.title, idea:x.idea, sections:x.sections.map((s, i) => ({ number:i + 1, heading:s.title, text:s.text.slice(0, 1600) })) });
const lookPrompt = (x, tried) => `Suggest what to look up so that someone can see this idea as well as read about it. ${SOURCE_RULE}
"look" is ${LOOK_BRIEF}.${tried?.length ? `\nThese searches found nothing good enough, so think of different things to see, and use plainer or more common names: ${JSON.stringify(tried)}` : ""}
Return JSON {${LOOK_SHAPE}}
What they are reading: ${seeLesson(x)}`;
function pickPrompt(x, looks, pics, vids) {
  return `Choose pictures and videos to go beside what someone is reading. ${SOURCE_RULE}
You're given search results as titles, captions and descriptions. You can't see or play them, so judge only from those words, and never claim a detail they don't state.
- Be strict. Choose a result only if it clearly shows the very thing the text is about, at a level this reader can follow. Reject the same word used in another field, a different case that would confuse, and anything merely related, decorative or in another language. Choosing nothing is better than choosing something loose.
- "pictures": at most ${x.short ? 1 : 3}, no two showing the same thing. "section" is the number of the section it belongs beside. "look" is one or two sentences to the reader: what to look at in it, and how that connects to the point being made there.
- "videos": at most ${x.short ? 1 : 2}. Prefer a clear explanation from someone who knows the subject over a popular one, and ${x.short ? "one under 12 minutes" : "a focused one over a full-length course"}. "why" is one sentence: what it adds that the text doesn't.
Return JSON {"pictures":[{"id":"P1","section":1,"look":""}],"videos":[{"id":"V1","why":""}]}
What they are reading: ${seeLesson(x)}
What was searched for: ${JSON.stringify(looks)}
Pictures found: ${JSON.stringify(pics.map(p => ({ id:p.id, title:p.title, caption:(p.caption || p.about || "").slice(0, 260) || undefined, from:p.article ? `the Wikipedia article "${p.article}"` : p.from })))}
Videos found: ${JSON.stringify(vids.map(v => ({ id:v.id, title:v.title, channel:v.by || undefined, minutes:v.secs ? Math.max(1, Math.round(v.secs / 60)) : undefined, views:v.views || undefined, description:(v.about || "").slice(0, 220) || undefined })))}`;
}
const momentsPrompt = (x, v, lines) => `Find the moments in a video that are worth watching for one idea. ${SOURCE_RULE}
You have the captions, each with the second it starts at. Choose 1 to 4 moments where the video explains or shows something the reader's text doesn't, or shows it better. Skip introductions, sponsors and recaps. Use an empty list if nothing adds anything.
"at" is the second it starts, copied from the captions. "why" is one sentence under 20 words: what you'll see or hear there.
Return JSON {"moments":[{"at":0,"why":""}]}
What they are reading: ${seeLesson(x)}
The video: ${JSON.stringify(v.title)}
${lines.map(l => `[${l.at}] ${l.text}`).join("\n")}`;
