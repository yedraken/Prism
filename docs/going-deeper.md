# Going deeper

One real problem, taken apart in short steps, to find out what you really understand. It replaced exams, the drill and the Tutor in 4.8.

Start it from the line under a lesson's **Use it**, at the end of a course or a lecture series, at the end of an older lecture, or in **Practice**. It also works on a question you've asked. Each step takes a few minutes and saves as you write. Nothing is marked, graded or timed.

## What it is built around

What sets a master of a craft apart, and where each part lives:

| A master | In Go deeper |
|---|---|
| sees what kind of problem this really is | You say what is really going on before what you'd do. At the end, **How a master sees it** gives what they'd notice first, set aside, and what would change their mind |
| knows what to ignore | Problems start clean, then come with details that don't matter, then have no single right answer |
| can judge their own work | You can say which part you're least sure of, and are told whether you doubted the right thing |
| knows where a rule breaks | One step always takes the idea to where it stops working |
| keeps rules of their own | You write one line for next time. The next problem on that idea tests it, and may break it |
| goes back to weak spots | The next problem turns on what was shaky, and so does the next real situation |

## The steps

1. **Answer** the problem. **I'm stuck** gives a smaller question, then **Show me** gives one way to do it. Neither uses an AI call.
2. **Look closer.** PRISM says what holds up, then asks about the weakest point of what you wrote. If something is wrong it says so, but not what, so you can find it. You get at most two goes.
3. **Its limits.** The same problem, pushed to where the idea fails or meets its best objection. A miss here is explained plainly.
4. **Improve it.** Your first answer comes back for you to change.

Then: how your thinking moved, what is solid, what is shaky and how to put it right, and one question worth following.

**Finish here** ends early with the same kind of summary.

## Calls

Writing a problem takes two calls. The second solves it without seeing the solution or knowing which lesson it came from, while you're already reading. If something is missing, or the two reach different numbers, you're told and can swap it. Real situations written ahead of time get the same check, and a faulty one is rewritten before you see it. After that it is one call for each answer and one for the summary: about six in all.

## What happens afterwards

- Something shaky brings its lesson back as a real situation in two days. Something solid waits longer.
- Skills that were solid count towards the course. Shaky ones count against it only if the mistake was never put right. A faulty problem counts for nothing.
- Older lectures have no skills, so what is shaky becomes a review card.
- Problems get messier only after one goes well, with more solid than shaky.

## Past papers

Papers from before 4.8 are in **Library**, with your answers, the feedback and the worked solutions. An exam that was part way through is kept there too.

## In the code

`core/deep.js` holds the rules (pure, tested in `tests/unit/deep.test.js`), `prompts/deep.js` the wording, `features/deep/` the calls and the screens, and `features/library/papers.js` the old papers. Problems are kept under `prism_deep` and sync like everything else.

## What a run with a small model taught us

The whole path was run with Claude Haiku 5.5 answering every call and someone playing five learners with planted mistakes. What changed because of it:

- **The next question must not give the answer away.** Asked only to find the weak point, the model laid out the steps or offered the right reading as one of two choices. It now has to give one small, concrete case where what was written leads to something they won't believe, and stop.
- **A wrong picture comes before a slip in the working.** Otherwise it fixes the sum and leaves the misunderstanding alone.
- **Something is only shaky if their own words show it.** Small models find a weakness in everyone, or bring back a mistake that was put right. Each one has to come with a quote, and the app checks that quote against the last answer, anything never put right, and what they said they doubted. Only mistakes that were never put right count against a skill.
- **Problems happen in the ordinary world.** Left alone, a history problem was set in an invented federation with its own calendar. Material is now labelled "Made up for practice" by the app, so the text doesn't have to say so.
- **The task must not contain the verdict.** "Decide whether it follows, and if not, show why" has already said that it doesn't.
